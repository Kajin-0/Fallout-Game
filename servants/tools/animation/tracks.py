"""Versioned actions, editable score and independent per-outfit controls."""
import argparse
from dataclasses import asdict
import hashlib
import json
from pathlib import Path
import re
import time

import numpy as np
from body_motion import active,Take,read_tracks,PARENTS
from banks_io import landing
from control_audit import analyse
from dopesheet import clock,paths
from melee import compose,PROFILES
from project_rig import LockedRig
from rigid_source import fingerprint
from score_v4 import library

SCHEMA='gate-a01.1'


def encode(data):
    return json.dumps(data,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)


def digest(data):
    return hashlib.sha256(encode(data).encode()).hexdigest()


def file_hash(f):
    with Path(f).open('rb') as src:
        return hashlib.file_digest(src,'sha256').hexdigest()


def create(path,data):
    """Initialize only. Edits in an existing score or override always win."""
    if not path.exists():
        path.parent.mkdir(exist_ok=True,parents=True)
        with path.open('x') as out:
            json.dump(data,out,ensure_ascii=False,indent=1,allow_nan=False)
            out.write('\n')
    return json.loads(path.read_text())


def edit_files(input_dir,actor):
    raw=create(input_dir/'melee.json',dict(schema=SCHEMA,actions=library()))
    profile=create(input_dir/'profiles'/(actor+'.json'),
                   dict(schema=SCHEMA,actor=actor,controls=PROFILES[actor],overrides={}))
    if profile['actor']!=actor or any(d['schema']!=SCHEMA for d in [profile,raw]):
        raise ValueError('Unexpected edit set')
    actions=raw['actions']
    for key,edits in profile['overrides'].items():
        for field,change in edits.items():
            if field not in ['implement','ankles','other','body','ms']:
                raise ValueError(field)
            for i,row in change.items():
                actions[key][field][int(i)]=row
    return actions,profile


def revision(take):
    return digest([take.source,fingerprint(take.pose),take.meta])


def playback(name,tracks):
    """Display overrides reference the actor's own unchanged approved key."""
    out=dict(tracks)
    key='huntingRifle/Equip'
    k,i=landing(name,key,5)
    if k!=key:
        take=tracks[key]
        m,meta=take.pose.copy(),list(take.meta)
        m[5],meta[5]=tracks[k][i]
        out[key]=Take(m,meta,take.source+' + A01 seated support')
    return out


def write_takes(folder,takes):
    folder.mkdir(parents=True,exist_ok=True)
    meta={}
    pose={}
    for key,take in sorted(takes.items()):
        if not active(key) or not re.fullmatch(r'[A-Za-z0-9_]+/[A-Za-z0-9_]+',key):
            raise ValueError(key)
        meta[key]=dict(meta=take.meta,source=take.source,revision=revision(take))
        pose[key]=take.pose
    target=folder/'poses.npz'
    temp=folder/'poses.new.npz'
    np.savez(temp,**pose)
    temp.replace(target)
    (folder/'takes.json').write_text(encode(meta)+'\n')


def load_takes(folder):
    folder=Path(folder)
    meta=json.loads((folder/'takes.json').read_text())
    out={}
    with np.load(folder/'poses.npz',allow_pickle=False) as pose:
        for key,t in meta.items():
            if not active(key):continue
            take=Take(pose[key],t['meta'],t['source'])
            if revision(take)!=t['revision']:
                raise ValueError('Changed controller buffers '+key)
            out[key]=take
    return out


def clip_name(key):
    return re.sub(r'/Stop\d+$','/Stop',key)


