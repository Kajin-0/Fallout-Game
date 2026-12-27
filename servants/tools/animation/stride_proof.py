"""Audit the boot anchors and round trip to registered locomotion keys."""
import argparse
import json
from pathlib import Path
import numpy as np

from pivot_proof import summarize
from tracks import load_takes,encode


def read(p):return json.loads(p.read_text())


def inspect(root,stage,actor):
    folder=root/'masters'/stage/actor
    db=load_takes(folder)
    parent=load_takes(root/'masters/collection-4'/actor)
    probes=read(folder/'probes.json')
    surfaces=read(root/'metrics'/('check-'+stage)/(actor+'.json'))
    curves=read(folder/'paths.json')
    records={}
    for key,t in db.items():
        measured=dict(seam_m=[],rotation_error=[],anchor_mm=[],plant_z_mm=[],swing_z_mm=[],
                      local_mm=[],stretch_mm=[],ground_mm=[],step_deg=[])
        locks={}
        phases=[]
        for i,((m,r),p) in enumerate(zip(t,probes[key]['frames'],strict=True)):
            if 'source_pose' in r:
                label,index=r['source_pose']
                original=parent[label].pose[index]
                delta=m[:,:3,3]-original[:,:3,3]-[0.,r['travel_m'],0.]
                measured['seam_m'].append(float(np.linalg.norm(delta,axis=1).max()))
                measured['rotation_error'].append(float(abs(m[:,:3,:3]-original[:,:3,:3]).max()))
                assert r['hands']==parent[label].meta[index]['hands']
            measured['ground_mm'].append(1000*p['low'])
            measured['local_mm'].append(1000*p['head_local'])
            measured['stretch_mm'].append(p['length_delta_mm'])
            if 'peak_turn' in p:measured['step_deg'].append(p['peak_turn'][1])
            if not r['plant']:raise ValueError('Unsupported exposure')
            for leg,v in zip('RL',p['pads'],strict=True):
                if leg in r['plant']:
                    a=locks.setdefault(leg,v[:2])
                    measured['anchor_mm'].append(1000*float(np.linalg.norm(np.subtract(v[:2],a))))
                    measured['plant_z_mm'].append(v[2]*1000)
                else:
                    locks.pop(leg,None)
                    measured['swing_z_mm'].append(v[2]*1000)
            phases.append(dict(contact=r['plant'],time_ms=r['ms'],advance=r['travel_m']))
        if len(measured['seam_m'])!=2:raise ValueError(key+' incomplete anchors')
        ms=np.array([r['ms'] for r in t.meta[:-1]])
        travel=np.array([r['travel_m'] for r in t.meta])
        speed=1000*np.diff(travel)/ms
        delta=np.diff(speed)
        # This is the commanded world path, independent of the controller's
        # animated local pelvis and the body centre proxy.
        if key.endswith('Start'):delta=-delta
        path=curves[key]
        mass=np.array(path['com_proxy'])
        ahead=mass[:,1]-np.array(path['pelvis'])[:,1]
        hits=sum(v['triangles'] for s in surfaces['clips'][key] for v in s['crossings'].values())
        records[key]=dict(measured=measured,phases=phases,travel_m=travel[-1],speed_m_s=speed.tolist(),
                          max_unintended_speed_change_m_s=max(0.,float(delta.max())),
                          com_ahead_of_pelvis_m=ahead.tolist(),surface_crossings=hits)
    return records


def run(root,stage,out,actors):
    values={a:inspect(root,stage,a) for a in actors}
    all_data={}
    for takes in values.values():
        for r in takes.values():
            for k,v in r['measured'].items():all_data.setdefault(k,[]).extend(v)
    scores=summarize(all_data)
    out.write_text(encode(dict(metrics=scores,actors=values,units='m unless marked',
        note='Contact from the lowest sole patch. Seam translation compares against the accepted skeleton plus one known root translation. Poses include that translation.'))+'\n')
    for k,v in scores.items():print(k,v['n'],v['low'],v['peak'])
    assert not any(v['surface_crossings'] for takes in values.values() for v in takes.values())
    assert scores['stretch_mm']['peak']<=.05 and scores['rotation_error']['peak']<=1.e-6
    assert scores['seam_m']['peak']<=.0005 and scores['local_mm']['peak']<=1.e-8
    assert scores['anchor_mm']['peak']<=25.8 and scores['ground_mm']['low']>=-5
    assert scores['plant_z_mm']['peak']<=5 and scores['swing_z_mm']['low']>0


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    p.add_argument('out',type=Path)
    p.add_argument('actors',nargs='+')
    run(**vars(p.parse_args()))
