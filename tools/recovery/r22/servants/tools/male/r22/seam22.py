"""A shell and a sleeve share one continuous mesh.
Reduce compression when the armhole and outer face of the biceps
would pass through each other. Fit the material across the fold, then
bound the singular values in a small compliant transition. Both sides
follow the moving character. Leave the plate and the rest of the arm alone.
"""
from motion22 import mag
from cloth22 import ramp
import numpy as np

class Patch:
    def __init__(self,q,side,center,size,width,taper,face=False,amount=.49,minimum=.51):
        p=q.v.astype('d')/q.scale
        u=p*[side,1.,1.]
        distance=mag((u-center)/size)
        if face:distance+=ramp(u[:,1],.075,0)*.55
        ids=np.flatnonzero(distance<1.7)
        self.ids=ids
        r=distance[ids]
        # Fit across the whole patch, including motion at the
        # unconstrained edge and the rigid supporting rim.
        k=np.exp(-2.*(r/width)**2)
        self.w=k/k.sum()
        rest=q.v[ids].astype('d')
        a=self.offset=rest-self.w@rest
        self.projection=np.linalg.solve((a.T*self.w)@a,a.T*self.w)
        self.blend=(amount*ramp(r,width,width*taper)*q.edge_falloff[ids])[:,None]
        self.minimum=minimum
    def apply(self,v,amount):
        if amount<=.00001:return
        local=v[self.ids]
        local-=self.w@local
        F=self.projection@local
        U,V,W=np.linalg.svd(F)
        if np.linalg.det(U@W)<0:U[:,-1]*=-1.
        L=(U*np.clip(V,self.minimum,1.31))@W
        v[self.ids]+=amount*self.blend*(self.offset@L-local)

def metal(q,v,last=False):
    if not hasattr(q,'panel'):
        q.panel=[]
        for s in (1,-1):
            q.panel.append(Patch(q,s,[.215,-.054,1.283],[.098,.155,.122],.96,.38))
            q.panel.append(Patch(q,s,[.159,.110,1.400],[.083,.126,.134],.96,.12,True))
            # Rear hinge, side of the belt and the padded facing just
            # below the breastplate. A small rigid-core margin keeps the
            # studs and the raised rim on their single rigid transform.
            q.panel.append(Patch(q,s,[.124,-.164,1.482],[.090,.091,.118],.94,.28,amount=.57))
            q.panel.append(Patch(q,s,[.149,.065,1.068],[.118,.135,.125],.94,.27,amount=.54))
            q.panel.append(Patch(q,s,[.131,-.115,1.071],[.121,.118,.116],.97,.24,amount=.52))
        q.panel.append(Patch(q,1,[.0,-.037,.861],[.092,.112,.118],.89,.23,amount=.34))
    # A closing belt needs support only on its compressed side. In
    # extension the buckle and the lower ribs should glide apart.
    tilt=np.degrees(np.arcsin(np.clip(q.d[0,:,2]@q.d[1,:,1],-1.,1.)))
    lean=abs(np.degrees(np.arcsin(np.clip(q.d[0,:,0]@q.d[1,:,2],-1.,1.))))
    load=ramp(lean,14.,29.)
    bend=max(load,ramp(tilt,-9.,-36.))
    for i,patch in enumerate(q.panel):
        main=(1.,.78,.79,.78*bend,.84*load)
        settle=(.43,.21,.27,.23*bend,.24*load)
        patch.apply(v,(settle if last else main)[i%5] if i<10 else (.25 if last else .76))
    return v

# Rotation samples at which the opposing panels of the thin blue suit
# touch. Evaluate the same smooth corrective for any action and any
# interpolated pose in the neighbourhood, including its reflected use.
def loadpoints():
    from scipy.spatial.transform import Rotation
    # Both arms expressed on the left in torso / upper arm space.
    corners=([
        [39,-7,25],[60,-8,25],[79,-5,21],[79,5,12],
        [107,8,-13],[102,3,-28],[93,2,-46],[73,-5,-37]],
        [[-61,114,-46]],[[73,30,62],[90,51,48],[104,70,29]])
    return [Rotation.from_rotvec(np.radians(c)).as_matrix()for c in corners]
SAMPLES=loadpoints()
def compression(d,j):
    turn=[d[1].T@d[j]]*2+[d[j].T@d[j+1]]
    if j==5:
        reflect=np.diag([-1.,1.,1.])
        turn=[reflect@r@reflect for r in turn]
    out=[]
    for sample,t in zip(SAMPLES,turn):
        # Frobenius distance on SO(3) is 2 sqrt(2) sin(theta/2).
        distance=np.min(np.sum((sample-t)**2,(1,2)))
        out.append(float(ramp(distance,.52,.096)))
    return out
def vault(q,v,weight=1.):
    if not hasattr(q,'fabric'):
        q.edge_falloff=np.ones(len(q.v))
        q.fabric={}
        for j,s in ((5,1),(9,-1)):
            q.fabric[j]=[
                Patch(q,s,[.207,-.061,1.279],[.062,.113,.076],.81,.24,amount=.36,minimum=.65),
                Patch(q,s,[.251,-.122,1.418],[.075,.070,.081],.72,.24,amount=.23),
                Patch(q,s,[.310,-.045,1.193],[.086,.071,.078],.92,.39,amount=.35,minimum=.73)]
    for j,panels in q.fabric.items():
        for i,(panel,gain) in enumerate(zip(panels,compression(q.d,j))):
            # A near-straight reach closes the anterior surface less
            # than the tucked upper arm under the high rifle stock.
            if i==0:
                x=(q.d[1].T@q.d[j])
                gain*=.42+.58*ramp(x[1,0]*(-1 if j==5 else 1),-.30,.12)
            panel.apply(v,gain*weight)
