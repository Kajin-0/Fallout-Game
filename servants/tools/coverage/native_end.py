"""Independent female terminal binding for 133. Native anatomy and costume.

Re-use discrete contact tracks, without borrowing physique, weights, UVs or
head attachments. This implementation keeps the entire protected partition
rigid, including during a release. No source data is written.
"""
import argparse
from types import SimpleNamespace
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from theatre import Stage,patch,move,aff,land,publish
from terminal import Terminal
from native_transfer import Woman,digest_bytes
from tracks import load_takes,revision,file_hash
from fracture import Ballistic,bead,transform,shell,sprays,SCAR,INNER,pool
from performance import view,smooth
from rigid_source import check_rigid
from rig import unit

CUES={
 'Ripped':(15,[*range(16),*range(17,22)],
           {0:'contact',2:'arm release',4:'second impact',5:'release',11:'knees bend',16:'land',20:'rest'}),
 'Explode':(18,list(range(17)),{0:'contact',2:'burst',3:'release',6:'shin falls',16:'rest'}),
 'Chunk':(14,list(range(22)),{0:'hit',1:'burst',11:'fold',17:'land',21:'rest'}),
 'Chest':(16,list(range(19)),{0:'hit',3:'burst',10:'fall',13:'land',18:'rest'}),
 'Chopped':(17,[0,1,2,3,4,5,6,7,8,10,11],{0:'hit',3:'release',8:'ground',10:'rest'}),
 'Meltdown':(19,[0,1,2,3,4,5,6,7,8,10],{0:'hit',4:'release',7:'land',9:'rest'})
}


class NativeStage(Stage):
    def __init__(self,root,work):
        self.w=w=Woman(root,work)
        model=w.q
        neutral=np.array([model.profile['rest'][k] for k in w.n])
        self.q=SimpleNamespace(source=model,name=w.name,faces=model.faces,uv=model.uv,
                               metrics={},names=w.n,neutral=neutral,zero=np.repeat(np.eye(4)[None],len(w.n),0))
        self.q.audit=self.verify
        self.textured(self.q)
        self.native=dict(geometry=model.manifest(),albedo=w.texture,actor=w.name,
                         rig='native 27 controls',ppm=153)
        self.b=w.camera
        self.ppm=153
        self.shadow_ppm=76.5
        self.side=1680
        self.buf=np.empty((6,self.side,self.side,4),np.uint8)
        self.style=0
        self.gain=1.
        self.errors=[]

    def verify(self):
        self.w.q.assert_intact()
        assert self.w.texture==digest_bytes(self.b.tex)
        return dict(max_local=max(self.errors),albedo=self.w.texture,guard=self.w.q.manifest())

    def sample(self,key,source):
        mat,_,trace,v=self.w.sample(key,source)
        self.errors.append(trace['local'])
        head,ids=patch(self.q,v,self.mask,8)
        assert np.array_equal(ids,self.head_ids)
        return mat,v,head,np.asarray(trace['matrix'])


