"""Transfer registered motion only after reproducing the city display mesh.

The original display pass provides the registration witness. The new pose
solver receives only the disconnected body partition. Head and hair use a
single rigid transform from their immutable local coordinates.
"""
from pathlib import Path
import argparse
import json
import numpy as np

from city_profiles import Resident, SHEETS
from independent import CITY, atlas
from native_effects import NativeEffect, PHASES
from resident_end import BLOCKS, ResidentStage, CityFall, CitySequence
from residue import ResidentResidue
from rigid_source import Source, fingerprint
from theatre import publish
from tracks import load_takes, revision, file_hash


class Display(Source):
    def __init__(self, root, display, game, actor):
        self.name = actor
        self.root = display
        ident = CITY[actor]
        mesh = display/(ident+'.npz')
        self.albedo = display/(ident+'.image')
        proof = json.loads((display/'match.json').read_bytes())[ident]
        page, keys, density = atlas(game, actor)
        if (density != 153 or file_hash(page) != proof['accepted'] or
                file_hash(display/'art/city'/page.name) != proof['accepted'] or
                keys != json.loads((display/(ident+'-keys.json')).read_bytes()) or
                file_hash(mesh) != proof['mesh'] or file_hash(self.albedo) != proof['albedo']):
            raise ValueError('Display reconstruction differs from registered city bank')
        meta = json.loads((root/'originals'/(actor+'.json')).read_bytes())
        if proof['albedo'] not in [v['digest'] for v in meta['maps'].values() if v['space']=='sRGB']:
            raise ValueError('Unrecognized costume')
        with np.load(mesh,allow_pickle=False) as archive:
            self.v,self.faces,self.uv = (archive[k] for k in ('v','faces','uv'))
        self.ids = np.arange(len(self.v),dtype='i')
        self.meta = dict(sha256=meta['sha256'], maps=meta['maps'],fingerprint={})
        for k in ('v','faces','uv','ids'):
            arr = getattr(self,k)
            arr.flags.writeable = False
            self.meta['fingerprint'][k] = fingerprint(arr)
        self.assert_intact()
        self._partition()
        self.witness = {k:proof[k] for k in ('accepted','mesh','albedo','views')}

    def manifest(self):
        return dict(super().manifest(), display=self.witness)


def profile(root, display, game, actor):
    return Resident(root.parent,actor,model=Display(root,display,game,actor))


def render(a):
    tracks=load_takes(a.root/'collection-5/Vault')
    tracks['body/Chopped']=load_takes(a.root/'endings-v1/Vault')['body/Chopped']
    info=json.loads((a.root/'collection-5/Vault/manifest.json').read_bytes())['entries']
    melt=a.parent/'Vault/body-Meltdown.npz'
    with np.load(melt) as archive:
        tracks['body/Meltdown']=[(m,dict(elevation=22.5+min(5.5,max(0,(i-6)*1.375))))
                                 for i,m in enumerate(archive['pose'])]
    for actor in a.actors:
        model=Display(a.root,a.display,a.game,actor)
        stage=ResidentStage(a.root,actor,model=model)
        assert np.abs(stage.r.w.sum(1)-1).max()<1e-10
        assert len(stage.r.w)==len(model.body)
        print(actor,'locked',len(model.head),'body',len(model.body),stage.r.reg,flush=True)
        for name in a.clips:
            key='body/'+name
            if name in PHASES:
                scene=NativeEffect(stage,name,a.parent)
            elif name in ('Back','Forward'):
                scene=CityFall(stage,key,tracks[key],info[key]['clock'])
            elif name=='Meltdown':
                scene=ResidentResidue(stage,name,tracks[key],file_hash(melt))
            else:
                scene=CitySequence(stage,name,tracks[key],revision(tracks[key]))
            scene.software=[*scene.software,Path(__file__),Path(__file__).parents[1]/'animation/city_study.py']
            publish(stage,scene,a.folder,a.masters,a.pick)
        model.assert_intact()


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('root','folder','masters','display','game','parent'):
        p.add_argument(k,type=Path)
    names=[*BLOCKS,*PHASES]
    p.add_argument('actors',nargs='+',choices=list(SHEETS))
    p.add_argument('--clips',nargs='+',choices=names,default=names)
    p.add_argument('--pick',type=int,nargs='+')
    render(p.parse_args())
