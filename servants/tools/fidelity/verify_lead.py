"""Verify physical constraints, immutable contacts and parent surface deltas."""
from pathlib import Path
import argparse
import json
import numpy as np
from pole_lead import KEYS, ACTORS
from tracks import load_takes, revision, LockedRig
from surface import Surface
from props import equipment


def tested_pose(q, mesh, k, i, sample):
    q.restore(k,i,*sample)
    v, faces, _ = equipment(q)
    state = mesh.snapshot(v[faces])
    crossings = {k:c['triangles'] for k,c in state['crossings'].items() if c['triangles']}
    return crossings, q.metrics[-1]


def compare(root, source, folder, checks, actor):
    q = LockedRig(root,actor)
    mesh = Surface(q)
    base = load_takes(source/actor)
    candidates = load_takes(folder/actor)
    details = json.loads((folder/actor/'manifest.json').read_text())['entries']
    report = json.loads((checks/(actor+'.json')).read_text())
    results = []
    for k in KEYS:
        old, new = base[k], candidates[k]
        test = report['takes'][k]
        index = details[k]
        assert revision(old)==index['parent']
        assert revision(new)==index['revision']==test['revision']
        assert len(old)==len(new)==len(test['frames'])==9
        assert index['clock']['ms']==[100]*9 and index['clock']['events']=={'3':'contact'}
        assert np.array_equal(old.pose[:,:12],new.pose[:,:12])
        assert np.array_equal(old.pose[[0,-1]],new.pose[[0,-1]])
        soles = np.array([r['sole'] for r in index['contacts']])
        assert soles.shape==(7,2)
        assert np.max(np.abs(soles[:,1]))<.005
        assert np.min(soles[0:2,0])>.12 and soles[1,0]>soles[0,0]
        assert np.max(np.abs(soles[2:4,0]))<.005
        plant = np.stack([new.pose[3:5,n,:3,3] for n in (14,18)], axis=1)
        assert np.array_equal(plant[:,0],new.pose[3:5,14,:3,3])
        span = float(np.linalg.norm(plant[1]-plant[0],axis=1).max()*1000)
        assert span<10 and (plant[:,0,1]-plant[:,1,1]>.8).all()
        length_error = []
        for n in (12,13,14,16,17,18):
            offset = new.pose[:,n+1,:3,3]-new.pose[:,n,:3,3]
            length_error.append(np.abs(np.linalg.norm(offset,axis=1)-q.L[n]))
        # Older authored keys can have their own proportional adjustments.
        lengths = np.stack(length_error)*1000
        if lengths[:,1:8].max()>1:
            raise ValueError((actor,k,'bone distance',lengths.tolist()))
        samples = []
        for i,row in enumerate(test['frames']):
            a,b = old.meta[i],new.meta[i]
            assert a['hands']==b['hands'] and a['prop']==b['prop']
            for point in ('tip','butt','grip','head'):
                assert a['points'][point]==b['points'][point]
            prev,_ = tested_pose(q,mesh,k,i,old[i])
            current, measures = tested_pose(q,mesh,k,i,new[i])
            assert current==row['crossing']
            if any(n>prev.get(z,0) for z,n in current.items()):
                raise ValueError((actor,k,i,prev,current))
            assert not row['untested'] and max(row['contact_mm'].values(),default=0)<10
            assert measures['floor']>=-.005 and measures['local']<1e-8 and measures['raster']<1e-5
            samples.append(dict(key=i,old=prev,retained=current,headLocal=measures['local'],
                               headRaster=measures['raster'],floor=measures['floor'],contact=row['contact_mm']))
        results.append(dict(actor=actor,action=k,ankleSpan34mm=span,soles=soles.tolist(),
                           boneDeviationMm=float(lengths[:,1:8].max()),samples=samples))
    q.audit()
    return results


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('root','source','folder','checks','out'):
        parser.add_argument(arg,type=Path)
    parser.add_argument('actors',nargs='+',choices=ACTORS)
    args = parser.parse_args()
    reports = []
    for name in args.actors:
        reports.extend(compare(args.root,args.source,args.folder,args.checks,name))
        print(name,len(reports)*9,'samples',flush=True)
    args.out.write_text(json.dumps(reports,indent=1)+'\n')
