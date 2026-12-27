"""Classic elemental terminals. Only body surfaces can enter the effects.

An intact rigid head follows the native chain until the last visible actor
key. A final pile is a separate prop. It has no actor or face geometry.
"""
from pathlib import Path
import argparse
import numpy as np
from theatre import Stage,patch,palm,move,aff,land,publish
from fracture import bead,assemble,solid,Part
from performance import arm,pose
from body import bend,fall
from rig import rot
from tracks import load_takes,revision
from volumes import medium,merge,Cloud,CODE

CUES={
 'Crispyfall':(15,11,{0:'char',1:'recoil',3:'back contact',10:'rest'}),
 'ElectricFall':(18,14,{0:'arc',2:'arc repeat',4:'release',6:'back contact',13:'rest'}),
 'Burnout':(20,11,{0:'flare',3:'fire recedes',6:'collapse',9:'contact',10:'rest'}),
 'ElectricAsh':(21,26,{0:'arc',2:'discharge',7:'floor contact',17:'carbon',20:'collapse',25:'ash pile'}),
 'Meltdown':(23,11,{0:'contact',4:'body release',7:'fragment fall',10:'residue'}),
 'Flaming':(24,9,{0:'burning stride',4:'opposite stride',8:'return'})}
# block, exposures, residue. Chronology is shown only where observed.
MELT={'Vault':(142,23,11),'Metal':(138,20,11),'Combat':(134,19,11),
      'Leather':(135,20,11),'Jacket':(137,19,11),'Peasant':(139,17,11)}
EMBER=[(181,104,38,21),(128,90,51,9),(49,43,35,6),(28,27,24,5)]
ASH=[(58,52,43,4),(87,77,54,13),(28,26,23,3),(33,31,31,7)]
WET=[(122,56,38,23),(168,96,72,24),(89,29,16,6),(119,65,46,7)]


def charred(part,seed,bright=0):
    # Stable per-triangle ash crust. This material exists only on an
    # independent body mesh. The source buffers and UV set stay intact.
    n=len(part.f)
    rng=np.random.default_rng(seed)
    a=rng.random(n)
    c=np.array(EMBER,dtype='uint8')[np.where(a<.033+bright,0,np.where(a<.12+bright,1,np.where(a<.45,2,3)))]
    return Part(part.v,part.f,np.empty((0,3,2),'f'),c,part.flags)


def bone(a,b,r,c,seed):
    return bead((a+b)*.5,[r,r,(np.linalg.norm(a-b)+r)*.55],c,b-a,24,seed,.055)


def limbs(p,d,shade,melt):
    color=(min(212,int(211*shade)),int(182*shade),int(131*shade),10)
    parts=[]
    for i,(a,b,r) in enumerate([(0,2,.026),(5,9,.032),(5,6,.024),(6,7,.015),(9,10,.025),
                                (10,11,.017),(12,13,.036),(13,14,.024),(16,17,.032),
                                (17,18,.025),(12,16,.059),(14,15,.032),(18,19,.029)]):
        parts.append(bone(p[a],p[b],r,color,i))
        if a in (6,10,13,17):
            parts.append(bone(p[a]+[.013,.021,0],p[b]+[-.016,.022,0],r*.58,color,i+44))
        parts.append(bead(p[a],[r*1.1]*3,color,None,24,i))
    for i in range(6):
        z=.104+.047*i
        x=.132+.038*np.sin(i*.51)
        c=p[1]+d[1] @ np.array([0.,0.,z])
        for j in range(9):
            a=2*np.pi*j/9;b=2*np.pi*(j+1)/9
            point=lambda k:c+d[1] @ np.array([x*np.cos(k),.094*np.sin(k),-.039*np.sin(k)])
            parts.append(bone(point(a),point(b),.012,color,j))
    return parts


