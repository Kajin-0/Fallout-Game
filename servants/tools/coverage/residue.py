"""Final residue for the 133 and 142 transfers on separate body guides.

The last columns show a settled debris pile. A released component cannot
remain suspended on the last exposure. The protected head is always rigid.
At the debris-only key the complete actor is retired together.
"""
from pathlib import Path
import argparse
import json

import numpy as np
from scipy.spatial.transform import Rotation

from elemental import bone, trail, WET
from fracture import Ballistic, assemble, bead, transform
from native_end import NativeStage, NativeEnd
from resident_end import CitySequence, ResidentStage, FILES, SHEETS
from performance import DT
from theatre import patch, publish, land
from tracks import file_hash


class Collapse:
    software = [Path(__file__),Path(__file__).with_name('elemental.py'),*FILES]

    def controls(self):
        c=super().controls()
        c.update(final='independent residue',flight='gravity from exposure 4',
                 seed=19647,clock=self.clock)
        return c

    def prepare(self):
        self.masks()
        _,head,self.release=self.base(4)
        # Use the same exposure interval as the ballistic solver.
        # A downwards release must reach the plane within the strip.
        assert abs(DT-.095)<1e-8
        dt=(self.count-5)*DT
        vel=(.5*9.81*dt*dt-head.v[:,2].min()-.12)/dt
        self.face=Ballistic(head,4,[.138,-.323,vel],[-2.38,-.93,1.86],self.count,bounce=.05)
        assert self.face.hit is not None
        links=[('pelvis','chest',.036),('upper.L','upper.R',.027)]
        for side in ['.L','.R']:
            for a,b in [('upper','forearm'),('forearm','palm'),('thigh','shin'),('shin','boot')]:
                links.append((a+side,b+side,.022))
        loose=[bone(self.location(a),self.location(b),r,(188,155,100,8),n)
               for n,(a,b,r) in enumerate(links)]
        for t in range(5):
            pos=self.location('chest',[0,0,.04*t])
            loose.append(bead(pos,[.14,.06,.011],(187,153,99,9),None,88,t))
        self.bits=[]
        # Detached links spin around their own center. Rotating the body
        # around the scene origin previously threw the ribs past the pool.
        rng=np.random.default_rng(self.seed)
        for part in loose:
            c=part.v.mean(0)
            drift=rng.normal([-.24*c[0],-.28*c[1]],[.13,.12])
            self.bits.append(Ballistic(part,4,[*drift,min(-.53,vel)],rng.normal(0,5,3),
                                       self.count,bounce=.08))
        self.pile=[]
        for j in range(43):
            at=rng.normal(0,[.157,.129,.01])
            z=.035+.088*np.exp(-np.linalg.norm(at[:2])*7)
            self.pile.append(land([bead(at,[.074,.064,z],WET[j%4],None,24,j,.25)])[0][0])

    def frame(self,i):
        if i<4:
            return super().frame(i)
        j=self.indices[i]
        v,_,_=self.base(i)
        h=self.face.at(i)
        m=self.face.matrix(i) @ self.release
        markers=[self.marks[i]] if i in self.marks else []
        el=self.track[j][1]['elevation']
        bodies=[]
        if j<=5:
            x,y,z=self.xyz.T
            keep=np.zeros_like(self.s.free)
            keep[self.s.free]=z<2.4-.46*j+.21*np.sin(x*39+z*47)*np.cos(y*58)
            if keep.any():bodies.append(patch(self.q,v,keep)[0])
        for bit in self.bits:
            obj=bit.at(i)
            if i==self.count-1:
                # Bare bone fragments settle on their broad face. Do not
                # address any textured or skinned part in this operation.
                assert len(obj.uv)==0
                c=obj.v.mean(0)
                direction=np.linalg.eigh(np.cov(obj.v.T))[1][:,-1]
                side=np.cross(direction,[0.,0.,1.])
                angle=-np.arcsin(np.clip(direction[2],-1.,1.))
                if np.linalg.norm(side)>1.e-7:
                    rot=Rotation.from_rotvec(angle*side/np.linalg.norm(side))
                    obj=transform(obj,rot.as_matrix(),c,c)
                obj=land([obj])[0][0]
            bodies.append(obj)
        pool=trail(j,WET,min(1,(j-2)/6),np.random.default_rng(923))
        extras=[land([a])[0][0] for a in pool]
        extras.extend(self.pile[:min(len(self.pile),(j-3)*7)])
        if i<self.count-1:
            return self.s.compose(h,m,bodies,extras,el,markers)
        local=self.s.audit(h,m)
        raster=self.s.audit(h.moved(h.v.astype('f')),m,True)
        assert h.v[:,2].min()<.025 and h.v[:,2].min()>-1.e-6
        residue=assemble([*bodies,*extras])
        low,high=map(float,(residue.v[:,2].min(),residue.v[:,2].max()))
        assert low>=-1.e-6 and high<=.30,(low,high)
        return residue,residue,dict(local=local,raster=raster,head=m.tolist(),lowest=low,
               highest=high,vertices=len(residue.v),elevation=el,events=markers,only_debris=True)


class FemaleResidue(Collapse,NativeEnd):
    pass


class ResidentResidue(Collapse,CitySequence):
    pass


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('root','folder','masters','heat','previous'):
        p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+',choices=['VaultFemale','Workwear',*SHEETS])
    a=p.parse_args()
    with np.load(a.heat) as arr:
        track=[(m,dict(elevation=22.5+min(5.5,max(0,(i-6)*1.375)))) for i,m in enumerate(arr['pose'])]
    for actor in a.actors:
        if actor in SHEETS:
            stage=ResidentStage(a.root,actor)
            code,origin=ResidentResidue,'resident39'
        else:
            stage=NativeStage(a.root,actor=='Workwear')
            code,origin=FemaleResidue,'fv02'
        old=json.loads((a.previous/origin/actor/'body-Meltdown.json').read_bytes())
        scene=code(stage,'Meltdown',track,file_hash(a.heat))
        assert old['clock']==scene.clock and old['controls']['order']==scene.indices
        assert old['verification']==stage.native
        publish(stage,scene,a.folder,a.masters)


if __name__=='__main__':
    main()
