"""Check the exact controls of a finished private bank against the
accepted body and weapon geometry. Selected triangle pairs are a veto
for gross penetration. Occluded or untested regions still need review."""
import argparse
import json
from pathlib import Path
import time
import numpy as np
from pauldron import ShellRig
from tracks import load_takes,encode,revision,file_hash
from props import equipment
from melee_props import equipment as blunt
from components import bind
from surface import Surface
from control_audit import analyse
from prop_registry import attachment


def audit(root,actors,folder,bakes,keys,out):
    for name in actors:
        begin=time.monotonic()
        q=ShellRig(root,name)
        tracks=load_takes(folder/name)
        mesh=Surface(q)
        observed={}
        for k in keys:
            path=bakes/name/(k.replace('/','-')+'.json')
            take=tracks[k]
            data=json.loads(path.read_text())
            if data['partial'] or revision(take)!=data['revision'] or data['actor']!=name or k!=data['key']:
                raise ValueError('Different or sampled pose inputs')
            stamp=data['verification']
            if stamp['weights']!=q.body_weights or stamp['source']!=q.source.manifest():
                raise ValueError('Unverified body or face')
            page=path.parent/data['atlas']['file']
            if file_hash(page)!=data['atlas']['sha256']:raise ValueError('Atlas changed')
            result=analyse(q,k,take,geometry=False)
            result.update(revision=data['revision'],plate=data['atlas']['sha256'])
            flagged=[]
            for i,(mat,row) in enumerate(take):
                q.restore(k,i,mat,row)
                q.accessory=blunt if k.startswith(('hammer/','stick/')) else attachment(k.split('/')[0])
                bind(q,row)
                w=None
                if q.prop is not None:
                    v,f,_=equipment(q)
                    w=v[f]
                    if k.startswith(('hammer/','stick/')):
                        result['frames'][i]['tool_floor']=float(v[:,2].min())
                log=mesh.snapshot(w)
                sample=q.metrics[-1]
                if sample['local']>1e-8 or sample['raster']>1e-5 or sample['floor']<-.005:
                    raise ValueError((name,k,i,'identity or ground'))
                if abs(sample['height']-data['samples'][i]['height'])>1e-8:
                    raise ValueError('Pose was baked from another surface')
                crossing={z:r['triangles'] for z,r in log['crossings'].items() if r['triangles']}
                missing=[z for z,r in log['crossings'].items() if not r['tested']]
                entry=result['frames'][i]
                entry.update(crossing=crossing,edge=log['edge_ratios'],untested=missing)
                bad={z:x for z,x in entry['contact_mm'].items() if x>10}
                if crossing or bad or missing:flagged.append([i,crossing,bad,missing])
            observed[k]=result
            err=max(max(e['contact_mm'].values(),default=0) for e in result['frames'])
            print(name,k,len(take),'max socket mm',round(err,4),'flags',len(flagged),flagged[:3],flush=True)
        record=dict(actor=name,geometry=q.audit(),takes=observed,elapsed=time.monotonic()-begin)
        out.mkdir(parents=True,exist_ok=True)
        dest=out/(name+'.json')
        if dest.exists():raise FileExistsError(dest)
        dest.write_text(encode(record)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for key in ('root','folder','bakes','out'):p.add_argument(key,type=Path)
    p.add_argument('actors',nargs='+')
    p.add_argument('--keys',nargs='+',required=True)
    audit(**vars(p.parse_args()))
