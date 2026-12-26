"""Compare independent walk studies at a fixed game origin and known pitch.

Masks use the per-character registration of the private source panes.
Plantar evidence tracks common physical vertices, including the wrap between
frame 7 and frame 0. No per-key image or skeleton offset is estimated.
"""
import argparse
import json
from pathlib import Path
import numpy as np
from PIL import Image
from banks_io import HEADINGS
from control_audit import analyse
from independent_walk import STAGES
from pivot_proof import summarize
from registered_views import alpha_mask,iou
from review_io import Reader
from surface import Surface
from tracks import LockedRig,load_takes,encode,revision


def read(p):return json.loads(p.read_text())


def static_edges(q):
    # A rigid proxy requires BOTH vertices to share an unambiguous matrix.
    # Report coverage as well as the deviation from the registered length.
    remap=np.full(len(q.source.v),-1,'i')
    remap[q.source.body]=np.arange(len(q.v))
    tri=remap[q.faces]
    tri=tri[tri.min(1)>=0]
    edge=np.stack([tri,np.roll(tri,1,axis=1)],-1).reshape(-1,2)
    edge=edge[edge[:,0]<edge[:,1]]
    weight=q.w.max(axis=1)
    joint=q.w.argmax(axis=1)
    a,b=edge.T
    rigid=(weight[a]>.99999)&(weight[b]>.99999)&(joint[a]==joint[b])
    base=np.linalg.norm(q.v[a]-q.v[b],axis=1)
    ok=base>.002
    return edge[ok],rigid[ok],base[ok]


def physical(root,name,stage):
    base=stage=='game'
    part=root/'masters'/(STAGES[name] if base else stage)/name
    book=read(part/'manifest.json')
    k='free/Walk' if base else 'free/Pace'
    entry=book['entries'][k]
    t=load_takes(part)[k]
    assert len(t)==8 and entry['revision']==revision(t)
    q=LockedRig(root/'masters',name)
    floor=analyse(q,k,t)['frames']
    fields=Surface(q)
    span=166 if name=='Peasant' else 168
    pitch=span*310/(148*(.91 if name=='Peasant' else 1.)*q.ppm*8)
    if not base:pitch=t.meta[1]['advance_m']
    check={}
    pads=[]
    edge,hard,neutral=static_edges(q)
    for i,(m,r) in enumerate(t):
        q.restore(k,i,m,r)
        mesh=q.deform()[q.source.body]
        contact=fields.snapshot()
        hits={tag:w['triangles'] for tag,w in contact['crossings'].items() if w['triangles']}
        delta=np.linalg.norm(mesh[edge[:,0]]-mesh[edge[:,1]],axis=1)
        errors=abs(delta-neutral)
        check[i]=dict(crossings=hits,rigid_peak_mm=float(1000*max(errors[hard],default=0.)),
            flex_p99_ratio=float(np.quantile(abs(delta[~hard]/neutral[~hard]-1),.99)),
            knee_deg=floor[i]['bend_degrees'][2:],length_mm=floor[i]['length_delta_mm'],
            min_z_mm=floor[i]['low']*1000)
        pads.append([mesh[q.w[:,j:j+2].sum(axis=1)>.69] for j in (14,18)])
    standing=load_takes(root/'masters'/STAGES[name]/name)['free/Idle']
    q.restore('free/Idle',0,*standing[0])
    height=float(np.ptp(q.deform()[:,2]))
    seals=q.audit()
    records=[]
    for slot,seq in enumerate(((2,3,4,5),(6,7,0,1))):
        for start,end in zip(seq,seq[1:]):
            a,b=(pads[i][slot] for i in [start,end])
            common=(a[:,2]<.008)&(b[:,2]<.008)
            obs=dict(foot='RL'[slot],start=start,end=end,common=int(common.sum()),
                     min_mm=[float(1000*item[:,2].min()) for item in (a,b)])
            if common.any():
                err=np.linalg.norm(b[common,:2]-a[common,:2]+[0.,pitch],axis=1)
                obs.update(median_mm=float(np.median(err)*1000),peak_pct_H=float(100*max(err)/height))
            # The low point can move between heel and toe. Keep this
            # conservative envelope separate from tracked vertex residuals.
            pa,pb=(np.array(floor[i]['pads'][slot]) for i in [start,end])
            obs['pad_pct_H']=float(100*np.linalg.norm(pb[:2]-pa[:2]+[0.,pitch])/height)
            records.append(obs)
    metrics=summarize(dict(sole_peak_pct_H=[r['peak_pct_H'] for r in records if 'peak_pct_H' in r],
            pad_pct_H=[r['pad_pct_H'] for r in records],ground_mm=[r['min_z_mm'] for r in check.values()],
            limb_length_mm=[r['length_mm'] for r in check.values()],
            flex_p99_ratio=[r['flex_p99_ratio'] for r in check.values()],
            rigid_mm=[r['rigid_peak_mm'] for r in check.values()]))
    duration=sum(entry['clock']['ms'])
    result=dict(height_m=height,pitch_m=pitch,cycle_ms=duration,
              cycle_m=8*pitch,check=check,contacts=records,summary=metrics,
              fixed_edges=int(hard.sum()),all_body_edges=len(hard),
              crossing_frames=[i for i,r in check.items() if r['crossings']],
              source=entry['source'],face_local=seals['max_local'],face_raster=seals['max_raster'])
    if not base:
        assert metrics['sole_peak_pct_H']['n']==6
        assert metrics['sole_peak_pct_H']['peak']<=1.5 and metrics['ground_mm']['low']>=-5
        assert not result['crossing_frames']
    return result


