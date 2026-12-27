"""Transfer the registered contact controls to the standard suit family.

Disjoint body masks affect copies in the current draw only. The entire
protected surface uses one rigid transform, even at separation. The Vault
specials already in the game are never replaced by these transfers.
"""
from pathlib import Path
import argparse, json
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from scipy.optimize import brentq
from theatre import Stage,patch,move,palm,land,aff,publish,DEATH
from fracture import Ballistic,assemble,bead,shell,stream,sprays,transform,solid,pool,RED,SCAR,BONE,INNER
from performance import pose,view,smooth
from rig import unit,align

PROFILE={
    'Combat':dict(sheet=134,clips=[15,18],chest=.215,opening=.076,plate=True),
    'Metal':dict(sheet=138,clips=[16,19],chest=.214,opening=.078,plate=True),
    'Leather':dict(sheet=135,clips=[16,19],chest=.19,opening=.066,plate=False),
    'Jacket':dict(sheet=137,clips=[15,18],chest=.181,opening=.065,plate=False),
    'Peasant':dict(sheet=139,clips=[13,16],chest=.172,opening=.059,plate=False)
}
CLOCK={'Ripped':{'0':'contact','2':'arm release','4':'second impulse','5':'separation',
                 '11':'knees fold','17':'landing','21':'hold'},
       'Explode':{'0':'contact','2':'internal flash','3':'release','7':'shins tip','16':'hold'}}


