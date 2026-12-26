"""Evaluate weighted 2D pose error against independent historic annotations.

All reference registrations are frozen before motion edits. Distinct source
sheets have distinct coordinate systems. Do not realign a pose, rescale a
subject or optimize against an observed frame while scoring it.
"""
from collections import defaultdict
from pathlib import Path
import argparse
import json

import numpy as np
from camera5 import basis
from project_rig import Controls
from body_motion import read_tracks

HEADINGS = 'NE E SE SW W NW'.split()
MARKS = 'head SR SL ER EL WR WL PR PL HR HL KR KL heelR heelL toeR toeL muzzle butt'.split()
REFERENCE = {
    'Shot1':(85,'pistol/High'), 'Shot2':(86,'pistol/Low'),
    'Rifle_Shot1':(42,'huntingRifle/Raise'), 'Rifle_Burst':(40,'huntingRifle/Fire'),
    'Rifle_Idle':(41,'huntingRifle/Idle'), 'SMG_Burst':(45,'smg10/Fire'),
    'Chest_Burst':(33,'body/Chest'), 'Chunk_Death':(34,'body/Chunk'),
    'LavStill_On_Back':(38,'body/Supine'), 'LavStill_On_Chest_Bloodpool':(39,'body/Pool')
}
H = 172.0   # archived calibration in the R4 100 px/m marker space


def marked_cells(path):
    for row in Path(path).read_text().splitlines():
        if not row or row.startswith('#'):
            continue
        k,d,i,*raw=row.split()
        assert len(raw)==len(MARKS)
        # The supplied pistol observations used 192 px/m. Retain the
        # reconciliation to the frozen 178 px/m pistol sheet from dense.py.
        f=192/178 if k in ('Shot1','Shot2') else 1
        yield k,d,int(i),{m:None if xy=='-' else np.array(xy.split(','),'d')*f
                         for m,xy in zip(MARKS,raw)}


def visibility(k,d):
    """Use the historical visibility exclusions. Keep endpoints separate."""
    if k.startswith('LavStill'):
        return ('ER PR EL PL' if d in ('E','W') else 'PR PL').split()
    if k in ('Chunk_Death','Chest_Burst'):
        return ['EL','WL','PL']
    if d=='E':
        return ['SR','ER','WR','PR']
    if d=='W':
        return ['SL','EL','WL','PL']
    if k.startswith('Rifle'):
        return ['ER','WR','PR','PL']
    return ['ER','WR','PR','EL','WL','PL']


def joint_positions(q,meta):
    p={k:q.p[j] for k,j in zip('SR SL ER EL WR WL HR HL KR KL'.split(),
                               [5,9,6,10,7,11,12,16,13,17])}
    markers=meta.get('points',{})
    for key in ('muzzle','butt','head'):
        if key in markers:
            p[key]=np.asarray(markers[key])
    for foot,hand,side in [(14,7,'R'),(18,11,'L')]:
        p['heel'+side]=q.p[foot]+q.d[foot]@[0,-.047,-.073]
        p['toe'+side]=q.p[foot]+q.d[foot]@[0,.159,-.062]
        p['P'+side]=q.p[hand]-.073*q.d[hand][:,2]
    return p


def describe(rows):
    visible=[r for r in rows if r['visible_rms_pct'] is not None]
    v=np.array([r['visible_rms_pct'] for r in visible])
    out=dict(referenced_cells=len(rows),measured_cells=len(v),
             visible_picks=sum(r['observed'] for r in rows),
             missing=sum(r['missing'] for r in rows),
             excluded=sum(r['excluded'] for r in rows))
    if len(v):
        worst=max(visible,key=lambda r:r['visible_rms_pct'])
        out.update(median=float(np.median(v)),p95=float(np.percentile(v,95)),
                   maximum=float(v.max()),worst=[worst['sheet'],worst['view'],worst['index']],
                   target=bool(np.median(v)<=2 and np.percentile(v,95)<=5))
    return out


def summarize(rows):
    groups={}
    for field in ('sheet','view'):
        groups[field]={key:describe([r for r in rows if r[field]==key])
                       for key in sorted(set(r[field] for r in rows))}
    return dict(overall=describe(rows),**groups)


def score(tracks,masters,labels):
    origins=json.loads((masters/'calibration/origins.json').read_text())['dense.json']['origins']
    q=Controls(masters,'Vault')
    cells=[]
    for k,d,i,marked in marked_cells(labels):
        idx,action=REFERENCE[k]
        j=[2,5,6][i] if k=='Shot2' else i
        pose,meta=tracks[action][j]
        q.restore(action,j,pose,meta)
        p=joint_positions(q,meta)
        transform=basis(meta.get('elevation',22.5))[1][HEADINGS.index(d)]*100
        origin=np.asarray(origins[k+' '+d])
        visible=visibility(k,d)
        marks={}
        total=weight=0.
        missing=count=0
        for key,obs in marked.items():
            if obs is None:
                missing+=1
                continue
            if key not in p:
                continue
            predicted=transform@p[key]+origin
            pct=float(100*np.linalg.norm(predicted-obs)/H)
            # The palm is a surface proxy, not a bone pivot. Half weight.
            w=(.5 if key.startswith('P') else 1.) if key in visible else 0.
            total+=pct*pct*w
            weight+=w
            count+=int(bool(w))
            marks[key]=[w,*obs.tolist(),*predicted.tolist(),pct]
        cells.append(dict(sheet=k,ref=idx,view=d,index=i,clip=action,sample=j,
                          observed=count,missing=missing,excluded=len(marked)-count-missing,
                          visible_rms_pct=float(np.sqrt(total/weight)) if weight else None,
                          marks=marks))
    return dict(units='percent of 172 px reference standing height at 100 px/m',
                authority='R4 hand marks, R6 per-sheet per-direction origins frozen before A01. Historical remaster references only.',
                mask='Near side from dense.py. Shoulder, elbow, wrist 1, palm proxy 0.5. Unobserved and other anchors 0. Column format is weight, observed xy, projected xy, percent error.',
                summary=summarize(cells),cells=cells)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('masters',type=Path)
    parser.add_argument('out',type=Path)
    args=parser.parse_args()
    marks=Path(__file__).resolve().parents[1]/'male'/'landmarks4.txt'
    result=score(read_tracks(args.masters),args.masters,marks)
    print(result['summary']['overall'])
    for k,g in result['summary']['view'].items():
        print(k,g['measured_cells'],g.get('median'),g.get('p95'),g.get('worst'))
    args.out.write_text(json.dumps(result,indent=1)+'\n')