def pack_master(masters,edits,out,name,previous=None):
    t0=time.monotonic()
    previous=previous or masters/'previous'
    q=LockedRig(masters,name)
    folder=out/name
    folder.mkdir(parents=True,exist_ok=True)
    old=read_tracks(masters,name,previous)
    tracks=playback(name,old)
    score,profile={},{}
    new={}
    if name in PROFILES:
        score,profile=edit_files(edits,name)
        new=compose(q,tracks,score=score,profile=profile['controls'])
        assert not set(tracks).intersection(new)
        tracks.update(new)
    touched={}
    cue_file=edits/'arm'/f'{name}.json'
    if cue_file.is_file():
        from spear_sleeve import replay
        cues=json.loads(cue_file.read_text())
        if cues['actor']!=name or cues['schema']!=SCHEMA:
            raise ValueError('Unexpected actor or score')
        for k,row in cues['clips'].items():
            if revision(tracks[k])!=row['base']:
                raise ValueError('Re-audit upper limb cues against the current motion')
            tracks[k]=replay(q,tracks[k],k,row['controls'])
            touched[k]=row['mode']
            if touched[k] not in ('registered page','review revision'):
                raise ValueError('Unrecognised cue disposition')
    for key,t in old.items():
        if t.source=='R10':
            assert revision(t)==revision(tracks[key]),'R10 changed'
    save_master(q,folder,old,tracks,profile,new,touched,t0)


def save_master(q,folder,old,tracks,profile,new,touched,t0,routes=None):
    name=q.name
    routes=routes or {}
    rest=dict(schema=SCHEMA,units='metres',names=q.names,parents=PARENTS,pose=q.zero.tolist(),
              bind=q.neutral.tolist(),home=q.home.tolist(),axis='X right, Y forward, Z up',
              limb_lengths_m={q.names[k]:q.L[k] for k in (5,6,9,10,12,13,16,17)},
              hand_scale=float(__import__('hands').size(name)),face='rigid attachment only',
              heads_in_skin=0)
    (folder/'rest.json').write_text(encode(rest)+'\n')
    write_takes(folder,tracks)
    bank=load_takes(folder)
    index={}
    motion={}
    checks={}
    for key,t in bank.items():
        plan=clock(name,key,t)
        if key in routes:mode='sequence study'
        elif key in new:mode='new review'
        elif revision(t)!=revision(old[key]):mode='reused seated plate'
        else:mode='inherited'
        mode=touched.get(key,mode)
        if name=='T51b' and key=='free/Walk' and len(t)!=8:
            mode='withheld registration'
        detail='control mesh'
        if key in ('body/Ripped','body/Explode','body/Chest','body/Chunk'):
            detail='skeleton only, see runtime effects'
        index[key]=dict(name=clip_name(key),source=t.source,samples=len(t),clock=asdict(plan),
                        revision=revision(t),notes=detail,mode=mode,
                        baseline=revision(old[key]) if key in old else None)
        if key in routes:
            if [row['route'] for row in t.meta]!=routes[key]['steps']:
                raise ValueError('Invalid plate route')
            index[key]['route']=routes[key]['steps']
            index[key]['clock']['source']=routes[key]['source']
        motion[key]=paths(q,t)
        if key in touched or key in new or key in routes or mode=='reused seated plate':
            checks[key]=analyse(q,key,t)
    if not checks:
        for k in ['free/Idle','free/Run','pistol/Idle']:
            checks[k]=analyse(q,k,tracks[k])
    seal=q.audit()
    poses=seal.pop('samples')
    record=dict(schema=SCHEMA,actor=name,face_gate=seal,profile=profile,rest=digest(rest),
                entries=index,actions=len({v['name'] for v in index.values()}),
                keys=sum(len(t) for t in tracks.values()),extended=len(new),
                new_keys=sum(len(t) for t in new.values()),verified=len(poses))
    if routes:
        record['sequences']=len(routes)
        record['actions']=len({index[k]['name'] for k in index if k not in routes})
    (folder/'manifest.json').write_text(json.dumps(record,indent=1,ensure_ascii=False)+'\n')
    (folder/'paths.json').write_text(encode(motion)+'\n')
    (folder/'probes.json').write_text(encode(checks)+'\n')
    (folder/'faces.json').write_text(encode(poses)+'\n')
    (folder/'SHA256SUMS').write_text(''.join(f'{file_hash(f)}  {f.name}\n'
                for f in sorted(folder.iterdir()) if f.name in {'rest.json','manifest.json','paths.json',
                'probes.json','faces.json','poses.npz','takes.json'}))
    print(name,record['actions'],'actions',record['keys'],'keys',len(new),'new',len(poses),
          'verified',seal['max_local'],'time',round(time.monotonic()-t0,3),flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('masters',type=Path)
    p.add_argument('edits',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('names',nargs='+')
    a=p.parse_args()
    for actor in a.names:
        pack_master(a.masters,a.edits,a.output,actor)
