"""Measure physical contact and the visible seam at each discrete heading.

Uses the evaluator's low sole patch, taken from the same selected foot
throughout a planted interval. No registration, image or clip is adjusted.
"""
from argparse import ArgumentParser
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from banks_io import HEADINGS


def load(p):
    return json.loads(p.read_text())


def summarize(rows):
    out={}
    for label,values in rows.items():
        if not values:continue
        q=np.percentile(values,[0,50,95,100])
        out[label]=dict(n=len(values),low=float(q[0]),median=float(q[1]),p95=float(q[2]),peak=float(q[-1]))
    return out


def crop(sheet,cell):
    x,y,w,h=cell['rect']
    im=sheet.crop((x,y,x+w,y+h))
    raw=np.array(im.getchannel('A'))>=105
    v,u=np.nonzero(raw)
    sx,sy=cell['origin']
    return set(zip((u-sx).tolist(),(v-sy).tolist()))


def seam(base,clip):
    path=base/clip['atlas']['file']
    with path.open('rb') as f:
        assert hashlib.file_digest(f,'sha256').hexdigest()==clip['atlas']['sha256']
    results=[]
    heading=-1 if clip['key'].endswith('Left') else 1
    with Image.open(path) as data:
        for d,last in enumerate(clip['frames'][-1]):
            dest=(d+heading)%6
            first=clip['frames'][0][dest]
            assert first['view']==HEADINGS[dest] and last['view']==HEADINGS[d]
            marks=first['joints']
            assert set(last['joints'])==set(marks) and 'belt' in marks
            errors={k:float(np.linalg.norm(np.subtract(p,last['joints'][k]))) for k,p in marks.items()}
            a,b=crop(data,first),crop(data,last)
            x,y=crop(data,first['shadow']),crop(data,last['shadow'])
            results.append(dict(source=HEADINGS[d],target=HEADINGS[dest],points_px=errors,
                        body_iou=len(a&b)/len(a|b),shadow_iou=len(x&y)/len(x|y)))
    return results


def measure(root,stage,actor,images,families):
    folder=root/'masters'/stage/actor
    checks=load(folder/'probes.json')
    mesh=load(root/'metrics'/('check-'+stage)/(actor+'.json'))
    output={}
    for key,track in load(folder/'takes.json').items():
        if 'Turn' not in key:continue
        if families and key.split('/')[0] not in families:continue
        samples=checks[key]['frames']
        data=dict(drift_mm=[],floor_mm=[],plant_height_mm=[],swing_clearance_mm=[],seam_z_mm=[],
                  grip_mm=[],local_head_mm=[],delta_deg=[],link_delta_mm=[])
        inactive=set()
        anchors={}
        spans=[]
        for i,(r,p) in enumerate(zip(track['meta'],samples,strict=True)):
            if not r['plant']:raise ValueError('Missing stance')
            data['local_head_mm'].append(1000*p['head_local'])
            data['floor_mm'].append(1000*p['low'])
            data['link_delta_mm'].append(p['length_delta_mm'])
            if 'peak_turn' in p:data['delta_deg'].append(p['peak_turn'][1])
            if 'seam_z_m' in r:data['seam_z_mm'].append(1000*r['seam_z_m'])
            data['grip_mm'].extend(p['contact_mm'].values())
            for leg,pad in zip('RL',p['pads'],strict=True):
                if leg in r['plant']:
                    if leg not in anchors:
                        spans.append(dict(leg=leg,start=i,xy=pad[:2],measurements=[]))
                        anchors[leg]=spans[-1]
                    z=anchors[leg]
                    drift=1000*float(np.linalg.norm(np.subtract(pad[:2],z['xy'])))
                    z['measurements'].append([i,drift])
                    data['drift_mm'].append(drift)
                    data['plant_height_mm'].append(pad[2]*1000)
                else:
                    inactive.add(leg)
                    data['swing_clearance_mm'].append(1000*pad[2])
                    anchors.pop(leg,None)
        assert inactive=={'R','L'} and len(spans)==4
        hits=sum(v['triangles'] for r in mesh['clips'][key] for v in r['crossings'].values())
        data['prop_height_mm']=[1000*v['prop_low'] for v in mesh['clips'][key] if 'prop_low' in v]
        result=dict(surface_hits=hits,spans=spans,measurements=data)
        if images:
            base=root/'bakes'/stage/actor
            record=load(base/(key.replace('/','-')+'.json'))
            assert record['revision']==track['revision']
            rows=seam(base,record)
            result['direction_seams']=rows
            for metric in ['body_iou','shadow_iou']:data[metric]=[v[metric] for v in rows]
            data['screen_error_px']=[error for v in rows for error in v['points_px'].values()]
        output[key]=result
    return output


def run(root,stage,names,images,out,families=None):
    details={a:measure(root,stage,a,images,families) for a in names}
    if families and not all(len(v)==2*len(families) for v in details.values()):raise ValueError('Incomplete headings')
    pooled={}
    for takes in details.values():
        for r in takes.values():
            for key,v in r['measurements'].items():pooled.setdefault(key,[]).extend(v)
    metrics=summarize(pooled)
    report=dict(stage=stage,profiles=details,summary=metrics,
        method='Each step resets the sole anchor only on landing. Rotated endpoint is compared to the adjacent start in image space. No inherited game heading or controller changes.')
    out.write_text(json.dumps(report,indent=1)+'\n')
    for k,v in metrics.items():print(k,v['n'],*(round(v[q],7) for q in ['low','median','p95','peak']))
    assert metrics['floor_mm']['low']>=-5 and metrics['plant_height_mm']['peak']<=5
    assert metrics['drift_mm']['peak']<=1.72*15 and metrics['swing_clearance_mm']['low']>0
    assert metrics['seam_z_mm']['peak']<=.5 and metrics['local_head_mm']['peak']<=1.e-8
    assert metrics.get('grip_mm',{'peak':0})['peak']<=10
    assert metrics.get('prop_height_mm',{'low':0})['low']>=-5
    assert not any(v['surface_hits'] for d in details.values() for v in d.values())
    if images:
        assert metrics['screen_error_px']['peak']<.1
        assert metrics['body_iou']['low']>=.99 and metrics['shadow_iou']['low']>=.99


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    p.add_argument('out',type=Path)
    p.add_argument('names',nargs='+')
    p.add_argument('--images',action='store_true')
    p.add_argument('--families',nargs='+')
    run(**vars(p.parse_args()))