def trail(i,palette,spread,rng):
    parts=[]
    if spread<=0:return parts
    for j in range(32):
        xy=rng.normal(0,[.219,.172])*spread
        z=rng.uniform(.009,.06)*spread
        size=rng.uniform(.061,.19)*spread
        parts.append(bead([*xy,z],[size,size*.72,z*.92],palette[j%4],None,24,j,.24))
    return parts


def swing(q,i):
    # Two alternating source cells, then carbonised stance. No turn track.
    q.body(.028,-.037,.055,pelvis=2)
    bend(q,-16 if i else -20,9 if i else 13,-9 if i else -7,-38 if i else -43)
    q.foot(12,.212,-.092,yaw=-13)
    q.foot(16,-.229,.074,yaw=9)
    arm(q,5,np.array([.289,.089,.418] if i else [.318,.024,.375]),[.58,-.19,.24])
    arm(q,9,np.array([.11,.223,-.365] if i else [-.097,.292,-.291]),[-.67,-.29,-.14])


class Heat:
    software=[Path(__file__),*CODE]
    def __init__(self,s,k,source,block=None,*,analogue=None):
        self.s=s;self.q=s.q
        self.k=k;self.key='body/'+k
        self.seq=source
        self.sheet=142
        self.block,self.count,self.mark=CUES[k]
        if k=='Meltdown':
            self.sheet,self.block,self.count=analogue or MELT[s.q.name]
            if block:self.count=block
        self.order=np.rint(np.linspace(0,CUES[k][1]-1,self.count)).astype(int).tolist()
        self.clock=dict(ms=[95]*self.count,source='Inferred from existing terminal bank. No timestamps in the strip.',
                        events={str(j):self.mark[v] for j,v in enumerate(self.order) if v in self.mark})

    def controls(self):
        return dict(sheet=self.sheet,block=self.block,source='single chronological strip' if self.k!='Flaming' else 'six-row strip',
              projection='six registered views. Unseen angles inferred',selection=self.order,seed=1025,
              substitutions='protected head stays intact. Residue is independent ground geometry.',
              parent=revision(self.seq) if self.seq else None,clock=self.clock)

    def prepare(self):
        q=self.q
        # Body-only distribution of surface fibres for the shedding effect.
        rev=np.full(len(q.source.v),-1,int)
        rev[q.source.body]=np.arange(len(q.v))
        f=rev[q.faces[self.s.free]]
        assert f.min()>=0
        x,y,z=q.v[f].mean(1).T
        self.wave=.158*np.sin(68*x+21*y)+.104*np.cos(40*z+54*y)+.073*np.cos(245*z+71*x)
        self.height=z

    def act(self,i):
        q=self.q;k=self.k
        q.rest()
        el=22.5
        if k=='Crispyfall' or (k=='ElectricFall' and i>=4):
            j=i-4 if k=='ElectricFall' else i-1
            if j>=0:
                fall(q,False,j)
                el=[22.5,24,27,28][min(j,3)]
            else:
                q.body(drop=.017)
                bend(q,-5,7,-7,-13)
                q.foot(12,.216,-.047,yaw=-6);q.foot(16,-.219,.035,yaw=7)
                arm(q,5,np.array([.29,.06,-.192]),[.48,-.25,-.03])
                arm(q,9,np.array([-.308,.144,-.417]),[-.57,-.32,-.33])
        elif k in ('ElectricAsh','ElectricFall'):
            swing(q,(i%2) if k=='ElectricFall' else 1)
        elif k=='Burnout':
            # Open hands reach past the knees as the torso folds. The
            # trailing hand remains attached throughout the body landing.
            phase=[0,5,7,8,10,11,13,15,16,17,20][i]
            pose(q,'Ripped',phase)
            if i<8:
                a=[[.20,.096,-.436],[.28,.193,-.403],[.25,.328,-.284],[.21,.438,-.135],
                   [.16,.485,-.082],[.12,.532,-.024],[.09,.519,.057],[.12,.496,.095]][i]
                arm(q,5,np.array(a),[.55,-.06,-.31])
                arm(q,9,np.array([-.165,.19+.035*i,-.336+.064*i]),[-.56,-.23,-.24])
            else:
                arm(q,9,np.array([-.264,.432,-.099]),[-.53,.05,-.04],1.)
            el=[22.5,22.5,22.5,22.5,22.5,22.5,23.5,24.5,26.5,28,28][i]
        elif k=='Meltdown':
            q.body(.004*min(i,4),0,.024+.01*min(i,4))
            bend(q,-3-2*min(i,4),-1+i,-5,min(i,5)*-4)
            q.foot(12,.205,-.046,yaw=-6);q.foot(16,-.203,.077,yaw=8)
            arm(q,5,np.array([.116+.009*i,.064,-.53]),[.43,-.319,-.45])
            arm(q,9,np.array([-.16,.09+.008*i,-.511]),[-.47,-.331,-.48])
            el=22.5+5.5*max(0,min(1,(i-6)*.25))
        elif k=='Flaming':
            j=[0,1,2,3,4,5,6,7,8][i]
            a,b=self.seq[j]
            q.restore('free/Run',j,a,b)
            q.stored=None
            # The flaming stride has an open, wider upper-body silhouette.
            arm(q,5,np.array([.271+.12*(i in (4,5)),.187+.028*i,-.308+.033*i]),[.51,-.21,-.19])
            arm(q,9,np.array([-.323,.249-.049*i,-.243+.031*i]),[-.60,-.29,-.21])
        else:raise ValueError(k)
        q.tag=self.key+str(i)
        q.settle()
        return el

    def attached(self,i):
        k=self.k;q=self.q
        elevation=self.act(i)
        self.matrix=q.matrices().copy()
        v,h,mat=self.s.partition()
        hands=[palm(q,5),palm(q,9)]
        # Ground the corresponding whole body before any surface release.
        low=min(float(v[:,2].min()),*(float(a.v[:,2].min()) for a in hands))
        delta=np.array([0.,0.,max(-low,0.) if k=='Flaming' else -low])
        v+=delta;mat=aff(delta) @ mat;h=move(h,delta)
        hands=[move(a,delta) for a in hands]
        self.matrix[:,:3,3]+=delta
        return elevation,v,h,mat,hands,q.p+delta,q.d

    def frame(self,j):
        k=self.k;i=self.order[j];q=self.q
        elevation,v,h,mat,hands,p,axes=self.attached(i)
        self.points=p
        keep=self.s.free.copy()
        debris=[];cast=[]
        melt=k=='Meltdown'
        ash=k=='ElectricAsh'
        # Retire clothing in patches around the articulated bone layer.
        exposure=0
        if melt:exposure=max(0,min(1,(i-2)*.186))
        if ash:exposure=max(0,min(1,(i-1)*.142))
        if exposure>0:
            keep[self.s.free]=.58+self.wave-self.height*.22>exposure*.94
        if keep.any():
            shell=patch(q,v,keep)[0]
            if not melt:shell=charred(shell,384,.064 if k=='Flaming' else .003)
            cast.append(shell)
        if exposure<.65:
            cast.extend(hands if melt and i<4 else [charred(a,113) for a in hands])
        if exposure>.02:
            cast.extend(limbs(p,axes,min(1.,max(.22,1-(i-13)*.125)) if ash else .94,melt))
        # The whole protected part and trunk undergo the same rigid descent.
        drop=([0,0,0,0,0,.021,.083,.225,.714,1.165,1.48][i] if melt else
              [0,.068,.279,.621,1.054,1.27,1.43][max(0,i-19)] if ash else 0)
        absent=(ash and i>=24) or (melt and i>=10)
        if drop>0:
            shift=[.064*drop,.077*drop,-drop]
            h=move(h,shift);mat=aff(shift) @ mat
            # Loose joints have their own ground contacts. Faces crossing
            # the ground are excluded from the disposable bone mesh.
            results=[]
            for a in cast:
                moved=move(a,shift)
                if moved.v[:,2].min()>=0:results.append(moved)
                elif moved.v[:,2].max()>=.008 and not len(a.uv):
                    residual=moved.v.copy();residual[:,2]=np.maximum(0,residual[:,2])
                    results.append(moved.moved(residual))
            cast=results
            self.matrix[:,:3,3]+=shift
        if melt or ash:
            t=max(0.,min(1.,(i-(2 if melt else 18))/(7 if melt else 6)))
            rng=np.random.default_rng(1025)
            palette=WET if melt else ASH
            debris+=trail(i,palette,t,rng)
            for m in range(136):
                origin=rng.normal([.024,0,.817],[.18,.097,.36])
                due=rng.uniform(2.5,7.2) if melt else rng.uniform(18,23)
                age=(i-due)*.095
                if age<0:continue
                size=rng.uniform(.014,.057)*(1 if melt else .60)
                z=max(size,origin[2]-.5*9.81*age**2)
                if absent:z=size
                base=origin[:2]+[.072,min(age,.46)*(m%7-3)*.329]
                debris.append(bead([*base,z],[size,size*.8,size*1.33 if z>size else size*.70],
                                   palette[m%4],None,10,m,.19))
            if i>=self.count-2:elevation=28
        debris=[land([a])[0][0] if a.v[:,2].min()<0 else a for a in debris]
        marks=[self.mark[i]] if i in self.mark else []
        self.removed=absent
        if absent:
            # The complete actor is occluded or has left the frame. Submit
            # debris alone. Check the last native placement independently.
            local=self.s.audit(h,mat)
            quant=self.s.audit(h.moved(h.v.astype('f')),mat,True)
            dust=assemble(debris)
            return dust,dust,dict(local=local,raster=quant,head=mat.tolist(),lowest=float(dust.v[:,2].min()),
                elevation=elevation,highest=float(dust.v[:,2].max()),vertices=len(dust.v),events=marks,only_debris=True)
        return self.s.compose(h,mat,cast,debris,elevation,marks)

    def effects(self,j,full,views,el):
        k=self.k;i=self.order[j]
        if self.removed:return views
        phase=i%2 if k=='ElectricFall' and i<4 else i
        c=Cloud(920+phase)
        if k=='Flaming':c.fire(self.points,i)
        if k=='Burnout' and i<6:c.fire(self.points,i,True)
        if k=='ElectricFall' and i<4:c.electric(self.points,phase,True)
        if k=='ElectricAsh' and i<11:c.electric(self.points,i,i==0,True)
        if not c.items:return views
        return merge(views,medium(full,c.items,self.s.ppm,el,6.15))


if __name__=='__main__':
    import json
    p=argparse.ArgumentParser()
    for arg in ('root','folder','masters'):p.add_argument(arg,type=Path)
    p.add_argument('actors',nargs='+',choices=list(MELT))
    p.add_argument('--clips',nargs='+',choices=list(CUES))
    p.add_argument('--scale',type=float,default=1)
    p.add_argument('--pick',type=int,nargs='+')
    p.add_argument('--reference',type=Path,required=True)
    a=p.parse_args()
    refs=json.loads(a.reference.read_bytes())['blocks']
    for actor in a.actors:
        s=Stage(a.root,actor,a.scale)
        for k in a.clips or (list(CUES) if actor=='Vault' else ['Meltdown']):
            if k!='Meltdown' and actor!='Vault':raise ValueError('Unsupported suit')
            n,m,_=MELT[actor]
            source=None
            if k=='Flaming':source=load_takes(a.root/'collection-5'/actor)['free/Run']
            scene=Heat(s,k,source,refs[f'{n}-{m}']['cols'])
            assert refs[f'{scene.sheet}-{scene.block}']['cols']==scene.count
            publish(s,scene,a.folder,a.masters,a.pick)
