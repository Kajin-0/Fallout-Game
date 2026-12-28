"""Transfer support using the actual vertices on each registered boot.
Ankles are constrained separately at heel strike. Full body shifts are small
and preserve the authored jump arc, air time and weapon attachments.
"""
from motion22 import *
from cloth22 import lib,ref,real,hmul
from controls22 import update
import ctypes as C
class Soles:
    def __init__(self,q):
        self.q=q;self.lookup={}
        self.patches=[]
        for j in (14,18):
            # The plantar ring and its sides to the heel. All weights of
            # these rigid patches are evaluated with the garment skin rule.
            ids=(q.w[:,j]+q.w[:,j+1]>.94)&getattr(q,'plantar',q.v[:,2]<.112)
            assert not q.garment.free[ids].any()
            v=real(q.v[ids]);w=real(q.w[ids])
            which=np.flatnonzero(w.max(0)>0)
            self.patches.append((v,np.c_[v,np.ones(len(v))],real(w[:,which]),which))
    def points(self,x,which):
        v,hom,w,ids=self.patches[which]
        t=(x.matrix(self.q)[ids]@self.q.bind[ids])[:,:3]
        r=Rot.from_matrix(t[:,:,:3]).as_quat()
        r[(r@r[-1])<0]*=-1
        dual=np.c_[r,.5*hmul(np.c_[t[:,:,3],np.zeros(len(t))],r)]
        pairs=real(w@dual)
        m=(w@t.reshape(len(t),12)).reshape(-1,3,4)
        linear=real(np.einsum('ijk,ik->ij',m,hom))
        goal=np.empty_like(v)
        lib.hybrid(len(v),ref(v),ref(pairs),ref(linear),C.c_double(self.q.garment.dual),ref(goal))
        return goal
    def floor(self,x):
        k=(x.d[12:].round(8).tobytes(),x.p[12:].round(8).tobytes())
        if k not in self.lookup:
            self.lookup[k]=np.array([self.points(x,h)[:,2].min() for h in (0,1)])
        return self.lookup[k]
def step(x):
    return (x.k=='classic/shift' or x.clip in ('Walk','Stride','Run') or x.clip.startswith(('Stop','Catch')))
def prepare_master():
    from library22 import load,stage
    q,b=load('Vault')
    feet=Soles(q)
    out={x.label:feet.floor(x).tolist() for x in ordered(b)}
    save(stage('Vault')/'plant.json',out)
    print('Master sole samples',len(out),flush=True)
def identity(n,x):
    k=x.k;i=x.i
    if n in ('Peasant','T51b'):
        if k=='classic/shift' and i:i=i*2-1
        if k=='free/Stride':k='classic/shift';i=i*2+2
    if k=='classic/punch':i+=1
    if k=='classic/react':i=[0,1,6,7,20,*range(12,20)][i]
    return k+':'+str(i)
def clear(q,x,feet=None):
    # A sole rotates around the ankle. Fixed ankle height alone can drive
    # an extended heel or toe below zero between two clean contact keys.
    if feet is None:
        if not hasattr(q,'foot_surface'):q.foot_surface=Soles(q)
        feet=q.foot_surface
    for side,j in enumerate((12,16)):
        h=feet.floor(x)[side]
        if h<-.000045:
            update(q,x,j,x.p[j+2]+[0.,0.,-h],x.p[j+1]-x.p[j],slack=.000002)
            x.p[j+3]=x.p[j+2]+x.d[j+2]@(q.home[j+3]-q.home[j+2])
    return x
def correct_master(q,b):
    feet=Soles(q)
    for x in ordered(b):
        if x.k=='classic/interact' or x.k.startswith('huntingRifle/Catch'):clear(q,x,feet)
    return b
def fit_feet(q,b):
    from library22 import stage
    heights=read(stage('Vault')/'plant.json')
    feet=Soles(q)
    for x in ordered(b):
        h=feet.floor(x)
        target=np.array(heights[identity(q.name,x)])
        target=np.maximum(0,target)*q.scale
        planting=x.weapon=='spear' and x.clip in ('Thrust','Low','Near') and x.i in (3,4,5)
        if not step(x) and not planting:
            if x.clip in ('LadderIn','LadderOut','Climb'):continue
            if x.weapon=='body' or x.k in ('classic/react','classic/interact'):
                # Do not displace a hand braced on the ground.
                clear(q,x,feet)
            else:
                lift=min(target)-min(h)
                if abs(lift)>.00015:x.offset(np.array([0.,0.,lift]))
            continue
        # Use the shift in sole depth common to both feet as a vertical
        # root correction. Avoid extending the support knee through lock.
        dz=target-h
        if x.clip=='Run' and x.i<20:
            # Preserve the flight trajectory in the source. The angle of
            # the trailing boot during flight is not a support constraint.
            x.offset(np.array([0.,0.,min(target)-min(h)]))
            continue
        x.offset(np.array([0.,0.,min(dz)]))
        for side,j in enumerate((12,16)):
            delta=np.array([0.,0.,dz[side]-min(dz)])
            if mag(delta)<1.e-7:continue
            ankle=x.p[j+2].copy()+delta
            update(q,x,j,ankle,x.p[j+1]-x.p[j],slack=.000002)
            x.p[j+3]=x.p[j+2]+x.d[j+2]@(q.home[j+3]-q.home[j+2])
    return b
if __name__=='__main__':prepare_master()
