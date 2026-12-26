"""Frame-level motion audit for registered body tracks and hand sockets."""
import argparse
from pathlib import Path
import json
import time

import numpy as np
from scipy.spatial.transform import Rotation
from body_motion import read_tracks
from project_rig import LockedRig
import hands


def degrees(r):
    return np.rad2deg(Rotation.from_matrix(r).magnitude())


def angle(a,b):
    denom=np.maximum(1e-8,np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1))
    return np.rad2deg(np.arccos(np.clip(np.einsum('ij,ij->i',a,b)/denom,-1,1)))


def contacts(q,memo):
    vals={}
    if q.prop is not None:
        points=memo.get('points',{})
        for j,side,key in [(5,1,'grip'),(9,-1,'mount')]:
            if key not in points:
                continue
            expected=points[key]
            arm=q.frames[j]
            palm=q.p[j+2]+arm@hands.spec(q.name,side,q.shapes[j])[1]
            # The inspection cue on a freely moving right hand denotes
            # a .073 m working point, not a planted trigger constraint.
            if side==1 and q.shapes[j] in hands.inspection:
                palm=q.p[j+2]+arm[:,1]*.073*hands.size(q.name)
                key='working_point'
            if side==1 and memo.get('spin'):
                # During the flourish the declared constraint is the
                # finger loop. The rotating handle has left the palm.
                pivot=memo['spin']
                key='loop'
                palm=q.p[j+2]+arm@pivot['hand']
                expected=q.prop[1]+q.prop[2]@pivot['prop']
            vals[key]=float(np.linalg.norm(palm-expected)*1000)
            if key=='mount' and 'support' in points:
                vals['support']=float(np.linalg.norm(palm-points['support'])*1000)
    return vals


def analyse(q,key,take,geometry=True):
    frames=[]
    last=None
    for i,(m,row) in enumerate(take):
        q.restore(key,i,m,row)
        item={}
        if geometry:
            posed=q.deform()
            skin=q.source
            item.update(head_local=q.metrics[-1]['local'],head_raster=q.metrics[-1]['raster'],
                        low=float(posed[:,2].min()),height=float(np.ptp(posed[:,2])))
            pads=[]
            for j in (14,18):
                ids=q.w[:,j:j+2].sum(axis=1)>.69
                vertices=posed[skin.body[ids]]
                if len(vertices):
                    low=float(vertices[:,2].min())
                    pad=vertices[vertices[:,2]<low+.008].mean(0)
                    pads.append([*pad[:2].tolist(),low])
            item['pads']=pads
        joint=np.array([5,6,9,10,12,13,16,17])
        lengths=np.linalg.norm(q.p[joint+1]-q.p[joint],axis=1)
        errors=abs(lengths-q.L[joint])
        item['length_delta_mm']=float(errors.max()*1000)
        item['contact_mm']=contacts(q,row)
        j=np.array([5,9,12,16])
        item['bend_degrees']=angle(q.p[j+1]-q.p[j],q.p[j+2]-q.p[j+1]).tolist()
        if last is not None:
            delta=degrees(q.d@last[1].transpose(0,2,1))
            item['peak_turn']=[q.names[int(delta.argmax())],float(delta.max())]
            item['turn_degrees']=delta.tolist()
            item['displacement_mm']=(1000*np.linalg.norm(q.p-last[0],axis=1)).tolist()
        last=(q.p.copy(),q.d.copy())
        frames.append(item)
    damage=key in ('body/Chest','body/Chunk','body/Ripped','body/Explode')
    return dict(source=take.source,frames=frames,
                measurement='intact rig only, no FX or terminal ground claim' if damage else 'registered control mesh')


def audit(masters,previous,out,name):
    start=time.monotonic()
    out.mkdir(exist_ok=True,parents=True)
    q=LockedRig(masters,name)
    tracks=read_tracks(masters,name,previous)
    entries={}
    for k,t in tracks.items():
        entries[k]=analyse(q,k,t)
    seal=q.audit()
    samples=seal.pop('samples')
    face=out/(name+'-poses.json')
    face.write_text(json.dumps(samples,separators=(',',':'))+'\n')
    record=dict(actor=name,mesh=seal,elapsed=time.monotonic()-start,
                samples=len(samples),takes=entries)
    (out/(name+'.json')).write_text(json.dumps(record,separators=(',',':'))+'\n')
    print(name,len(entries),len(samples),'poses',round(record['elapsed'],2),'sec',
          'head',seal['max_local'],seal['max_raster'],flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('masters',type=Path)
    parser.add_argument('previous',type=Path)
    parser.add_argument('out',type=Path)
    parser.add_argument('actors',nargs='+')
    args=parser.parse_args()
    for name in args.actors:
        audit(args.masters,args.previous,args.out,name)
