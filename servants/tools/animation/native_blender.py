"""Export and independently read back character-specific editable actions.

No mesh, facial control or modifier exists in this interchange format.
On return, world deltas are relative to the saved Blender rest axes.
"""
import hashlib
import json
from pathlib import Path
import sys

import bpy
from mathutils import Matrix
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
from blender_actions import curve,rest_basis


def make(cfg,data,out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.unit_settings.system='METRIC'
    sc.render.fps=1000
    sc.render.fps_base=1
    rig=bpy.data.armatures.new(cfg['actor'])
    obj=bpy.data.objects.new(cfg['actor']+' · control tracks',rig)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    names=cfg['names']
    bpy.ops.object.mode_set(mode='EDIT')
    for joint,basis,length in zip(names,cfg['axes'],cfg['lengths']):
        b=rig.edit_bones.new(joint)
        m=Matrix(basis)
        b.head=m.translation
        b.tail=b.head+m.col[1].xyz.normalized()*length
        b.align_roll(m.col[2].xyz.normalized())
        b.use_connect=b.use_deform=False
    for key,parent in cfg['parents'].items():
        if parent:rig.edit_bones[key].parent=rig.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in obj.pose.bones:
        b.rotation_mode='QUATERNION'
        b.lock_scale=(True,True,True)
        b.bone.color.palette=('THEME04' if b.name=='head' else 'THEME03' if '.L' in b.name or 'eL' in b.name
                              else 'THEME09' if '.R' in b.name or 'eR' in b.name else 'THEME05')
    obj.animation_data_create()
    obj['source']=cfg['source']
    obj['use']=cfg['note']
    note=bpy.data.texts.new('A01 • '+cfg['actor'])
    note.write(cfg['note']+'\n1 ms per frame, including subframes. Control bones do not deform any mesh.\n'
               'Return armature-space pose times inverse rest to the matching body evaluator.\n'
               'See bind.json for exact event time and exposure length.\n')
    bind=rest_basis(obj,names)
    focus=None
    for key,clip in cfg['actions'].items():
        a=bpy.data.actions.new(key)
        a.use_fake_user=True
        a['exposure_ms']=json.dumps(clip['ms'])
        a['clock']=clip['clock']
        a['input']=cfg['world_delta_sha256']
        t=1+np.cumsum([0.]+clip['ms'][:-1])
        for i,e in clip['events'].items():a.pose_markers.new(e).frame=round(float(t[int(i)]))
        target=data[key]@bind
        for j,k in enumerate(names):
            local=np.linalg.inv(bind[j])
            parent=cfg['parents'][k]
            if parent:
                p=names.index(parent)
                local=local@bind[p]@np.linalg.inv(target[:,p])
            rel=local@target[:,j]
            quat=np.array([tuple(Matrix(m.tolist()).to_quaternion().normalized()) for m in rel])
            for i in range(1,len(quat)):
                if quat[i]@quat[i-1]<0:quat[i]*=-1
            curve(a,k,'location',t,rel[:,:3,3])
            curve(a,k,'rotation_quaternion',t,quat)
        if key in ('Run','Plant','Strike','Punch','Chopped','Bite') or focus is None:focus=a
    obj.animation_data.action=focus
    sc.frame_start=1
    sc.frame_end=max(2,round(sum(json.loads(focus['exposure_ms']))))
    sc.frame_set(1)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True,check_existing=False)


def check(cfg,data,out):
    sc=bpy.context.scene
    obj=next(o for o in sc.objects if o.type=='ARMATURE')
    names=cfg['names']
    if (bpy.data.meshes or set(names)!=set(obj.pose.bones.keys()) or obj.get('source')!=cfg['source'] or
            any(b.use_deform for b in obj.data.bones) or 'jaw' in names):
        raise ValueError('Unexpected armature data')
    bind=rest_basis(obj,names)
    values={}
    result={}
    for key,clip in cfg['actions'].items():
        a=bpy.data.actions[key]
        if a.get('input')!=cfg['world_delta_sha256'] or any('scale' in c.data_path for c in a.fcurves):
            raise ValueError('Unexpected channel or revision')
        obj.animation_data.action=a
        obj.update_tag()
        t=(1+np.cumsum([0.]+clip['ms'][:-1])).astype('f').astype('d')
        poses=[]
        for f in t:
            sc.frame_set(int(f),subframe=float(f-int(f)))
            poses.append(np.stack([np.array(obj.pose.bones[k].matrix) for k in names]))
        delta=np.stack(poses)@np.linalg.inv(bind)
        world=np.abs(delta-data[key])
        err=float(world.max())
        if err>2e-5:raise ValueError((key,err,np.unravel_index(np.argmax(world),world.shape)))
        values[key]=delta
        result[key]=dict(keys=len(t),max_component=err,
                         head=float(world[:,names.index('head')].max()) if 'head' in names else None)
    np.savez(out.with_suffix('.npz'),**values)
    out.write_text(json.dumps(result,indent=1)+'\n')
    print(cfg['actor'],'reopened',len(result),'Actions',sum(len(v) for v in values.values()),'keys',
          max(v['max_component'] for v in result.values()),flush=True)


if __name__=='__main__':
    job,folder,name=sys.argv[sys.argv.index('--')+1:]
    src=Path(folder)
    cfg=json.loads((src/'bind.json').read_text())
    f=src/'deltas.npz'
    if hashlib.sha256(f.read_bytes()).hexdigest()!=cfg['world_delta_sha256']:raise ValueError('Changed input')
    with np.load(f) as data:
        {'create':make,'reopen':check}[job](cfg,data,Path(name))
