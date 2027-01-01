"""Build selected registered action plates for a private playable overlay.

Each take is resolved from a versioned control bank. The attached implement
participates in the same depth pass and ground light as the body.
"""
import argparse
import json
from pathlib import Path
import os
import time

import numpy as np
from action_bake import Baker, bake, pack, receipt, valid
from pauldron import ShellRig
from tracks import load_takes, digest, encode, file_hash, revision
from prop_registry import attachment
from emission import render_light, LIGHT
from projectile import launch
import plume
import fire_stream


class PlayerBaker(Baker):
    implements={}
    def render(self, layer=None):
        if self.r.prop is not None:
            custom=self.implements.get(self.r.prop[0]) or attachment(self.r.prop[0])
            if custom:self.r.accessory=custom
        return super().render(layer)


def render(root, folder, dest, actor, keys, scale, sample, *, implements=None, profile=None):
    start=time.monotonic()
    dest=dest/actor
    dest.mkdir(exist_ok=True,parents=True)
    entries=json.loads((folder/actor/'manifest.json').read_text())['entries']
    takes=load_takes(folder/actor)
    rig=ShellRig(root,actor)
    if actor!='Vault':
        assert file_hash(Path(os.environ['O'])/(actor+'.image'))==rig.source.map_digest
    b=PlayerBaker(rig)
    b.ppm*=scale
    stamp=receipt(rig,b)
    if implements:
        if not profile or not all(k.split('/')[0] in implements for k in keys):
            raise ValueError('Missing equipment profile')
        b.implements=implements
        stamp['equipment']=profile
    flash=file_hash(Path(__file__).with_name('emission.py'))
    stamp['overlay']={p.name:file_hash(p) for p in (Path(__file__),Path(__file__).with_name('launcher_prop.py'),
                                                        Path(__file__).with_name('prop_registry.py'))}
    n=cached=0
    for key in keys:
        entry=entries[key]
        if entry['mode']=='withheld registration' or key.startswith('body/'):
            raise ValueError('Take requires separate verification')
        take=takes[key]
        assert revision(take)==entry['revision']
        pick=sample if sample else list(range(len(take)))
        if key=='smg10/Inspect':
            from shared_smg import land_inspection
            take=land_inspection(take)
        frames=[take[i] for i in pick]
        sig=digest([stamp,key,entry['revision'],pick,flash] if key in LIGHT else [stamp,key,entry['revision'],pick])
        if key.startswith('smg10/'):
            import shared_smg
            sig=digest([sig,file_hash(shared_smg.__file__),file_hash(shared_smg.selected())])
        if key.startswith(('pistol/', 'pistol223/', 'plasmaPistol/')):
            import shared_pistol
            sig=digest([sig,file_hash(shared_pistol.__file__),file_hash(shared_pistol.selected())])
        if actor=='Metal' and key=='knife/Thrust':
            sig=digest([sig,file_hash(Path(__file__).with_name('pauldron.py'))])
        if key.startswith(('huntingRifle/', 'heavy/')):
            import shared_rifle
            sig=digest([sig,file_hash(Path(shared_rifle.__file__)),
                        file_hash(shared_rifle.selected(key.split('/')[0]))])
        if key.startswith('minigun/'):
            sig=digest([sig,file_hash(Path(__file__).with_name('rotary_prop.py'))])
        if key.startswith('heavy/'):
            sig=digest([sig,file_hash(Path(__file__).with_name('support_props.py'))])
        if key.startswith('rocketLauncher/'):
            sig=digest([sig,file_hash(Path(__file__).with_name('launcher_prop.py'))])
        if key=='heavy/Flame':
            sig=digest([sig,plume.source(),file_hash(Path(__file__).with_name('fire_stream.py'))])
        if key=='rocketLauncher/Launch':
            sig=digest([sig,plume.source()])
        if key=='spear/Cast':
            sig=digest([sig,file_hash(Path(__file__).with_name('projectile.py'))])
        prefix=key.replace('/','-')
        index=dest/(prefix+'.json')
        if valid(index,sig,dest):
            cached+=1
            continue
        result,images=bake(rig,b,key,frames,prepared=True)
        # Some inherited takes place their cues only in the registered
        # clock. Read by original exposure number, even for partial builds.
        lighting=frames
        if key in ('smg10/Fire','smg10/FireHigh'):
            # Native grouped light cues are indexed on the full nine-key take.
            if len(take)!=9:
                raise ValueError('Changed SMG burst clock')
            lighting=[(m,dict(row,event='discharge' if i in (1,3,5) else None))
                      for i,(m,row) in zip(pick,frames,strict=True)]
        if key in ('huntingRifle/Fire','huntingRifle/FireHigh'):
            events=entry['clock']['events']
            if {int(k) for k,v in events.items() if v=='discharge'}!={0,2,4}:
                raise ValueError('Changed grouped rifle clock')
            lighting=[(m,dict(row,event=events.get(str(i)))) for i,(m,row) in zip(pick,frames,strict=True)]
        if key in ('pistol/High','pistol/Low'):
            from emission import sidearm_lights
            sidearm_lights(b,key,frames,pick,result,images)
        else:
            render_light(b,key,lighting,result,images)
        if key=='heavy/Flame':
            fire_stream.render(b,key,frames,result,images)
        if key=='rocketLauncher/Launch':
            plume.render(b,key,frames,result,images)
            if not sample:plume.round_views(b,frames,result,images)
        if key=='spear/Cast' and not sample:launch(b,frames,result,images)
        audit=rig.audit()
        assert result['head_local']<1e-8 and result['head_raster']<.00001
        assert all(f['lowest']>=-.005 for f in result['samples']),result['minimum']
        page=pack(dest/(prefix+'-'+sig[:12]+'.webp'),images)
        result.update(signature=sig,actor=actor,key=key,revision=entry['revision'],atlas=page,
                      clock=entry['clock'],verification=stamp,keys=pick,partial=bool(sample),
                      prop=key.split('/')[0])
        if actor=='Metal' and key=='knife/Thrust' and any(r.get('event')=='impact' for m,r in frames):
            result['corrective']=rig.socket_info
        tmp=index.with_suffix('.new')
        tmp.write_text(encode(result)+'\n')
        tmp.replace(index)
        n+=len(pick)
        print(actor,key,'x',len(pick),'bytes',page['bytes'],'floor mm',round(result['minimum']*1000,3),
              'head microns',round(result['head_raster']*1e6,4),'sec',round(time.monotonic()-start,2),flush=True)
    print(actor,n,'keys baked',cached,'actions reused',flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for name in ('masters','folder','dest'):
        p.add_argument(name,type=Path)
    p.add_argument('actors',nargs='+')
    p.add_argument('--keys',nargs='+',required=True)
    p.add_argument('--scale',type=float,default=1.)
    p.add_argument('--sample',type=int,nargs='+')
    args=p.parse_args()
    if not 0.4<=args.scale<=1.5: p.error('Use 0.4 to 1.5 density')
    for actor in args.actors:
        render(args.masters,args.folder,args.dest,actor,args.keys,args.scale,args.sample)
