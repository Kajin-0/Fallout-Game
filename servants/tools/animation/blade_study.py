"""Test stronger weight transfer on the two knife attacks, in isolation.

Input cues are the archived A01 v9 scores. The approved binding, original
plant schedule, implement length and hand contact constraints are fixed.
No registration parameter, camera, skeletal length or source mesh is fitted.
"""
import argparse
from copy import deepcopy
import json
from pathlib import Path
from time import monotonic

import numpy as np
from melee import generate
from tracks import SCHEMA,LockedRig,save_master,load_takes,create
from pick_audit import read_picks,spatial,views,JOINT,measure
from banks_io import HEADINGS


def offer(clip,gain):
    s=deepcopy(clip)
    def cue(i,body,tool,off):
        for name,offset in [('body',body),('implement',tool),('other',off)]:
            for j,x in enumerate(offset):
                s[name][i][j]=round(s[name][i][j]+gain*x,5)
    if len(clip['ms'])==10:
        # Turn into the load through the legs. Do not reach by stretching
        # the neck. The counterarm stays outside the support knee.
        cue(2,[-.006,.011,.017,1,1],[-.012,0,-.013],[.008,.009,-.01])
        cue(3,[-.019,.049,.047,2,3,1],[-.03,.008,-.012],[.023,.046,-.025])
        cue(4,[.003,.006,.062,3,-1,-2],[-.034,-.06,-.047],[.041,.058,-.007])
        cue(5,[-.004,.008,.039,1,0,-1],[-.026,-.016,-.025],[.018,.035,-.006])
        cue(6,[-.004,.004,.012],[-.012,0,-.002],[.012,.012,0])
    else:
        cue(3,[-.003,-.002,.012],[-.004,0,-.004],[0,0,0])
        cue(4,[-.013,-.01,.031,-1,-1],[-.012,-.024,-.021],[0,.018,-.015])
        cue(5,[-.032,-.023,.049,-1,-4,-2,0,-3],[-.042,-.046,-.018],[.018,.038,-.023])
        cue(6,[-.014,-.01,.035,-1,-1],[-.024,-.018,-.023],[.007,.014,-.012])
        cue(7,[-.003,0,.013],[-.008,-.008,-.008],[.005,.002,0])
    return s


def build(root,stage,name,amount):
    t0=monotonic()
    masters=root/'masters'
    base=masters/'edits-actions-v9'
    edits=masters/('edits-'+stage)
    source=json.loads((base/'melee.json').read_text())
    offers={k:offer(source['actions'][k],amount) for k in ('knife/Thrust','knife/Slash')}
    data=create(edits/'melee.json',dict(schema=SCHEMA,actions=offers,gain=amount))
    original=json.loads((base/'profiles'/(name+'.json')).read_text())
    profile=create(edits/'profiles'/(name+'.json'),original)
    if profile['actor']!=name or profile['schema']!=SCHEMA or data['gain']!=amount:raise ValueError('Input mismatch')
    q=LockedRig(masters,name)
    shots=load_takes(masters/'collection-4'/name)
    results={}
    for k,c in data['actions'].items():
        for field,values in profile['overrides'].get(k,{}).items():
            for i,v in values.items():c[field][int(i)]=v
        if c['ms']!=source['actions'][k]['ms'] or c['ankles']!=source['actions'][k]['ankles']:
            raise ValueError('Changed clock or foot target')
        motion=generate(q,shots,k,c,profile['controls'])
        motion.source='Body load study from original block '+('34' if k.endswith('Thrust') else '35')
        if np.max(abs(motion.pose[[0,-1]]-shots[k].pose[[0,-1]]))>1.e-6:
            raise ValueError('Guard endpoint changed')
        motion.meta[0]['phase']='guard'
        motion.meta[-1]['phase']='guard'
        results[k]=motion
    folder=masters/stage/name
    folder.mkdir(parents=True,exist_ok=True)
    save_master(q,folder,{},results,profile,results,{},t0)


def characterize(root,out):
    # A least-squares cross-view consistency diagnostic. These independent
    # points do not form a skeleton or a candidate performance. The pooled
    # residual bounds pooled error only, not a percentile over views.
    src=root/'review/Inspector/reference-index.json'
    ref=json.loads(src.read_text())
    p=read_picks(root/'masters/marks/vault-142.txt',ref)
    tri=spatial(p)
    cam=views()
    rows=[]
    sse=mass=0.
    for (k,i,tag),(x,resid) in tri.items():
        obs=[(d,r[tag]) for (key,j,d),r in p.items() if k==key and i==j and tag in r]
        denom=sum(r['confidence'] for _,r in obs)
        residuals=[(HEADINGS[d],float(np.linalg.norm(cam[d]@x-r['screen']))) for d,r in obs]
        rows.append(dict(action=k,frame=i,body_joint=tag,visible=len(obs),disagreement_m=resid,
                         projected_m=residuals,weak=sum(r['confidence']<1 for d,r in obs)))
        sse+=denom*resid**2
        mass+=denom
    result=dict(observed=sum(len(v) for v in p.values()),joints=len(rows),included=sum(v['visible'] for v in rows),
                pooled_minimum_pct=np.sqrt(sse/mass)*100/1.72,independent_estimates=rows,
                notes='Fixed origins. At least three visible directions per joint. Separate point on every key. '
                'Lower bound for pooled weighted RMS of those observations only. Not a pose or a percentile bound.')
    out.write_text(json.dumps(result,indent=1)+'\n')
    print(result['included'],'observations with cross-view residual',result['pooled_minimum_pct'],flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    p.add_argument('amount',type=float)
    p.add_argument('actors',nargs='+')
    p.add_argument('--consistency',type=Path)
    a=p.parse_args()
    if a.consistency:characterize(a.root,a.consistency)
    for character in a.actors:build(a.root,a.stage,character,a.amount)
