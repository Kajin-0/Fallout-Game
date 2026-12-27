"""Audit registered support arcs, including within-stance peak-to-peak slip.

Identity, phase and path are checked before any measurements. Original mapper
sole marks are never extended over missing or hidden frames. Distances are
native floor pixels. Standing height comes from the same actor, size and row.
"""
import argparse
import json
from collections import defaultdict
from pathlib import Path
import numpy as np
from banks_io import Runtime, HEADINGS


def height(runtime,d,h):
    im,_,_,_=runtime.cell('Vault','free/Idle',0,d)
    l,t,r,b=im.getchannel('A').point(lambda v:255 if v>=127 else 0).getbbox()
    return (b-t)*368/im.height*h/310


def groups(c,marks):
    run=c['run']
    n,s,name=(20,2,'run') if run else (16,3,'walk')
    spans=defaultdict(list)
    phase=None
    missing=0
    for row in c['rows']:
        if not row['moving']:continue
        k=int(row['key'].split(':')[1]) if run else row['key']-1
        assert 0<=k<n
        if phase is None:phase=k
        else:
            delta=(k-phase)%n
            assert delta<=3
            phase+=delta
        step,j=divmod(phase+s,n//2)
        arc=marks[name][2*c['d']+(step&1)]
        m=arc[j] if j<len(arc) else None
        if m is None:
            missing+=1
            continue
        spans[step].append([row['ax']+m[0],row['ay']+m[1],k,j,row['tick']])
    out={key:np.array(v) for key,v in spans.items() if len(set(row[2] for row in v))>=3}
    return out,missing,sum(len(v) for i,v in spans.items() if i not in out)


def audit(c,marks,h):
    spans,lost,edge=groups(c,marks)
    drift=[]
    extent=[]
    loc=None
    peak=-1
    for step,v in spans.items():
        xy=v[:,:2]
        d=np.linalg.norm(xy-xy.mean(axis=0),axis=1)
        drift.extend(d)
        width=np.linalg.norm(xy[:,None]-xy[None],axis=2).max()
        extent.append(width)
        if d.max()>peak:
            peak=d.max()
            loc=[step]+v[d.argmax(),2:].astype(int).tolist()
    def q(x):return [round(float(t),6) for t in np.quantile(x,[.5,.95,1])]
    return dict(n=len(drift),unmarked=lost,short=edge,arcs=len(spans),H=h,drift=q(drift),
                drift_pct=q(np.array(drift)*100/h),span=q(extent),span_pct=q(np.array(extent)*100/h),
                over_1_5=sum(float(x)>h*.015 for x in drift),worst_step_key_j_tick=loc)


def traces(base,fps):
    path=base/f'plant-{fps}.json'
    trace=json.loads(path.read_text())
    assert trace['mode']=='plant' and trace['fps']==fps and len(trace['cases'])==22
    return trace


def check(a,b):
    for k in ('d','run','tag','inputs','end'):assert a[k]==b[k],k
    assert len(a['rows'])==len(b['rows'])
    offsets=[]
    for x,y in zip(a['rows'],b['rows'],strict=True):
        for k in x:
            if k not in ('ax','ay'):assert x[k]==y[k],(k,x[k],y[k])
        if 'ax' in x:offsets.append([y['ax']-x['ax'],y['ay']-x['ay']])
    delta=np.asarray(offsets)
    def size(v):return float(np.linalg.norm(v,axis=1).max(initial=0))
    return dict(tag=a['tag'],row=a['d'],run=a['run'],n=len(offsets),
                changed=sum(bool(x or y) for x,y in offsets),max_delta=size(delta),max_change=size(np.diff(delta,axis=0)))


def compare(root,base,other,rate):
    marks=json.loads((root/'mapper/sole-marks.json').read_text())
    plates=Runtime(root)
    before=traces(base,rate);after=traces(other,rate)
    assert before['seed']==after['seed']
    receipt=dict(fps=rate,routes=[],straight={})
    for a,b in zip(before['cases'],after['cases'],strict=True):
        receipt['routes'].append(check(a,b))
        if a['tag']!='straight':continue
        h=height(plates,a['d'],a['rows'][1]['size'])
        key=('run ' if a['run'] else 'walk ')+HEADINGS[a['d']]
        receipt['straight'][key]={name:audit(t,marks,h) for name,t in zip(('before','after'),(a,b))}
    assert len(receipt['straight'])==12
    return receipt


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for f in ('root','before','after','output'):p.add_argument(f,type=Path)
    p.add_argument('--fps',type=int,nargs='+',default=[25,60,120])
    a=p.parse_args()
    results=[compare(a.root,a.before,a.after,fps) for fps in a.fps]
    a.output.write_text(json.dumps(results,indent=2)+'\n')
    for r in results:
        print(r['fps'],sum(c['n'] for c in r['routes']),'ticks')
        for k,v in r['straight'].items():
            if v['before']!=v['after']:
                print(k,*(s['drift_pct'] for s in v.values()),'span',*(s['span_pct'][1] for s in v.values()))
