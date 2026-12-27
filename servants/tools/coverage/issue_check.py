"""Compare issued barrel lengths in the same camera as the original run."""
import argparse,csv,json
from pathlib import Path
from types import SimpleNamespace
import numpy as np
from camera5 import basis
from flight import render_prop
from ordnance import GROUPS,SUITS,model,equipped
from tracks import load_takes,revision
from verify_props import fingerprint


def verify(folder,pre,dest):
    dest.mkdir(parents=True,exist_ok=False)
    measurements=json.loads((pre/'implementations.json').read_text())
    after={};shapes={};vault={}
    for kind in GROUPS:
        v,f,c=model(kind)
        lo,hi=float(v[:,1].min()),float(v[:,1].max())
        shapes[kind]=dict(digest=fingerprint(model(kind)),marks=[lo,hi],span_m=hi-lo,
                          envelope_m=np.ptp(v,axis=0).tolist(),checked={})
        for d,(image,_,_) in enumerate(render_prop((v,f,c),ppm=245)):
            image.save(dest/(kind+'-'+str(d)+'.png'))
    for actor in SUITS:
        path=folder/actor
        meta=json.loads((path/'manifest.json').read_text())['entries']
        tracks=load_takes(path)
        for k,t in tracks.items():
            family=k.split('/')[0]
            assert family in GROUPS and revision(t)==meta[k]['revision']
            record=shapes[family]
            actual=measurements[family]
            assert actual['digest']==meta[k]['stock'] and record['digest']==meta[k]['profile']
            assert actual['checked'][actor][k][2]==meta[k]['base']
            v,f,c=model(family)
            n=0
            for _,m in t:
                if m.get('prop') is None:continue
                a=np.asarray(m['prop'])
                axis=a[3:].reshape(3,3)
                assert np.max(abs(axis.T @ axis-np.eye(3)))<1e-5
                assert np.linalg.det(axis)>.99998
                moved,faces,colors=equipped(SimpleNamespace(prop=(family,a[:3],axis)))
                assert np.array_equal(f,faces) and np.array_equal(c,colors)
                assert np.max(abs(moved-v @ axis.T-a[:3]))<1e-7
                n+=1
            assert n==actual['checked'][actor][k][1]
            record['checked'].setdefault(actor,{})[k]=[n,revision(t)]
            if actor=='Vault':vault[k]=t
    for kind in GROUPS:
        print(kind,shapes[kind]['digest'],sum(v[0] for poses in shapes[kind]['checked'].values() for v in poses.values()))
    (dest/'issued.json').write_text(json.dumps(shapes,indent=1))
    with (pre/'Lengths.csv').open() as stream:rows=list(csv.DictReader(stream))
    for row in rows:
        row.update(previous_px=row['projected'],previous_error_pct=row['error_pct'])
        family=row['family']
        if family not in GROUPS:continue
        action,i=row['model_pose'].split()
        m=vault[action].meta[int(i)]
        axis=np.array(m['prop'][3:]).reshape(3,3)[:,1]
        camera=basis(m.get('elevation',22.5))[1][int(row['row'])]
        new=shapes[family]['span_m']*np.linalg.norm(camera @ axis)*float(row['source_height'])/float(row['metres'])
        observed=float(row['observed'])
        row.update(projected=round(new,2),error_pct=round(100*(new-observed)/observed,1),
                   outside=abs(new-observed)>float(row['allowance_px']))
    with (dest/'Lengths.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0])
        w.writeheader();w.writerows(rows)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('masters','measurements','output'):p.add_argument(k,type=Path)
    a=p.parse_args()
    verify(a.masters,a.measurements,a.output)
