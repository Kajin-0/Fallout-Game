"""Stage only immutable surfaces, body weights and rigid accessory libraries."""
import argparse
from pathlib import Path
import json
import numpy as np
from tracks import load_takes,LockedRig,file_hash,encode
from rigid_source import fingerprint
from rig import rot
import hands
import props
from melee_props import implement


def piece(s,faces):
    ids,indices=np.unique(s.faces[faces].ravel(),return_inverse=True)
    return ids,s.v[ids],indices.reshape(-1,3).astype('i'),s.uv[faces]


def join(parts,data,prefix):
    points=[]
    polygons=[]
    colors=[]
    ids=[]
    counts={}
    cursor=0
    for i,(name,(v,f,c)) in enumerate(parts.items(),1):
        points.append(v)
        polygons.append(f+cursor)
        colors.append(c[:,:3])
        ids.append(np.full(len(f),i,dtype='i'))
        counts[name]=[i,len(v),len(f)]
        cursor+=len(v)
    data.update({prefix+'_v':np.vstack(points).astype('f'),prefix+'_f':np.vstack(polygons).astype('i'),
                 prefix+'_rgb':np.vstack(colors).astype('uint8'),prefix+'_id':np.concatenate(ids)})
    return counts


def make(masters,folder,dest,name):
    db=load_takes(folder/name)
    q=LockedRig(masters,name)
    s=q.source
    # A triangle touching the rigid part travels with the attachment.
    # Its lower boundary is the neck ring already pinned by the CPU solve.
    attachment=s.keep[q.faces].any(1)
    top,vt,ft,ut=piece(s,attachment)
    bottom,vb,fb,ub=piece(s,~attachment)
    assert not s.keep[bottom].any()
    assert np.array_equal(top[s.keep[top]],s.head)
    assert len(fb)+len(ft)==len(s.faces)
    assert np.array_equal(bottom[fb],s.faces[~attachment])
    assert np.array_equal(top[ft],s.faces[attachment])
    assert fingerprint(vt[s.keep[top]])==fingerprint(s.v[s.head])
    common,t,b=np.intersect1d(top,bottom,return_indices=True)
    # The viewport uses an ordinary Blender armature for the body only.
    # Capture the body side of the existing neck constraint as influences.
    w=q.w
    pin=np.zeros(len(w),'f')
    pin[q.collar]=q.mix[:,0]
    local=np.full(len(s.v),-1,'i')
    local[s.body]=np.arange(len(s.body))
    assert np.allclose(pin[local[common]],1)
    bw=w[local[bottom]]
    data=dict(top=vt,top_f=ft,top_uv=ut,head=s.keep[top],body=vb,body_f=fb,body_uv=ub,
              seam_top=t,seam_body=b,w=bw,bind=q.neutral,ids=bottom,pin=pin[local[bottom]])
    # Preserve the accepted Vault sleeve solve in a conventional body-only
    # corrective. Invert its per-point linear skin map at each original cue.
    if name=='Vault' and 'pistol/Idle' in db:
        for i,(pose,row) in enumerate(db['pistol/Idle']):
            if not 0<i<10:continue
            q.restore('pistol/Idle',i,pose,row)
            m=(q.w@(q.matrices()@q.bind)[:,:3].reshape(20,-1)).reshape(-1,3,4)
            recovered=q.skin()
            ids=q.cloth.sleeve.ids
            block=m[ids]
            target=q.v.copy()
            target[ids]=np.linalg.solve(block[:,:,:3],
                 (recovered[ids]-block[:,:,3])[:,:,None])[:,:,0]
            data['sleeve'+str(i)]=target[local[bottom]]

    labels={}
    for j,prefix in enumerate(('right','left')):
        side=1 if not j else -1
        hand=7 if not j else 11
        parts={}
        for shape in sorted({r['hands'][j] for take in db.values() for r in take.meta}):
            v,f,c,_=hands.geometry(name,side,shape)
            angle=hands.spec(name,side,shape)[2]
            orient=q.zero[hand,:3,:3].T@rot(-90.-np.degrees(angle))
            parts[shape]=(v@orient.T,f,c)
        labels[prefix]=join(parts,data,prefix)
    tools={}
    for k,take in db.items():
        weapon=k.split('/')[0]
        if weapon in tools or not any(r.get('prop') is not None for r in take.meta):
            continue
        if weapon not in ('smg10','pistol','huntingRifle','spear','hammer','knife','stick'):
            raise ValueError(('Unregistered implement',k))
        tools[weapon]=implement(weapon) if weapon in ('knife','hammer','stick') else props.model(weapon,name)
    if any('magazine' in r for take in db.values() for r in take.meta):
        from components import parts as split,CENTER
        tools['receiver'],(v,f,c)=split()
        for slot in ('magazine','fresh'):
            labels[slot]=join({'magazine':(v-CENTER,f,c)},data,slot)
    if tools:labels['weapon']=join(tools,data,'weapon')
    tex=masters/'kit/surfaces/albedo.png' if name=='Vault' else s.albedo
    probes={}
    trials=[(k,i) for k in ('free/Pace','free/PlatePunch','free/PlateKick','free/Reel','free/Duck',
                             'pistol/Sleeve','spear/Drive','huntingRifle/Seat') if k in db for i in range(len(db[k]))]
    for k,i in trials+[('free/Idle',0),('free/Walk',3),('free/Run',8),('free/Kick',5),
                ('pistol/Idle',5),('pistol/High',4),('huntingRifle/Equip',5),
                ('spear/Thrust',3),('knife/Thrust',4),('hammer/Thrust',3),
                ('free/WalkStart',6),('free/WalkStop',9),('free/RunStart',10),('free/RunStop',4),
                ('free/Guard',9),('free/Prepare',5),('free/LowerGuard',3),('spear/TurnLeft',5),
                ('spear/TurnRight',5),('free/TurnRight',6),('huntingRifle/Draw',4),('smg10/Snap',2),
                ('body/BleedBack',3),('body/BleedChest',1),('hammer/Slash',8),('stick/Dodge',3),('stick/Slash',5),('stick/Thrust',4),('body/RiseChest',4)]+[('pistol/Idle',i) for i in range(11) if i!=5]+[('smg10/Inspect',i) for i in range(16)]:
        if k not in db or len(db[k])<=i:continue
        q.restore(k,i,*db[k][i])
        full=q.deform()
        field='sample'+str(len(probes))
        data[field]=full[bottom].astype('f')
        probes[field]=[k,i]
    proof=q.audit()
    record=dict(source=proof,actor=name,texture=tex.relative_to(masters).as_posix(),
        texture_sha=file_hash(tex),labels=labels,probes=probes,dq=q.dq,seam=len(common),
        top=fingerprint(vt),top_uv=fingerprint(ut),body=fingerprint(vb),body_uv=fingerprint(ub),
        sets=file_hash(folder/name/'takes.json'))
    dest.mkdir(parents=True,exist_ok=True)
    np.savez(dest/(name+'.npz'),**data)
    (dest/(name+'.json')).write_text(encode(record)+'\n')
    print(name,'preview source',len(vb),'body',len(s.head),'rigid',len(common),'neck boundary')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for key in ('masters','folder','dest'):p.add_argument(key,type=Path)
    p.add_argument('name')
    make(**vars(p.parse_args()))
