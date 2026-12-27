"""Pose, registration and link audits for the independent armor corrections."""
import argparse
from pathlib import Path
import json

import numpy as np
from control_audit import analyse
from heavy_shell import NAMES
from tracks import LockedRig,load_takes,encode
from walk_proof import static_edges
from dopesheet import clock
from surface import Surface
from pivot_proof import summarize


def read(p):return json.loads(p.read_text())


def check_wipe(root,stage,actor):
    m=root/'masters'
    current=load_takes(m/stage/actor)['pistol/Sleeve']
    old=load_takes(m/'collection-5'/actor)['pistol/Idle']
    assert len(current)==len(old)==11
    audits=read(root/'metrics'/('check-'+stage)/(actor+'.json'))
    assert audits['total']==11 and not audits['bad']
    q=LockedRig(m,actor)
    frames=[]
    for i,((a,b),(c,d)) in enumerate(zip(old,current,strict=True)):
        assert np.array_equal(a[:8],c[:8]) and np.array_equal(a[12:],c[12:])
        for k in ('hands','prop','contact'):assert b.get(k)==d.get(k)
        for tag,v in b['points'].items():
            if tag not in ('handB','palm9','thumb9','elbow9'):
                assert v==d['points'][tag],tag
        assert d['ms']==105
        if i in (0,10):assert np.array_equal(a,c)
        frames.append(dict(i=i,hand_mm=float(np.linalg.norm(a[11,:3,3]-c[11,:3,3])*1000),
            elbow_mm=float(np.linalg.norm(a[10,:3,3]-c[10,:3,3])*1000),
            hand_angular_degrees=float(np.degrees(np.arccos(np.clip(
                (np.trace(c[11,:3,:3]@np.linalg.inv(a[11,:3,:3].astype('d')))-1)*.5,-1,1))))))
    probes=analyse(q,'pistol/Sleeve',current)['frames']
    peaks=dict(head_m=max(t['head_local'] for t in probes),
               hand_mm=max(t['hand_mm'] for t in frames),elbow_mm=max(t['elbow_mm'] for t in frames),
               grip_mm=max(t['contact_mm']['grip'] for t in probes),
               length_mm=max(t['length_delta_mm'] for t in probes))
    assert peaks['head_m']<=1.e-11 and peaks['grip_mm']<=10 and peaks['length_mm']<=.05
    q.audit()
    print(actor,peaks)
    return dict(peaks=peaks,frames=frames,unchanged=['all joints outside left chain',
            'weapon','trigger hand','head and torso','both endpoints','exposure count and duration'])


def shell(root,stage):
    m=root/'masters'
    q=LockedRig(m,'T51b')
    edge,hard,base=static_edges(q)
    seam=np.isin(edge,q.collar).any(1)
    metrics={}
    field=Surface(q)
    parent=load_takes(m/'heavy-v5/T51b')
    new=load_takes(m/stage/'T51b')
    for action,name in NAMES.items():
        k='free/'+action
        source=parent[k]
        revised=new['free/'+name]
        assert len(source)==len(revised)
        timing=clock('T51b',k,source)
        assert [r['ms'] for r in revised.meta]==list(timing.ms)
        result={}
        for tag,poses in [('replay',source),('proposal',revised)]:
            rows=[]
            for i,(mat,row) in enumerate(poses):
                q.restore(k,i,mat,row)
                pose=q.deform()
                body=pose[q.source.body]
                change=abs(np.linalg.norm(body[edge[:,0]]-body[edge[:,1]],axis=1)-base)
                hits={p:v['triangles'] for p,v in field.snapshot()['crossings'].items() if v['triangles']}
                if tag=='proposal':
                    assert np.array_equal(mat[12:16],source.pose[i,12:16])
                    if name=='PlateKick' and i==6:assert np.array_equal(mat[16:20],source.pose[i,16:20])
                    if name=='PlatePunch' and i==3:assert np.array_equal(mat[5:8],source.pose[i,5:8])
                rows.append(dict(i=i,cross=hits,rigid_mm=float(change[hard].max()*1000),
                       collar_mm=float(change[hard&seam].max()*1000),
                       unpinned_mm=float(change[hard&~seam].max()*1000),
                       partial_binding_p99=float(np.quantile(change[~hard]/base[~hard],.99)),
                       floor_mm=float(pose[:,2].min()*1000),head_local_m=q.metrics[-1]['local']))
            scores=summarize({k:[v[k] for v in rows] for k in rows[0] if k not in ('cross','i')})
            print(k,tag,len(rows),sum(bool(r['cross']) for r in rows),scores['floor_mm']['low'],
                  scores['rigid_mm']['peak'],flush=True)
            result[tag]=dict(frames=rows,summary=scores)
            if tag=='proposal':
                assert scores['rigid_mm']['peak']<=.05 and scores['floor_mm']['low']>=-5
                assert scores['head_local_m']['peak']<1.e-11 and not any(r['cross'] for r in rows)
        metrics[k]=result
    q.audit()
    return dict(actions=metrics,rigid_edges=int(hard.sum()),total_edges=len(base),rigid_seam_edges=int((hard&seam).sum()),
                note='Only same-joint edges over 2 mm with both weights over .99999 enter the rigid check. The comparison is to protected replay of the earlier controls. No post-bake strain inferred from pixels.')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('sleeve')
    p.add_argument('heavy')
    p.add_argument('out',type=Path)
    a=p.parse_args()
    report=dict(sleeve={name:check_wipe(a.root,a.sleeve,name) for name in ('Combat','Metal','Jacket')},
                heavy=shell(a.root,a.heavy))
    a.out.write_text(encode(report)+'\n')
