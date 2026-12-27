"""Apply the Vault exposure table to native female and resident bindings.

Only a posed set of joints crosses from the Vault master. Each skin uses
its own rig, costume, hand and head partitions. Activation is review-only.
"""
import argparse
import json
from pathlib import Path

import numpy as np

from elemental import CUES, Heat
from native_end import NativeStage
from resident_end import FILES, ResidentStage, SHEETS
from theatre import publish
from tracks import file_hash

NATIVE = ['VaultFemale','Workwear']
PHASES = tuple(k for k in CUES if k!='Meltdown')


class NativeEffect(Heat):
    software = [Path(__file__), *Heat.software, *FILES]

    def __init__(self,stage,key,parent):
        super().__init__(stage,key,None)
        src=parent/'Vault'/('body-'+key+'.npz')
        receipt=src.with_suffix('.json')
        self.origin=dict(pose=file_hash(src),controls=file_hash(receipt))
        meta=json.loads(receipt.read_bytes())
        assert meta['controls']['selection']==self.order and meta['clock']==self.clock
        assert len(meta['samples'])==self.count
        self.source=meta['samples']
        with np.load(src) as data:
            self.pose=data['pose']
            assert self.pose.shape==(self.count,20,4,4)
            assert np.array_equal(data['head'],[row['head'] for row in self.source])
        self.resident=isinstance(stage,ResidentStage)

    def controls(self):
        info=super().controls()
        info.update(parent=self.origin,transfer='Vault 142 study. No matching local hit event.',
                    native=self.s.q.name,study=True,
                    rest=self.count-1 if self.k!='Flaming' else None)
        return info

    def prepare(self):
        # Sample only the non-protected surface of the target binding.
        if self.resident:
            pos=self.s.centers
        else:
            f=self.q.faces[self.s.free]
            assert not self.q.source.keep[f].any()
            pos=self.q.source.world[f].mean(1)
        x,y,z=pos.T
        self.wave=.158*np.sin(68*x+21*y)+.104*np.cos(40*z+54*y)+.073*np.cos(245*z+71*x)
        self.height=z
        self.ordering={k:i for i,k in enumerate(self.s.w.n)}
        if self.resident:
            for side in ['.R','.L']:
                self.ordering['palm'+side]=self.ordering['forearm'+side]

    def attached(self,i):
        # The ash descent is already baked into the final Vault matrices.
        # Use its last standing key and apply that release once on this body.
        donor=min(i,19) if self.k=='ElectricAsh' else i
        el=self.source[i]['elevation']
        key='free/Run' if self.k=='Flaming' else self.key
        self.matrix,v,h,mat=self.s.sample(key,(self.pose[donor],dict(elevation=el)))
        def anchor(bone,delta=(0.,0.,0.)):
            m=self.matrix[self.ordering[bone]]
            return m[:3,:3] @ (self.s.w.anchor[bone]+delta)+m[:3,3]
        # Map effect sockets, never alter the accepted anatomy. The city
        # palm and toe are endpoints of a parent, not independent joints.
        p=np.empty((20,3))
        p[0],p[1],p[3]=[anchor(k) for k in ('pelvis','chest','head')]
        p[2]=p[1]+.8*(p[3]-p[1])
        for side,a,l in [('.R',5,12),('.L',9,16)]:
            p[a:a+3]=[anchor(k+side) for k in ('upper','forearm','palm')]
            p[a-1]=p[2]+.32*(p[a]-p[2]) if self.resident else anchor('clavicle'+side)
            p[l:l+3]=[anchor(k+side) for k in ('thigh','shin','boot')]
            p[l+3]=anchor('boot'+side,(0,.116,-.049))
        assert np.isfinite(p).all()
        return el,v,h,mat,[],p,self.matrix[:,:3,:3]


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in ('root','output','tracks'):
        p.add_argument(name,type=Path)
    p.add_argument('actors',nargs='+',choices=NATIVE+list(SHEETS))
    p.add_argument('--parent',type=Path,required=True)
    p.add_argument('--clips',nargs='+',choices=PHASES,default=PHASES)
    p.add_argument('--pick',type=int,nargs='+')
    a=p.parse_args()
    for actor in a.actors:
        stage=NativeStage(a.root,actor=='Workwear') if actor in NATIVE else ResidentStage(a.root,actor)
        for k in a.clips:
            scene=NativeEffect(stage,k,a.parent)
            publish(stage,scene,a.output,a.tracks,a.pick)


if __name__=='__main__':
    main()