def masks(db,root,stage,name):
    layers={}
    for k in ('low','high','pre'):
        cells=db.rows(name,'free/Walk',k)
        if cells is None:continue
        layers[k]=[[alpha_mask(db.frame(c),nearest=k=='low') for c in row] for row in cells]
    result={}
    if stage=='game':
        sample=layers.pop('pre')
    else:
        dest=root/'bakes'/stage/name
        data=read(dest/'free-Pace.json')
        with Image.open(dest/data['atlas']['file']) as im:
            def crop(c):
                x,y,w,h=c['rect']
                return alpha_mask((im.crop((x,y,x+w,y+h)),*c['origin'],c['ppm']))
            sample=[[crop(c) for c in row] for row in data['frames']]
    for k,ref in layers.items():
        values=np.array([[iou(a,b) for a,b in zip(r,s,strict=True)] for r,s in zip(ref,sample,strict=True)])
        worst=np.unravel_index(np.argmin(values),values.shape)
        result[k]=dict(frames=values.tolist(),median=float(np.median(values)),p05=float(np.percentile(values,5)),
                       above_85=int(np.count_nonzero(values>=.85)),n=int(values.size),
                       worst=[int(worst[0]),HEADINGS[worst[1]]],by_view=dict(zip(HEADINGS,values.min(axis=0).tolist())))
    return result


def run(root,out,stages):
    data={}
    db=Reader(root/'review/Inspector')
    for name in ['Peasant','T51b','Enclave']:
        data[name]={}
        for stage in ['game',*stages]:
            if stage!='game' and not (root/'masters'/stage/name).exists():continue
            v={} if name=='Enclave' else physical(root,name,stage)
            v['masks']=masks(db,root,stage,name)
            data[name][stage]=v
            print(name,stage,{k:round(u['median'],4) for k,u in v['masks'].items()},
                  'hits',v.get('crossing_frames'),{k:round(u['peak'],5) for k,u in v.get('summary',{}).items()},flush=True)
    out.write_text(encode(dict(actors=data,axis='Game profile. Horizontal movement, size 148. 84 per tile or 166 per Yard crossing. Sole measured in body metres, no diagonal or field claim.',
                         direction='inferred NE E SE SW W NW',note='Original masks include cast shadows. p05 is lower tail of IoU. Enclave is an atlas comparison only.'))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('stages',nargs='+')
    run(**vars(p.parse_args()))
