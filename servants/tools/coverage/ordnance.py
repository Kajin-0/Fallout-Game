"""Two restrained class corrections supported by both broadside views.

Only the exposed shaft lengths change. Existing receiver, wrist sockets,
sight, stock flare, diameters, finger poses and trigger times are immutable.
Only the visual muzzle and rear exhaust move with the new ends.
"""
from functools import lru_cache
from pathlib import Path
import argparse,json
import numpy as np
from verify_props import master,fingerprint
from tracks import Take,load_takes,write_takes,revision,file_hash,encode
from render_takes import render

GROUPS=('heavy','rocketLauncher')
SUITS=('Vault','Combat','Metal','Leather','Jacket','T51b')
# Signed component offsets in local metres along +Y. The exposed pipe on
# the waist model lies between the second ring and the flared nozzle.
ENDS={'heavy':(0.,.120),'rocketLauncher':(.065,-.070)}


@lru_cache(None)
def model(kind):
    v,f,c=master(kind)
    vertices=v.copy()
    lo,hi=ENDS[kind]
    y=v[:,1]
    if kind=='heavy':
        vertices[y>.85,1]+=hi
    else:
        vertices[y<-.30,1]+=lo
        vertices[(y>-.30)&(y<-.24),1]+=.025
        vertices[(y>.45)&(y<.5),1]+=-.026
        vertices[y>.50,1]+=hi
    # No reversal across a ring or in any indexed surface.
    for j in range(3):
        i,k=f[:,j],f[:,(j+1)%3]
        assert np.all((y[i]-y[k])*(vertices[i,1]-vertices[k,1])>=0)
    assert np.allclose([vertices[:,1].min(),vertices[:,1].max()],[y.min()+lo,y.max()+hi])
    return vertices,f,c


def equipped(rig):
    kind,center,axes=rig.prop
    assert np.max(abs(axes.T @ axes-np.eye(3)))<1e-5 and np.linalg.det(axes)>.99998
    v,f,c=model(kind)
    return v @ axes.T+center,f,c


def marks(kind,frame):
    if frame.get('prop') is None:return frame
    a=np.asarray(frame['prop'])
    axis=a[3:].reshape(3,3)[:,1]
    points=dict(frame['points'])
    for k,offset in zip(('butt','muzzle'),ENDS[kind]):
        if k not in points:
            raise ValueError(('Missing socket',kind,k))
        points[k]=(points[k]+offset*axis).tolist()
    return dict(frame,points=points)


def prepare(args,actor):
    systems=[]
    if actor=='T51b':
        for tag in ('plate00','reelfit01'):
            systems.append((args.work/'masters',json.loads((args.work/'metrics'/(tag+'-bank.json')).read_text())))
    else:
        systems.append((args.a02/'masters',json.loads((args.a02/'masters/projected80.json').read_text())))
    entries={};tracks={};donors={}
    for base,rows in systems:
        for row in rows:
            k=row['key'];g=k.split('/')[0]
            if row['actor']!=actor or g not in GROUPS:continue
            src=row['source']
            if src not in donors:donors[src]=load_takes(base/src/actor)
            parent=donors[src][k]
            assert revision(parent)==row['revision'] and k not in entries
            original=base.parent/'bakes'/row.get('atlas',src)/actor/(k.replace('/','-')+'.json')
            info=json.loads(original.read_text())
            assert info['revision']==row['revision'] and not info['partial']
            frames=[marks(g,meta) for meta in parent.meta]
            child=Take(parent.pose.copy(),frames,parent.source+' | two exposed sockets')
            assert all(x.get('prop')==y.get('prop') for x,y in zip(parent.meta,frames))
            tracks[k]=child
            entries[k]=dict(mode='rigid class length',clock=info['clock'],revision=revision(child),
                            source=src,base=row['revision'],receipt=file_hash(original),
                            profile=fingerprint(model(g)),stock=fingerprint(master(g)))
    assert len(entries)==(20 if actor in ('Vault','T51b') else 22),len(entries)
    dest=args.work/'masters'/args.run/actor
    write_takes(dest,tracks)
    (dest/'manifest.json').write_text(encode(dict(actor=actor,entries=entries))+'\n')
    return entries


def make(a):
    proof=dict(models={g:fingerprint(model(g)) for g in GROUPS},recipe=file_hash(Path(__file__)))
    for actor in a.actors:
        records=prepare(a,actor)
        keys=a.only or sorted(records)
        assert all(records[k]['profile']==proof['models'][k.split('/')[0]] for k in keys)
        render(a.a01/'masters',a.work/'masters'/a.run,a.work/'bakes'/a.run,
               actor,keys,1.,a.sample,implements={g:equipped for g in GROUPS},profile=proof)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('a01','a02','work'):p.add_argument(k,type=Path)
    p.add_argument('run')
    p.add_argument('actors',choices=SUITS,nargs='+')
    p.add_argument('--only',nargs='+')
    p.add_argument('--sample',nargs='+',type=int)
    make(p.parse_args())
