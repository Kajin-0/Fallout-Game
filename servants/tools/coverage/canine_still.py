"""Endpoint studies from the six-column canine strips.

The only evidence for these conditions is a set of stills. Use the canine's
own registered rest, with no incoming action, timing or invented selector.
"""
from pathlib import Path
import argparse,json
import numpy as np
from scipy.spatial.transform import Rotation
from theatre import land,publish,move,patch
from fauna_end import AnimalStage
from fracture import pool,SCAR,INNER,BONE,bead,shell,transform
from quadruped import canine
from elemental import charred,bone

SOURCE={'Charred':12,'Torn':13,'Bisected':15,'Remains':16}
# Positions relative to the native resting pivot in metres. The endpoint
# scatter is inferred from the separated parts in the first and last views.
REST=[(-.52,-.99,.6),(.41,-.69,-.2),(-.29,.64,2.4),(.21,1.08,-1.4),(.73,.36,1.1)]


class Outcome:
    count=1
    software=[Path(__file__).with_name(k+'.py') for k in
              ('canine_still','fauna_end','quadruped','elemental')]

    def __init__(self,stage,k):
        self.s=stage
        self.kind=k
        self.key='body/Rest'+k
        self.clock=dict(ms=[950],source='Static. Inspector hold only.',events={})

    def controls(self):
        return dict(sheet=104,block=SOURCE[self.kind],also=[14] if self.kind=='Charred' else [],
                    seed=430,cut=-.048,pads=REST,base='RiseBack key 0',clock=self.clock)

    def prepare(self):
        self.s.r.reset()
        self.matrix=canine(self.s.r,'Supine',0)[self.s.r.restore]
        self.flags=np.zeros(len(self.s.q.faces),'i')

    def frame(self,i):
        s=self.s
        q=s.q
        v,h,m=s.pose(self.matrix)
        x,y,z=s.centers.T
        k=self.kind
        parts=[];extra=[]
        def select(mask):
            a=np.zeros(len(s.free),bool)
            a[s.free]=mask
            assert not np.any(a&s.mask) and a.any()
            return shell(q,v,a,self.flags,True)
        def rest(part):
            return land([part])[0][0]
        wave=.017*np.sin(60*z)*np.cos(41*x)
        def close(c,r,n):
            return rest(bead(c,r,SCAR,[0,0,1],48,n,.24))
        if k=='Charred':
            body,_=patch(q,v,s.free)
            parts.append(charred(body,430))
        if k=='Torn':
            side=((y+.10)**2+((z-.70)*.78)**2<(.284+wave)**2)&(x<.028)
            parts.append(select(~side))
            chest=np.array([.139,-.097,.187])
            parts.append(bead(chest,[.14,.228,.115],INNER,None,88,83,.16))
            for a in range(3):
                off=np.array([0,.054*a,0])
                parts.append(bone(chest+[-.11,-.106,.065]+off,chest+[.018,-.073,.129]+off,.014,BONE,61+a))
            extra.extend(pool(.055,-.07,.51,1,392))
            extra.extend(pool(-.18,.51,.28,1,391))
        if k=='Bisected':
            front=y>-.048+wave
            torso=select(front)
            back=select(~front)
            rotation=Rotation.from_rotvec([.12,.06,-.44]).as_matrix()
            parts+=[torso,rest(transform(back,rotation,[.19,-.36,.19],[.19,0,.19]))]
            extra.extend(pool(.14,-.126,.41,1,82))
            extra.append(close([.09,-.21,0],[.14,.23,.081],34))
        if k=='Remains':
            # Transport the complete protected collar as one rigid unit.
            # Only a few isolated sections of the body survive on 104-16.
            d=np.array([-.45,.01,-h.v[:,2].min()])
            h=move(h,d);m[:3,3]+=d
            masks=[(y<-.47)&(z<.42),(y<-.23)&(z<.28)&(x>0),
                   (y>.18)&(z<.34)&(x<0),(y>.31)&(z<.23)&(x>0),
                   (y<-.19)&(y>-.305)&(z>.53)&(z<.75)&(x<0)]
            used=np.zeros(len(y),bool)
            for j,(a,(cx,cy,rz)) in enumerate(zip(masks,REST,strict=True)):
                small=select(a&~used);used|=a
                r=Rotation.from_rotvec([j*.26,j*.7,rz]).as_matrix()
                parts.append(rest(transform(small,r,[cx,cy,.12],small.v.mean(0))))
            for j,(cx,cy) in enumerate([(-.36,-.73),(.52,-.43),(.16,.28),(-.19,.06)]):
                extra.append(close([cx,cy,0],[.07,.09,.043],j))
            extra.extend(pool(.12,.16,.37,1,63))
        return s.compose(h,m,parts,extra,28.,['rest'])


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for name in ('root','out','masters','refs'):parser.add_argument(name,type=Path)
    a=parser.parse_args()
    refs=json.loads(a.refs.read_bytes())['blocks']
    assert refs['104-12']['sha256']==refs['104-14']['sha256']
    s=AnimalStage(a.root,'Dog')
    for kind,block in SOURCE.items():
        r=refs['104-'+str(block)]
        assert r['kind']=='facing' and (r['cols'],r['rows'])==(6,1)
        publish(s,Outcome(s,kind),a.out,a.masters)
