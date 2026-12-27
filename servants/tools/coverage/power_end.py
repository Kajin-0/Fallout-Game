"""Power-suit studies. Use the supplied advanced suit for action order
only. No change to the standard T51b selection policy or appearance."""
from pathlib import Path
import argparse
import numpy as np
from theatre import Stage,aff,patch,land,publish,move,palm
from terminal import Terminal
from separation import Split
from elemental import Heat
from tracks import load_takes,revision
from fracture import pool,bead,INNER
from rig import rot


class Divide(Split):
    software=[*Split.software,Path(__file__)]
    count=13
    clock=dict(ms=[95]*13,events={'0':'impact','3':'release','9':'upper landing','12':'rest'},
               source='Project preview. No timestamps in the source.')
    # From the exposed side of block 16. Chest falls rearward as the lower
    # section kneels. Separate angle, drift and height about the waist.
    angles=[0,0,0,12,28,42,59,76,88,96,92,94,94]
    offset=[0,0,0,-.11,-.205,-.33,-.45,-.49,-.524,-.57,-.59,-.61,-.61]
    up=[0,0,0,1.245,1.153,.995,.819,.653,.437,0,0,0,0]
    leg=[0,0,1,2,3,4,5,6,7,8,9,9,9]

    def __init__(self,stage,tracks):
        self.s=stage;self.q=stage.q;self.z=1.182
        self.t=tracks['body/Back']
        self.top=tracks['free/Idle']
        assert len(self.t)==10

    def controls(self):
        return dict(sheet=143,block=16,waist=self.z,source='Heavy suit analogue. T51b rest and knockdown.',
                    angles=self.angles,offset=self.offset,up=self.up,leg=self.leg,clock=self.clock,
                    parents=[revision(self.t),revision(self.top)])

    def cap(self,v):
        q=self.q
        p=np.median(v[self.rim],axis=0) if len(self.rim) else q.p[1]
        return bead(p,[.20,.165,.079],INNER,None,88,2,.09)

    def frame(self,i):
        q=self.q
        pose,meta=self.t[self.leg[i]]
        q.restore('body/Back',self.leg[i],pose,meta)
        self.matrix=pose.copy()
        v,head,h=self.s.partition()
        if i<3:
            allparts,dz=land([head,patch(q,v,self.s.free)[0],palm(q,5),palm(q,9)])
            head,*cast=allparts
            h=aff([0,0,dz]) @ h
            self.matrix[:,2,3]+=dz
        else:
            cast,dz=land([patch(q,v,self.lower)[0],self.cap(v)])
            self.matrix[:,2,3]+=dz
            q.restore('free/Idle',0,*self.top[0])
            v,head,h=self.s.partition()
            t=np.eye(4)
            t[:3,:3]=rot(self.angles[i],min(i*4,23),-min(i*3,23))
            t[:3,3]=[.041*(i-3) if i<9 else .23,self.offset[i],self.up[i]]-t[:3,:3] @ q.p[1]
            parts=[head,patch(q,v,self.upper)[0],palm(q,5),palm(q,9),self.cap(v)]
            parts=[a.moved(a.v @ t[:3,:3].T+t[:3,3]) for a in parts]
            shift=-min(p.v[:,2].min() for p in parts)
            if i<9:shift=max(0.,shift)
            delta=[0,0,shift]
            head,*top=[move(p,delta) for p in parts]
            t=aff(delta) @ t
            h=t @ h;self.matrix[1:12]=t @ q.matrices()[1:12]
            cast+=top
        fx=pool(.056,-.052,.245,(i-6)*.21,13)+pool(.218,-.732,.252,(i-8)*.276,16)
        event=self.clock['events'].get(str(i))
        return self.s.compose(head,h,cast,fx,min(28.,22.5+max(0,i-4)*1.2),[event] if event else [])


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','folder','masters'):p.add_argument(k,type=Path)
    p.add_argument('--pick',nargs='+',type=int)
    a=p.parse_args()
    s=Stage(a.root,'T51b')
    chunks=Terminal(s,'Explode',dict(sheet=143,clips=[None,17],chest=.236,opening=.087,
                    plate=True,analogue='Advanced armoured actor, different helmet and rig.'))
    ash=Heat(s,'Meltdown',None,analogue=(143,18,11))
    for scene in (Divide(s,load_takes(a.root/'heavy-v5/T51b')),chunks,ash):
        if not isinstance(scene,Divide):scene.software=[*scene.software,Path(__file__)]
        publish(s,scene,a.folder,a.masters,a.pick)