class Terminal:
    software=[Path(__file__)]
    def __init__(self,stage,clip,profile):
        self.s=stage;self.q=q=stage.q
        self.profile=profile
        self.clip=clip;self.key='body/'+clip
        self.count=(23 if q.name=='Peasant' else 22) if clip=='Ripped' else 17
        self.clock=dict(ms=[95]*self.count,events=CLOCK[clip],
                        source='Project terminal clock. Reference cells have no timestamps.')
        self.rng=np.random.default_rng(32724)
        self.air=[];self.drops=[];self.flags=np.zeros(len(q.faces),np.int32)
        self.face=None
        self.arm=self.breast=self.legs=None

    def controls(self):
        return dict(**self.profile,block=self.profile['clips'][self.clip=='Explode'],
                    clock=self.clock,seed=32724,primary=self.clip,
                    placement='release complete protected part',directions='one source strip, other angles inferred')

    def masks(self):
        q=self.q;s=self.s
        # Compute every mask on the induced body. Indices in a protected
        # triangle can never enter the cut set, directly or via proximity.
        rev=np.full(len(q.source.v),-1,int)
        rev[q.source.body]=np.arange(len(q.v))
        f=rev[q.faces[s.free]]
        assert f.min()>=0
        xyz=q.v[f].mean(1)
        x,y,z=xyz.T
        def lift(a):
            keep=np.zeros(len(q.faces),bool);keep[s.free]=a
            assert not np.logical_and(keep,s.mask).any()
            return keep
        noise=.009*np.sin(x*114+z*81)+.007*np.cos(y*125-z*81)
        weighted=q.w[:,9:12].sum(1)[f].mean(1)
        self.arm=lift((weighted>.42)&(x<-.145+noise)|(x<-.235+noise)&(z>.93))
        radius=self.profile['opening']
        self.chip=lift(((x-.096)**2+((z-1.26)*.82)**2<(radius+noise)**2))
        self.breast=lift((x<-.093+noise)&(z>1.127+noise)&(z<1.47)&(y>-.205))
        foot=q.w[:,12:20].sum(1)[f].mean(1)
        self.legs=[lift((x*sign>0)&(z<.61+noise*2)&(foot>.5)) for sign in [-1,1]]
        assert self.chip.any() and self.arm.any() and all(t.any() for t in self.legs)

    def split(self,v,mask,n):
        centers=v[self.q.faces[mask]].mean(1)
        pivots=centers[self.rng.choice(len(centers),n,False)]
        ids=cKDTree(pivots).query(centers)[1]
        for index in range(n):
            if np.count_nonzero(ids==index)<5:continue
            sel=np.zeros(len(mask),bool)
            sel[mask]=ids==index
            yield shell(self.q,v,sel,self.flags,True)

    def send(self,part,when,vel,spin,soft=False):
        fold=.93 if soft and not self.profile['plate'] else 0
        self.air.append(Ballistic(part,when,vel,spin,self.count,fold=fold,bounce=.18))

    def point(self,x,y,z):
        return self.q.p[1]+self.q.d[1] @ np.array([x,y,z-1.025])

    def scatter(self,x,v,i,seed,n,broad,hard=False):
        self.drops.extend(stream(x,v,i,seed,n,broad,self.count,hard))

    def base(self,i):
        q=pose(self.q,self.clip,min(i,21))
        v,head,mat=self.s.partition()
        keep=self.s.free.copy()
        if self.clip=='Ripped':
            keep &= ~self.chip
            if i>=3:keep &= ~(self.arm|self.breast)
        # Ground only the parts still in the pose. The released limb
        # must never push the remaining torso off the floor.
        right=palm(q,5)
        z=min(v[q.faces[keep].reshape(-1),2].min(),right.v[:,2].min())
        if self.clip=='Explode' or i<3:z=min(z,palm(q,9).v[:,2].min())
        if self.clip=='Explode' or i<5:z=min(z,head.v[:,2].min())
        v[:,2]-=z;q.p[:,2]-=z
        head=move(head,[0,0,-z])
        return v,head,aff([0,0,-z]) @ mat,keep

    def prepare(self):
        self.masks()
        if self.clip=='Ripped':self.ripped()
        else:self.explode()

    def ripped(self):
        rng=self.rng;q=self.q
        for i in (0,1,2,3,4,6):
            v,head,mat,keep=self.base(i)
            if i<2:
                self.scatter(self.point(.09,-.16,1.27),[.52,-.83,.95],i,17+i,22,.52)
            elif i==2:
                self.scatter(q.p[9],[-1.16,-.08,1.23],i,36,31,.71)
                self.send(palm(q,9),2.12,[-.46,.17,1.04],[7,-3,5])
                for part in self.split(v,self.arm,9):
                    self.send(part,2.1,[-.43+rng.uniform(-.35,.21),rng.uniform(-.46,.27),
                                        rng.uniform(-.67,1.31)],rng.normal(0,6,3),True)
            elif i in (3,4):
                self.scatter(self.point(-.122,-.08,1.394),[-.65,-.2,1.22],i,72+i,24,.61)
                if i==4:
                    # A whole rigid release preserves the accepted face.
                    # No historic breakup operator is applied to this part.
                    self.face=Ballistic(head,4.48,[.42,.32,1.21],[-4.6,1.79,1.18],self.count,bounce=.11)
                    self.release=mat
                    self.scatter(q.p[2],[.48,-.37,2.42],5,25,36,.75)
            else:self.scatter(self.point(.094,-.09,1.294),[.59,-.45,.42],i,87,8,.46)

    def leg(self,mesh,pivot,side):
        # Settle the detached shin using heel and cut-end support.
        top=mesh.v[mesh.v[:,2]>mesh.v[:,2].max()-.065].mean(0)
        axis=unit(top-pivot)
        yaw=np.radians(15 if side<0 else 35)
        low=(mesh.v-pivot) @ axis<.23
        def fall(z):return align(axis,unit(np.array([np.cos(yaw),np.sin(yaw),z])))
        def gap(z):
            h=(mesh.v-pivot) @ fall(z)[2]
            return h[low].min()-h[~low].min()
        angle=brentq(gap,-.95,.95)
        return mesh,pivot,side,Rotation.from_matrix(fall(angle)).as_rotvec()

    def explode(self):
        q=self.q;rng=self.rng
        v,head,mat,_=self.base(2)
        self.release=mat
        self.face=Ballistic(head,2.7,[.254,-.022,2.77],[-3.14,-1.14,2.69],self.count,bounce=.16)
        self.shins=[]
        for mask,j,side in zip(self.legs,[16,12],[-1,1]):
            part=shell(q,v,mask,self.flags)
            self.shins.append(self.leg(part,q.p[j+2].copy(),side))
            self.send(palm(q,5 if side>0 else 9),2.66,[side*.22,-.19,.91],[4,side*6,-4])
        self.blast=mid=self.point(0,-.015,1.184)
        mask=self.s.free&~self.legs[0]&~self.legs[1]
        for n,piece in enumerate(self.split(v,mask,54)):
            delta=piece.v.mean(0)-mid
            axis=unit(delta*[1,1.6,.45]+rng.normal(0,.036,3))
            vel=axis*rng.uniform(.42,.82)+[0,0,rng.uniform(.19,1.42)]
            vel[:2]*=.75 if abs(delta[0])>.28 else 1
            spin=unit(rng.normal(size=3))*rng.uniform(3.5,10.5)
            self.send(piece,2.42+.48*min(1,np.linalg.norm(delta)/.48),vel,spin,True)
        for j in range(5):
            p=mid+[-.025+.07*(j%2),-.07+.04*j,(j-2)*.11]
            self.scatter(p,[0,0,1+j*.245],3+j*.3,220+j,30,1.08)
            self.scatter(p,[0,0,1.55],3+j*.35,260+j,7,1.2,True)
        self.scatter(mid+[0,0,.36],[.58,.28,2.79],6,316,12,.45,True)

    def frame(self,i):
        q=self.q;k=self.clip;parts=[];effects=[]
        if k=='Ripped' or i<3:
            v,h,m,keep=self.base(i)
            parts+=[patch(q,v,keep)[0],palm(q,5)]
            if k=='Explode' or i<3:parts.append(palm(q,9))
            if k=='Ripped':
                # Injury volume remains on the trunk side of the neck.
                r=self.profile['opening']
                parts.append(bead(self.point(.096,-.04,1.264),[r,.16,r*1.22],INNER,q.d[1][:,2],88,2))
                if i>=3:
                    parts.append(bead(self.point(-.113,-.017,1.29),[.077,.117,.153],SCAR,q.d[1][:,2],88,2))
                    for j in range(3):
                        axis=q.d[1][:,0]
                        parts.append(bead(self.point(-.151,-.018,1.23+j*.047),[.012,.013,.058],BONE,axis,24,j))
                if i>=5:
                    h=self.face.at(i);m=self.face.matrix(i) @ self.release
                    parts.append(bead(self.point(-.01,-.02,1.476),[.07,.07,.043],SCAR,q.d[1][:,2],48,7))
                if i>=17:
                    effects+=pool(.07,1.17,.37,(i-16.8)/4.2,31)
                    effects+=pool(-.14,.88,.235,(i-17.1)/4,51)
        else:
            h=self.face.at(i);m=self.face.matrix(i) @ self.release
            for part,pivot,side,vec in self.shins:
                u=i-(4 if side<0 else 7)
                angle=np.interp(u,[0,1,2,3,4,5,6,7],[0,8,28,60,92,86,94,94])
                offset=[-.414,-.192,0] if side<0 else [.038,.278,0]
                t=Rotation.from_rotvec(vec*(angle/94)).as_matrix()
                moved=transform(part,t,pivot+smooth(u/4.7)*np.array(offset),pivot)
                parts.append(land([moved])[0][0])
            effects+=pool(0,-.05,.26,(i-6)/8,3)
            effects+=pool(.47,-.15,.138,(i-12)/5,15)
        if k=='Explode' and i in (2,3):
            for j in range(12):
                a=j*2.4
                d=unit(np.array([np.cos(a),np.sin(a),np.sin(5*a)]))
                point=self.blast+d*(.135 if i==2 else .183)
                effects.append(bead(point,[.019,.02,.116],(255,181,70,85),d,24,j,.27))
                effects.append(bead(point,[.014,.017,.083],(255,234,171,84),d,24,j,.18))
        parts.extend(o.at(i) for o in self.air if i in o.states)
        effects+=sprays(self.drops,i)
        self.matrix=q.matrices().copy()
        # Once separated, the rigid head owns its world location. The
        # body matrix still identifies the reference pose at release.
        el=view(k,i)
        markers=[self.clock['events'][str(i)]] if str(i) in self.clock['events'] else []
        return self.s.compose(h,m,parts,effects,el,markers)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for arg in ('root','folder','masters'):p.add_argument(arg,type=Path)
    p.add_argument('actors',nargs='+',choices=list(PROFILE))
    p.add_argument('--clips',nargs='+',choices=list(CLOCK),default=list(CLOCK))
    p.add_argument('--scale',type=float,default=1)
    p.add_argument('--pick',type=int,nargs='+')
    p.add_argument('--edits',type=Path)
    a=p.parse_args()
    edits=json.loads(a.edits.read_bytes()) if a.edits else {}
    for actor in a.actors:
        stage=Stage(a.root,actor,a.scale)
        for k in a.clips:
            config=dict(PROFILE[actor])
            config.update(edits.get('common',{}))
            config.update(edits.get(actor,{}))
            publish(stage,Terminal(stage,k,config),a.folder,a.masters,a.pick)
