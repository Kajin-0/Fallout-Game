"""Check the class model and project its two labeled ends in a fixed camera.

Marks are manual observations of the supplied actor strips, in source pixels.
Retain occluded endpoints and their error bands as diagnostics. No fitting of
individual shots, matching to an inventory icon or aligning by the best pixel.
"""
import argparse
import csv
from functools import lru_cache
import json
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from camera5 import basis
from flight import render_prop
from melee_props import equipment,implement
from native_transfer import prop_model
from tracks import load_takes,revision
from verify_props import compare,fingerprint,master
from yard_master import model_hashes

BLUNT=('hammer','stick')
CLASSES=('pistol','smg10','huntingRifle','heavy','minigun','rocketLauncher','spear','knife',*BLUNT)


@lru_cache(None)
def model(kind):
    geometry=implement(kind) if kind in BLUNT else master(kind)
    assert all(np.array_equal(x,y) for x,y in zip(geometry,prop_model(kind),strict=True)),kind
    return geometry


def rigid(actor,family,samples):
    if family not in BLUNT:
        return compare(actor,family,samples)
    v,t,c=model(family)
    biggest=0.
    for m in samples:
        xyz=np.asarray(m['prop'])
        pos,mat=xyz[:3],xyz[3:].reshape(3,3)
        assert np.all(np.isfinite(xyz)) and np.max(abs(mat.T @ mat-np.eye(3)))<1e-5
        assert np.linalg.det(mat)>.99998
        a,b,d=equipment(SimpleNamespace(name=actor,prop=(family,pos,mat)))
        assert np.array_equal(b,t) and np.array_equal(c,d)
        biggest=max(biggest,float(np.max(abs(a-(v @ mat.T+pos)))))
    assert biggest<1e-7
    return biggest


def class_check(opts):
    out=opts.out
    out.mkdir(parents=True,exist_ok=False)
    guides={}
    results={}
    with (opts.a02/'engineering/Data/Prop-classes.csv').open() as inp:
        prior={r['class_id']:r['digest'] for r in csv.DictReader(inp)}
    for k in CLASSES:
        mesh=model(k)
        seen=model_hashes()[k] if k in BLUNT else fingerprint(mesh)
        if k in prior:assert seen==prior[k]
        v=mesh[0]
        lo,hi=float(v[:,1].min()),float(v[:,1].max())
        guides[k]=[0 if k in ('knife',*BLUNT) else lo,.739 if k=='hammer' else hi]
        results[k]=dict(digest=seen,span_m=hi-lo,envelope_m=(v.max(0)-v.min(0)).tolist(),
                        checked={},delta_m=0.,marks=guides[k])
        for d,(im,_,_) in enumerate(render_prop(mesh,ppm=245)):
            im.save(out/(k+'-'+str(d)+'.png'))
    vault={}
    def audit(actor,key,action,source):
        k=key.split('/')[0]
        if k not in CLASSES:return
        out=results[k]
        markers=[m for m in action.meta if m.get('prop') is not None]
        if not markers:return
        delta=rigid(actor,k,markers)
        out['delta_m']=max(out['delta_m'],float(delta))
        out['checked'].setdefault(actor,{})[key]=[source,len(markers),revision(action)]
        if actor=='Vault':vault[key]=action
    # Native and old review-only kit have different coverage from the selected
    # installed registry. A later registered controller always takes priority.
    for key,t in load_takes(opts.a01/'masters/collection-5/Vault').items():
        vault[key]=t
    groups={}
    for r in json.loads((opts.a02/'masters/projected80.json').read_text()):
        groups.setdefault((r['actor'],r['source']),[]).append(r)
    for (actor,folder),rows in groups.items():
        location=opts.a01/'masters/collection-5' if folder=='accepted' else opts.a02/'masters'/folder
        db=load_takes(location/actor)
        for r in rows:
            key=r['key']
            assert revision(db[key])==r['revision']
            audit(actor,key,db[key],folder)
    for group in [opts.a02/'masters/blunt-yard',*opts.bank]:
        for folder in sorted(group.glob('*/takes.json')):
            for k,action in load_takes(folder.parent).items():
                audit(folder.parent.name,k,action,group.name)
    (out/'implementations.json').write_text(json.dumps(results,indent=1))
    scale=opts.height/opts.metres
    items=[]
    for key,block,index,d,x,y,u,v,err,note in json.loads(opts.marks.read_text()):
        family=key.split('/')[0]
        action=key
        pose=index
        if action=='huntingRifle/Single':
            action='huntingRifle/Fire';pose=[0,1,6,7][index]
        data=vault[action].meta[pose]
        q=np.asarray(data['prop'])
        forward=q[3:].reshape(3,3)[:,1]
        lo,hi=guides[family]
        facing=basis(22.5)[1][d]
        predicted=float(np.linalg.norm(facing @ forward))*(hi-lo)*scale
        observed=float(np.hypot(u-x,v-y))
        # The standing-height uncertainty is separate from the two-end read.
        band=err+observed/opts.height
        items.append(dict(family=family,action=key,block=block,index=index,row=d,
             observed=round(observed,2),projected=round(predicted,2),
             error_pct=round(100*(predicted-observed)/observed,1),
             allowance_px=round(band,2),outside=abs(predicted-observed)>band,
             mask=note,model_pose=action+' '+str(pose),source_height=opts.height,
             metres=opts.metres,x=x,y=y,u=u,v=v))
    with (out/'Lengths.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=items[0])
        w.writeheader();w.writerows(items)
    for k,r in results.items():
        count=sum(o[1] for records in r['checked'].values() for o in records.values())
        print(k,len(r['checked']),count,r['delta_m'],[i['error_pct'] for i in items if i['family']==k])


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('a01','a02','marks','out'):p.add_argument(k,type=Path)
    p.add_argument('--bank',action='append',type=Path,default=[])
    p.add_argument('--height',type=float,default=64.)
    p.add_argument('--metres',type=float,default=1.72)
    class_check(p.parse_args())
