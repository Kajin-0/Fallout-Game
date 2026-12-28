"""Register Vault endings on the separate, full-detail city bindings.

For review only. The resident atlases in the game were built on reduced
models whose binding is not established. Never render from those sprites.
Use female arm and leg axes before mapping to a PrimitiveFemale body.
"""
import argparse
import json
from pathlib import Path
from types import SimpleNamespace

import numpy as np

from city_profiles import MALE, FEMALE, SHEETS, rigid_matrix
from city_still import CityEnd, STATES
from native_end import NativeEnd, CUES
from native_transfer import Woman
from theatre import patch, publish
from tracks import load_takes, revision, file_hash


BLOCKS = dict(Back=12, Forward=13, Chunk=14, Ripped=16, Chest=17,
              Chopped=19, Explode=22, Meltdown=23)
FILES = [Path(__file__), *(Path(__file__).with_name(f+'.py') for f in
         ('city_still','city_profiles','native_end','native_transfer','terminal'))]


class ResidentStage(CityEnd):
    def __init__(self, root, actor, *, model=None):
        super().__init__(root, None, actor, model=model)
        self.female = actor == 'PrimitiveFemale'
        self.donor = Woman(root, False) if self.female else None
        with np.load(root/'registered/Vault.npz') as data:
            self.base = data['zero'].astype('d')
        # Only names and joints cross between the two bindings.
        anchors = dict(zip(FEMALE, self.r.params, strict=True))
        self.w = SimpleNamespace(n=FEMALE[:13], anchor=anchors)
        self.native.update(donor='native female' if self.female else 'Vault male',
                           local_guide=self.r.reg,study=True)

    def sample(self, key, pair):
        m, row = pair
        if self.female:
            poses, prop, _ = self.donor.transfer(key, m, row)
            assert prop is None
            rows = poses[[self.donor.n.index(k) for k in FEMALE]]
            rest = np.array([self.donor.anchor[k] for k in FEMALE])
            axes = rows[:,:3,:3]
            points = np.einsum('ijk,ik->ij',axes,rest)+rows[:,:3,3]
        else:
            rest = self.base[MALE,:3,3]
            points = m[MALE,:3,3]
            axes = rigid_matrix(m,self.base)[MALE,:3,:3]
        full, prop, motion, trace = self.r.fit(key, points, axes, rest, row)
        assert prop is None and trace['links_m'] < 1e-8
        self.errors.append(trace['local'])
        head, ids = patch(self.q, full, self.mask, 8)
        assert np.array_equal(ids,self.head_ids)
        return motion, full, head, motion[2] @ self.r.base


class CityFall:
    software = FILES

    def __init__(self, stage, key, track, clock):
        self.s, self.key, self.track, self.clock = stage, key, track, clock
        self.count = len(track)
        self.block = BLOCKS[key.split('/')[1]]

    def controls(self):
        return dict(sheet=142,block=self.block,parent=revision(self.track),clock=self.clock,
                    guide=self.s.r.reg,study=True,rest=self.count-1,
                    source='Vault motion. Local 107 supports the two rests, not the approach.')

    def prepare(self):
        assert len(self.clock['ms'])==self.count

    def frame(self,i):
        self.matrix,v,h,m = self.s.sample(self.key,self.track[i])
        part = patch(self.s.q,v,self.s.free)[0]
        return self.s.compose(h,m,[part],[],self.track[i][1]['elevation'],
                              ['rest'] if i==self.count-1 else [])


class CitySequence(NativeEnd):
    software = FILES

    def __init__(self, stage, name, track, parent):
        super().__init__(stage,name,track,parent)
        # The city forearm owns its palm endpoint. No separate wrist
        # control or borrowed skin weights are required.
        for side in ['.L','.R']:
            self.order['palm'+side]=self.order['forearm'+side]
        if not stage.female:
            self.indices = list(range(len(track)))
            self.block = BLOCKS[name]
            self.count = len(track)
            self.marks = {self.indices.index(i):v for i,v in
                          ((CUES[name][1][j],v) for j,v in CUES[name][2].items())
                          if v!='rest'}
            self.marks[self.count-1]='rest'
            self.clock=dict(ms=[95]*self.count,events={str(k):v for k,v in self.marks.items()},
                            source='Project terminal exposures. No archived timecodes in sheet 142.')

    def controls(self):
        row=super().controls()
        row.update(sheet=133 if self.s.female else 142,block=self.block,
                   source='Vault terminal transfer. No local chronological strip or kill condition.',
                   guide=self.s.r.reg,study=True,rest=self.count-1)
        if self.s.r.label=='LongHair':
            row['independent_endpoint']='107-'+str(STATES[self.clip])
        return row

    def masks(self):
        s=self.s
        x,y,z=s.centers.T
        wave=.007*np.sin(103*x+61*z)+.003*np.cos(y*95-104*z)
        def subset(mask):
            keep=np.zeros(len(s.free),bool)
            keep[s.free]=mask
            assert keep.any() and not (s.mask & keep).any()
            assert not self.q.source.keep[self.q.faces[keep]].any()
            return keep
        def limb(*idx):
            return s.r.w[:,idx].sum(1)[s.r.f].mean(1)>.44
        self.xyz=s.centers
        if self.clip=='Explode':
            self.shins=[subset((z<.62+wave)&limb(i,i+1)) for i in [4,9]]
        if self.clip in ('Ripped','Chopped'):
            self.arm=subset(limb(6,7)|((x<-.096+wave)&(z>1.18)&(z<1.481)))
            self.top=subset((z>1.055+wave)|s.arms)
            self.lower=s.free&~self.top
        chest=self.rest['chest'][2]+.145
        self.wound=subset(((x-(.064 if self.clip=='Ripped' else .015))**2+
                           ((z-chest)*.92)**2)**.5<.082+wave)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('root','folder','masters'):
        p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+',choices=list(SHEETS))
    p.add_argument('--clips',nargs='+',choices=list(BLOCKS),default=list(BLOCKS))
    p.add_argument('--index',type=Path,required=True)
    p.add_argument('--heat',type=Path,required=True)
    p.add_argument('--pick',type=int,nargs='+')
    a=p.parse_args()
    grids=json.loads(a.index.read_text())['blocks']
    path=a.root/'collection-5/Vault'
    tracks=load_takes(path)
    tracks['body/Chopped']=load_takes(a.root/'endings-v1/Vault')['body/Chopped']
    records=json.loads((path/'manifest.json').read_bytes())['entries']
    with np.load(a.heat) as arr:
        tracks['body/Meltdown']=[(m,dict(elevation=22.5+min(5.5,max(0,(i-6)*1.375))))
                                  for i,m in enumerate(arr['pose'])]
    for actor in a.actors:
        stage=ResidentStage(a.root,actor)
        for name in a.clips:
            key='body/'+name
            track=tracks[key]
            if name in ('Back','Forward'):
                if actor!='LongHair':
                    continue  # existing local 141 and 130 sequences
                scene=CityFall(stage,key,track,records[key]['clock'])
            else:
                parent=file_hash(a.heat) if name=='Meltdown' else revision(track)
                scene=CitySequence(stage,name,track,parent)
            data=scene.controls()
            ref=str(data['sheet'])+'-'+str(data['block'])
            grid=grids[ref]
            # 142-19 wraps as two columns by six rows. These rows are
            # chronological pairs, not six views of a two-key gesture.
            n=grid['cols']*(grid['rows'] if grid['kind']=='wrap' else 1)
            assert n==scene.count,(ref,n,scene.count)
            publish(stage,scene,a.folder,a.masters,a.pick)


if __name__=='__main__':
    main()
