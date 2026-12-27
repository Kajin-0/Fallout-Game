"""Recover the two-column wrap in the supplied male sheets.

Drive the upper and lower registered suit limbs from the accepted articulated
performance. Re-evaluate grounding against each actual armored shell.
"""
import argparse
from pathlib import Path
import numpy as np
from theatre import Stage,patch,move,palm,aff,land,publish
from fracture import pool,bead,SCAR,INNER
from rigid_source import check_rigid,transform
from tracks import load_takes,revision

PROFILES={'Combat':(134,17,1.096),'Leather':(135,18,1.108),'Metal':(138,18,1.108),
          'Jacket':(137,17,1.102),'Peasant':(139,15,1.106)}


class Split:
    key='body/Chopped'
    software=[Path(__file__)]
    count=12
    clock=dict(ms=[95]*12,events={'0':'impact','2':'release','8':'ground','11':'hold'},
               source='Prior timing. Two columns by six rows give a single chronological wrap.')

    def __init__(self,stage,source):
        self.s=stage;self.q=stage.q
        self.t=source
        assert len(source)==12
        self.sheet,self.block,self.z=PROFILES[self.q.name]

    def controls(self):
        return dict(sheet=self.sheet,block=self.block,waist=self.z,
                    source='endings-v1',parent=revision(self.t),clock=self.clock,
                    projection='one observed strip, NW inferred, other views reconstructed')

    def prepare(self):
        q=self.q
        upper=np.zeros(len(q.source.v),bool)
        upper[q.source.body]=(q.v[:,2]>self.z)|(q.w[:,4:12].sum(1)>.36)
        self.upper=(upper[q.faces].sum(1)>=2)&self.s.free
        self.lower=self.s.free&~self.upper
        assert not np.any(q.source.keep[q.faces[self.lower]])
        self.rim=np.intersect1d(q.faces[self.upper],q.faces[self.lower])
        assert not q.source.keep[self.rim].any()

    def cap(self,v):
        seam=v[self.rim];p=np.median(seam,axis=0)
        return bead(p,[.139,.113,.083],INNER,None,88,2,.11)

    def frame(self,i):
        q=self.q;pose,row=self.t[i]
        q.restore(self.key,i,pose,row)
        self.matrix=pose.copy()
        v,face,h=self.s.partition()
        if i<3:
            parts=[face,patch(q,v,self.s.free)[0],palm(q,5),palm(q,9)]
            parts,shift=land(parts)
            face=parts.pop(0)
            h=aff([0,0,shift]) @ h
            self.matrix[:,2,3]+=shift
        else:
            limbs,dz=land([patch(q,v,self.lower)[0],self.cap(v)])
            self.matrix[:,2,3]+=dz
            q.restore(self.key,i,np.array(row['upper_pose']),self.t.meta[2])
            v,face,h=self.s.partition()
            top=check_rigid(row['top'])
            parts=[face,patch(q,v,self.upper)[0],palm(q,5),palm(q,9),self.cap(v)]
            parts=[a.moved(transform(a.v,top)) for a in parts]
            dz=-min(a.v[:,2].min() for a in parts)
            # A ballistic copy may still be airborne. Never pin it early.
            if i<8:dz=max(0,dz)
            parts=[move(a,[0,0,dz]) for a in parts]
            face=parts.pop(0)
            h=aff([0,0,dz]) @ top @ h
            self.matrix[1:12]=aff([0,0,dz]) @ top @ q.matrices()[1:12]
            parts+=limbs
        stain=pool(.012,.121,.285,(i-5)*.264,923)+pool(.204,-.582,.292,(i-5)*.237,511)
        return self.s.compose(face,h,parts,stain,row['elevation'],[row['event']] if row.get('event') else [])


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for a in ['root','folder','masters']:p.add_argument(a,type=Path)
    p.add_argument('actors',nargs='+',choices=list(PROFILES))
    p.add_argument('--pick',nargs='+',type=int)
    args=p.parse_args()
    source=load_takes(args.root/'endings-v1/Vault')[Split.key]
    for actor in args.actors:
        s=Stage(args.root,actor)
        publish(s,Split(s,source),args.folder,args.masters,args.pick)
