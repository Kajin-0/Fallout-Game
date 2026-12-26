"""Measure both planted feet and the entry, hold and exit joints."""
import json
from argparse import ArgumentParser
from pathlib import Path
import numpy as np
from tracks import encode,load_takes
from pivot_proof import summarize


def inspect(root,stage,name):
    folder=root/'masters'/stage/name
    tracks=load_takes(folder)
    neutral=load_takes(root/'masters/collection-4'/name)['free/Idle'].pose[0]
    raise_,hold,rest=(tracks['free/'+k] for k in ('Prepare','Guard','LowerGuard'))
    probes=json.loads((folder/'probes.json').read_text())
    result=dict(anchor_mm=[],plant_z_mm=[],ground_mm=[],length_mm=[],local_mm=[],
                seam_position_mm=[],seam_rotation=[],max_turn_degrees=[])
    for a,b in [(raise_.pose[0],neutral),(raise_.pose[-1],hold.pose[0]),
                (hold.pose[-1],hold.pose[0]),(hold.pose[-1],rest.pose[0]),(rest.pose[-1],neutral)]:
        result['seam_position_mm'].append(np.linalg.norm(a[:,:3,3]-b[:,:3,3],axis=1).max()*1000)
        result['seam_rotation'].append(abs(a[:,:3,:3]-b[:,:3,:3]).max())
    anchor=np.array(probes['free/Prepare']['frames'][0]['pads'])
    for k,t in tracks.items():
        for row,r in zip(t.meta,probes[k]['frames'],strict=True):
            assert row['plant']==['R','L']
            pad=np.array(r['pads'])
            result['anchor_mm'].extend(np.linalg.norm(pad[:,:2]-anchor[:,:2],axis=1)*1000)
            result['plant_z_mm'].extend(pad[:,2]*1000)
            result['ground_mm'].append(1000*r['low'])
            result['length_mm'].append(r['length_delta_mm'])
            result['local_mm'].append(1000*r['head_local'])
            if 'peak_turn' in r:result['max_turn_degrees'].append(r['peak_turn'][1])
    field=json.loads((root/'metrics'/('check-'+stage)/(name+'.json')).read_text())
    assert field['total']==sum(len(t) for t in tracks.values()) and not field['bad']
    return {k:list(map(float,v)) for k,v in result.items()}


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    p.add_argument('out',type=Path)
    p.add_argument('actors',nargs='+')
    args=p.parse_args()
    records={n:inspect(args.root,args.stage,n) for n in args.actors}
    totals=summarize({k:[v for r in records.values() for v in r[k]] for k in next(iter(records.values()))})
    args.out.write_text(encode(dict(actors=records,metrics=totals))+'\n')
    for k,v in totals.items():print(k,v['n'],v['low'],v['peak'])
    for k,limit in dict(seam_position_mm=.5,seam_rotation=1.e-6,anchor_mm=25.8,plant_z_mm=5,
                        length_mm=.05,local_mm=1.e-8).items():
        assert totals[k]['peak']<=limit,k
    assert totals['ground_mm']['low']>=-5