class NativeEnd(Terminal):
    software=[Path(__file__),Path(__file__).with_name('terminal.py'),Path(__file__).with_name('native_transfer.py')]

    def __init__(self,s,clip,take,proxy=False):
        self.s=s;self.q=s.q
        self.clip=clip;self.key='body/'+clip
        self.profile=dict(plate=False)
        self.air=[];self.drops=[];self.flags=np.zeros(len(s.q.faces),np.int32)
        self.face=None
        self.w=w=s.w
        self.track=take
        self.block,self.indices,self.marks=CUES[clip]
        self.count=len(self.indices)
        self.clock=dict(ms=[95]*self.count,events={str(i):v for i,v in self.marks.items()},
                        source='Project terminal exposures. Static strip does not supply a rate.')
        self.seed=19647
        self.rng=np.random.default_rng(self.seed)
        self.proxy=proxy
        self.rest=w.anchor
        self.order={k:j for j,k in enumerate(w.n)}

    def controls(self):
        return dict(sheet=133,block=self.block,clock=self.clock,seed=self.seed,
                    source='collection-5' if self.clip not in ('Chopped','Meltdown') else
                           ('endings-v1' if self.clip=='Chopped' else 'heat'),
                    order=self.indices,parent=revision(self.track) if not self.proxy else str(self.proxy),
                    placement='keep intact protected surface',directions='one strip, all camera labels inferred')

    def location(self,name,offset=(0,0,0)):
        m=self.matrix[self.order[name]]
        return m[:3,:3] @ (self.rest[name]+offset)+m[:3,3]

    def base(self,i):
        self.matrix,v,head,h=self.s.sample(self.key,self.track[self.indices[i]])
        return v,head,h

    def masks(self):
        q=self.q;src=q.source
        f=q.faces[self.s.free]
        assert not src.keep[f].any()
        u=src.world[f].mean(1)
        x,y,z=u.T
        noise=np.sin(87*x+101*z)*.006+np.cos(110*y-92*z)*.004
        def lift(test):
            out=np.zeros(len(q.faces),bool);out[self.s.free]=test
            assert not (out&self.s.mask).any()
            return out
        def limb(side,names):
            idx=[self.order[k+'.'+side] for k in names]
            return src.weights[:,idx].sum(1)[f].mean(1)>.44
        if self.clip=='Explode':
            self.shins=[lift((z<.63+noise)&limb(k,['shin','boot'])) for k in ['L','R']]
        if self.clip in ('Ripped','Chopped'):
            arms=[limb(side,['upper','forearm','palm','sleeve','thumb','fingers','thumb_tip','tips']) for side in ['L','R']]
            self.arm=lift(arms[0]|((x<-.096+noise)&(z>1.18)&(z<1.481)))
            self.top=lift((z>1.112+noise)|arms[0]|arms[1])
            self.lower=self.s.free&~self.top
        self.wound=lift((((x-(.064 if self.clip=='Ripped' else .015))**2+((z-1.335)*.92)**2)**.5)<.083+noise)
        self.xyz=u

    def prepare(self):
        self.masks()
        if self.clip=='Explode':
            self.shatter()
        elif self.clip=='Ripped':
            v,h,m=self.base(2)
            at=self.location('upper.L')
            self.scatter(at,[-.82,.18,1.19],2,31,34,.62)
            for part in self.split(v,self.arm,12):
                self.send(part,2.12,[-.48+self.rng.uniform(-.19,.21),self.rng.uniform(-.38,.23),
                                     self.rng.uniform(-.36,1.04)],self.rng.normal(0,6,3),True)
            v,h,m=self.base(4)
            self.face=Ballistic(h,4.35,[.44,.29,1.27],[-4.63,1.8,1.18],self.count,bounce=.12)
            self.release=m
            self.scatter(self.location('chest',[-.045,0,.327]),[.51,-.29,1.97],4,148,52,.79)
        elif self.clip=='Chunk':
            v,h,m=self.base(0)
            self.face=Ballistic(h,.45,[.52,.38,1.47],[-4.1,-1.33,1.89],self.count,bounce=.1)
            self.release=m
            self.scatter(self.location('chest',[0,0,.348]),[.46,-.25,1.75],1,85,48,.72)
        if self.clip in ('Ripped','Chest','Chunk'):
            for i in ([1,2,3,4,6,8] if self.clip=='Chest' else [0,1,3,5]):
                self.base(i)
                self.scatter(self.location('chest',[.05,-.04,.15]),[.53,-.83,1.27],i,126+i,18,.57)

    def shatter(self):
        v,h,m=self.base(2)
        self.release=m
        self.release_pose=self.matrix.copy()
        self.face=Ballistic(h,2.69,[.28,-.028,2.72],[-3.1,-1.2,2.6],self.count,bounce=.12)
        self.parts=[]
        for mask,name,side in zip(self.shins,['boot.L','boot.R'],[-1,1]):
            self.parts.append(self.leg(shell(self.q,v,mask,self.flags),self.location(name),side))
        at=self.origin=self.location('chest',[0,0,.033])
        rng=self.rng
        for mesh in self.split(v,self.s.free&~self.shins[0]&~self.shins[1],42):
            direction=unit((mesh.v.mean(0)-at)*[1,1.42,.46]+rng.normal(0,.026,3))
            vel=direction*rng.uniform(.39,.66)+[0,0,rng.uniform(.16,1.56)]
            self.send(mesh,2.6,vel,unit(rng.normal(size=3))*rng.uniform(4,8.5),True)
        for j in range(5):
            self.scatter(at+[0,-.05,(j-2)*.09],[0,0,.93+.25*j],2+j*.41,180+j,32,1.04)
            self.scatter(at,[.15,.05,1.29],3+j*.32,370+j,8,1.21,True)

    def debris(self,i):
        parts=[];effects=[]
        if i<3:
            v,h,m=self.base(i)
            parts.append(patch(self.q,v,self.s.free)[0])
        else:
            self.matrix=self.release_pose
            h=self.face.at(i);m=self.face.matrix(i) @ self.release
            for part,pivot,side,vec in self.parts:
                u=i-(4 if side<0 else 6)
                angle=np.interp(u,[0,1,2,3,4,5,6,7],[0,8,28,60,92,86,94,94])
                offset=[-.385,-.178,0] if side<0 else [.051,.248,0]
                t=Rotation.from_rotvec(vec*(angle/94)).as_matrix()
                parts.append(land([transform(part,t,pivot+smooth(u/4.7)*np.array(offset),pivot)])[0][0])
            parts.extend(o.at(i) for o in self.air if i in o.states)
            effects+=pool(0,-.04,.285,(i-6)/8,3)+pool(.44,-.12,.138,(i-11)/5,16)
        if i in (2,3):
            for j in range(15):
                a=j*2.4
                d=unit(np.array([np.cos(a),np.sin(a),np.sin(5*a)]))
                effects.append(bead(self.origin+d*(.135 if i==2 else .18),[.018,.015,.12],
                                    (255,185,76,80),d,24,j,.26))
        return h,m,parts,effects,view('Explode',i)

    def wounds(self,i):
        k=self.clip
        v,h,m=self.base(i)
        mask=self.s.free.copy()
        effects=[];parts=[]
        if k=='Ripped' and i>=3:mask&=~self.arm
        if k!='Chunk' and i>=int(k=='Chest'):mask&=~self.wound
        released=self.face is not None and i in self.face.states
        z=v[self.q.faces[mask].reshape(-1),2].min()
        if not released:z=min(z,h.v[:,2].min())
        v[:,2]-=z
        self.matrix[:,2,3]-=z
        h=move(h,[0,0,-z]);m=aff([0,0,-z]) @ m
        parts.append(patch(self.q,v,mask)[0])
        if released:
            h=self.face.at(i);m=self.face.matrix(i) @ self.release
        if k!='Chunk' and i>=int(k=='Chest'):
            p=self.location('chest',[.064 if k=='Ripped' else .015,0,.145])
            parts.append(bead(p,[.062,.067,.072],INNER,None,88,3))
        if k=='Ripped' and i>=3:
            parts.append(bead(self.location('chest',[-.094,0,.172]),[.045,.062,.077],SCAR,None,88,4))
        parts.extend(o.at(i) for o in self.air if i in o.states)
        floor={'Ripped':16,'Chunk':17,'Chest':13}[k]
        if i>=floor:
            x,y=self.location('chest')[:2]
            effects+=pool(x,y,.39,(i-floor+.28)/(self.count-floor),164)
        return h,m,parts,effects,self.track[self.indices[i]][1].get('elevation',view('Ripped',self.indices[i]))

    def frame(self,i):
        fn={'Explode':self.debris,'Chopped':self.sever,'Meltdown':self.residue}.get(self.clip,self.wounds)
        h,m,parts,extras,el=fn(i)
        extras+=sprays(self.drops,i)
        return self.s.compose(h,m,parts,extras,el,[self.marks[i]] if i in self.marks else [])

    def sever(self,i):
        j=self.indices[i];v,h,m=self.base(i);row=self.track[j][1]
        if j<3:parts=[patch(self.q,v,self.s.free)[0]]
        else:
            limbs,dz=land([patch(self.q,v,self.lower)[0]])
            self.matrix[:,2,3]+=dz
            top=check_rigid(row['top'])
            mm,vu,h,mat=self.s.sample(self.key,(np.array(row['upper_pose']),self.track[2][1]))
            parts=[h,patch(self.q,vu,self.top)[0]]
            parts=[transform(p,top[:3,:3],top[:3,3],np.zeros(3)) for p in parts]
            dz=-min(p.v[:,2].min() for p in parts)
            if j<8:dz=max(0,dz)
            parts=[move(p,[0,0,dz]) for p in parts]
            h=parts.pop(0);m=aff([0,0,dz]) @ top @ mat
            for k,n in self.order.items():
                if not k.startswith(('boot','shin','thigh','pelvis')):
                    self.matrix[n]=aff([0,0,dz]) @ top @ mm[n]
            parts+=limbs
        stain=pool(.012,.121,.285,(j-5)*.264,923)+pool(.204,-.582,.292,(j-5)*.237,511)
        return h,m,parts,stain,row['elevation']

    def residue(self,i):
        from elemental import bone,trail,WET
        j=self.indices[i];v,h,m=self.base(i)
        x,y,z=self.xyz.T
        keep=np.zeros(len(self.s.free),bool)
        keep[self.s.free]=z<2.4-.46*j+.21*np.sin(x*39+z*47)*np.cos(y*58)
        parts=[]
        if keep.any():parts.append(patch(self.q,v,keep)[0])
        if j>=2:
            r=Rotation.from_rotvec([min(1,max(0,(j-5)/3))*1.34,.1,0]).as_matrix()
            joint=lambda n:r @ self.location(n)
            links=[('pelvis','chest',.036),('upper.L','upper.R',.027)]
            for side in ['.L','.R']:
                for a,b in [('upper','forearm'),('forearm','palm'),('thigh','shin'),('shin','boot')]:
                    links.append((a+side,b+side,.022))
            bone_parts=[bone(joint(a),joint(b),radius,(188,155,100,8),n) for n,(a,b,radius) in enumerate(links)]
            for t in range(5):
                p=r @ self.location('chest',[0,0,.04*t])
                bone_parts.append(bead(p,[.14,.06,.011],(187,153,99,9),None,88,t))
            if j>=6:
                bone_parts,dz=land(bone_parts)
                if j>=8:
                    bone_parts=land([transform(p,Rotation.from_rotvec([.09*j,.12*n,-.28*n]).as_matrix(),
                                     p.v.mean(0),p.v.mean(0)) for n,p in enumerate(bone_parts)])[0]
            parts+=bone_parts
        if j>=5:
            h=self.face.at(i);m=self.face.matrix(i) @ self.release
        elif j==4:
            self.face=Ballistic(h,4.4,[.138,-.323,1.41],[-2.38,-.93,1.86],self.count,bounce=.12)
            self.release=m
        return h,m,parts,trail(j,WET,min(1,max(0,(j-2)/6)),self.rng),self.track[j][1]['elevation']


def make(root,folder,masters,actors,clips,pick,heat):
    tracks=load_takes(root/'collection-5/Vault')
    tracks['body/Chopped']=load_takes(root/'endings-v1/Vault')['body/Chopped']
    proof=''
    if 'Meltdown' in clips:
        assert heat
        proof=file_hash(heat)
        with np.load(heat) as data:
            tracks['body/Meltdown']=[(m,dict(elevation=22.5+min(5.5,max(0,(i-6)*1.375)))) for i,m in enumerate(data['pose'])]
    for costume in actors:
        s=NativeStage(root,costume=='Workwear')
        for clip in clips:
            scene=NativeEnd(s,clip,tracks['body/'+clip],proof if clip=='Meltdown' else False)
            publish(s,scene,folder,masters,pick)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','folder','masters'):p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+',choices=['Workwear','VaultFemale'])
    p.add_argument('--clips',nargs='+',choices=list(CUES),default=list(CUES))
    p.add_argument('--pick',nargs='+',type=int)
    p.add_argument('--heat',type=Path)
    a=p.parse_args()
    make(**vars(a))
