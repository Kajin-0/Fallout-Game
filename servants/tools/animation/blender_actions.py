"""Export an editable armature from a versioned bank. Run inside Blender.

There is no mesh or modifier in this interchange scene. Apply Actions with
the guarded CPU evaluator. No Blender skinning is applied to any source.
"""
import json
from pathlib import Path
import sys
from mathutils import Vector,Matrix
import bpy
import numpy as np

AUX=('prop','contact.R','contact.L','tip','origin','weight')
LENGTHS=(.08,.42,.075,.16,.21,.27,.27,.106,.21,.27,.27,.106,.41,.41,.107,.058,.41,.41,.107,.058)


def read(folder):
    def j(name):
        return json.loads((folder/(name+'.json')).read_text())
    return j('rest'),j('manifest'),j('takes'),j('paths')


def armature(rest,name):
    data=bpy.data.armatures.new(name+' motion')
    obj=bpy.data.objects.new(name+' · actions',data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    obj.show_in_front=True
    data.display_type='OCTAHEDRAL'
    bpy.ops.object.mode_set(mode='EDIT')
    for i,(key,basis) in enumerate(zip(rest['names'],rest['bind'])):
        e=data.edit_bones.new(key)
        m=Matrix(basis)
        e.head=m.translation
        e.tail=e.head+m.col[1].xyz.normalized()*LENGTHS[i]
        e.align_roll(m.col[2].xyz.normalized())
        parent=rest['parents'][i]
        if parent!=-1:
            e.parent=data.edit_bones[rest['names'][parent]]
        e.use_connect=False
        e.use_deform=False
    for i,k in enumerate(AUX):
        e=data.edit_bones.new(k)
        e.head=Vector((0.,0.,0.))
        e.tail=Vector((0.,.245 if k=='prop' else .052,0.))
        e.use_deform=False
    bpy.ops.object.mode_set(mode='POSE')
    for bone in obj.pose.bones:
        bone.rotation_mode='QUATERNION'
        bone.lock_scale=(True,True,True)
        bone.bone.color.palette='THEME04' if bone.name in AUX else 'THEME03' if bone.name.endswith('.L') else 'THEME09' if bone.name.endswith('.R') else 'THEME05'
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.animation_data_create()
    obj['units']='metres, Y forward and Z up'
    obj['evaluation']='Body controllers only. Render through the guarded rig.'
    return obj


def curve(action,group,field,times,values):
    key='pose.bones["'+group+'"].'+field
    n=len(times)
    xy=np.zeros((n,2),np.float32)
    xy[:,0]=times
    for i,column in enumerate(values.T):
        fc=action.fcurves.new(key,index=i,action_group=group)
        fc.keyframe_points.add(n)
        xy[:,1]=column
        fc.keyframe_points.foreach_set('co',xy.ravel())
        for k in fc.keyframe_points:
            k.interpolation='LINEAR'
        fc.update()


def rest_basis(obj,keys):
    return np.stack([np.array(obj.data.bones[name].matrix_local) for name in keys])


def extra(poses,meta,path):
    out=np.tile(np.eye(4),(len(poses),len(AUX),1,1))
    for i,(m,r) in enumerate(zip(poses,meta)):
        prop=r.get('prop')
        pts=r.get('points',{})
        if prop is None:
            out[i,0]=m[7]
        else:
            out[i,0,:3,:3]=np.array(prop[3:]).reshape(3,3)
            out[i,0,:3,3]=prop[:3]
        out[i,1,:3,3]=pts.get('grip',m[7,:3,3])
        out[i,2,:3,3]=pts.get('mount',m[11,:3,3])
        out[i,3,:3,3]=pts.get('tip',pts.get('muzzle',out[i,0,:3,3]))
        out[i,5,:3,3]=path['com_proxy'][i]
        for j,k in enumerate(AUX[6:],6):
            if r.get(k) is not None:
                out[i,j,:3,:3]=np.array(r[k][3:]).reshape(3,3)
                out[i,j,:3,3]=r[k][:3]
    return out


def make(folder,out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.fps=1000
    sc.render.fps_base=1
    rest,bank,meta,paths=read(folder)
    obj=armature(rest,bank['actor'])
    names=rest['names']+list(AUX)
    parents=rest['parents']+[-1]*len(AUX)
    base=rest_basis(obj,names)
    sc.unit_settings.system='METRIC'
    sc.unit_settings.scale_length=1.
    active=None
    with np.load(folder/'poses.npz',allow_pickle=False) as data:
        for key,clip in bank['entries'].items():
            if clip['mode']=='withheld registration':
                continue
            action=bpy.data.actions.new(key)
            action.use_fake_user=True
            action['revision']=clip['revision']
            action['source']=clip['source']
            action['exposure_ms']=json.dumps(clip['clock']['ms'])
            action['purpose']=clip['notes']
            action['variant']=clip['mode']
            times=1+np.round(np.cumsum([0]+clip['clock']['ms'][:-1])).astype(int)
            for i,event in clip['clock']['events'].items():
                action.pose_markers.new(event).frame=int(times[int(i)])
            raw=data[key].astype('d')
            pose=np.concatenate([raw,extra(raw,meta[key]['meta'],paths[key])],axis=1)
            for j,k in enumerate(names):
                parent=parents[j]
                local=np.linalg.inv(base[j])
                if parent!=-1:
                    local=local@base[parent]@np.linalg.inv(pose[:,parent])
                channels=local@pose[:,j]
                xyz=channels[:,:3,3]
                quat=np.array([tuple(Matrix(m.tolist()).to_quaternion().normalized()) for m in channels])
                for frame in range(1,len(quat)):
                    if quat[frame]@quat[frame-1]<0:
                        quat[frame]*=-1
                curve(action,k,'location',times,xyz)
                curve(action,k,'rotation_quaternion',times,quat)
            if key in ('free/Walk','knife/Thrust') or active is None:
                active=action
    obj.animation_data.action=active
    sc.frame_start=1
    sc.frame_end=max(2,int(active.frame_range[1]))
    sc.frame_set(sc.frame_start)
    note=bpy.data.texts.new('A01 • Controls')
    note.write('Select an Action on the armature. One frame is one millisecond.\n'
               'All bones are display controls. No modifiers, facial controls or mesh data.\n'
               'The prop, contact, tip, origin and weight guides are independent world markers.\n'
               'The manifest and take sidecars retain fingers, authoring intent and conditional holds.\n'
               'The untouched source assets are separate. Use the guarded evaluator for renders.\n')
    assert not any(bpy.data.meshes)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True,check_existing=False)
    print(bank['actor'],len(bpy.data.actions),'editable Actions saved',flush=True)


def reopen(folder,output):
    rest,bank,meta,paths=read(folder)
    obj=next(x for x in bpy.context.scene.objects if x.type=='ARMATURE')
    assert not len(bpy.data.meshes) and len(obj.data.bones)==len(rest['names'])+len(AUX)
    assert not any(b.use_deform for b in obj.data.bones)
    report={}
    sampled={}
    sc=bpy.context.scene
    with np.load(folder/'poses.npz',allow_pickle=False) as data:
        for key,clip in bank['entries'].items():
            if clip['mode']=='withheld registration':
                continue
            action=bpy.data.actions[key]
            if action.get('revision')!=clip['revision']:
                raise ValueError('Mismatched source revision '+key)
            assert not any('scale' in f.data_path for f in action.fcurves)
            times=1+np.round(np.cumsum([0]+clip['clock']['ms'][:-1])).astype(int)
            obj.animation_data.action=action
            obj.update_tag()
            actual=[]
            for frame in times:
                sc.frame_set(int(frame))
                actual.append(np.array([obj.pose.bones[k].matrix for k in rest['names']+list(AUX)]))
            actual=np.stack(actual)
            target=data[key].astype('d')
            markers=extra(target,meta[key]['meta'],paths[key])
            actual_body=actual[:,:len(rest['names'])]
            err=float(np.max(abs(actual_body-target)))
            prop=float(np.max(abs(actual[:,len(rest['names']):]-markers)))
            if max(prop,err)>2e-5:
                raise ValueError((key,err,prop))
            sampled[key]=actual_body
            report[key]=dict(keys=len(actual),max_component=err,guide_component=prop,
                             world_head_matrix=float(np.max(abs(actual_body[:,3]-target[:,3]))))
    np.savez(output.with_suffix('.npz'),**sampled)
    output.write_text(json.dumps(report,indent=1)+'\n')
    print(bank['actor'],len(report),'reopened',sum(len(v) for v in sampled.values()),'keys',
          max(r['max_component'] for r in report.values()),flush=True)


if __name__=='__main__':
    job,src,dst=sys.argv[sys.argv.index('--')+1:]
    if any('magazine' in r for take in read(Path(src))[2].values() for r in take['meta']):
        AUX+=('magazine','fresh')
    dict(create=make,reopen=reopen)[job](Path(src),Path(dst))
