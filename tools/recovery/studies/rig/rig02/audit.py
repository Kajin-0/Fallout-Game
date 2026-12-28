"""Test the delivered .blend, never the construction process. Run on a fresh load."""
from pathlib import Path
import bpy,os,json,sys,math,time,hashlib
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
import numpy as np
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
dest=out/'proof';dest.mkdir(exist_ok=True,parents=True)
scene=bpy.context.scene
rig,=[o for o in scene.objects if o.type=='ARMATURE']
action,=bpy.data.actions
assert rig.animation_data.action==action
original=Path(bpy.data.filepath)
def digest():return hashlib.sha256(original.read_bytes()).hexdigest()
log={'sourceSha256':digest(),'armatures':len(bpy.data.armatures),'action':action.name,'bones':len(rig.data.bones),
     'markers':{m.name:m.frame for m in action.pose_markers},'cases':{},'collections':{}}
assert len(bpy.data.armatures)==1 and scene.render.fps==50
groups={key:next(col for col in scene.collection.children if col.name.startswith(prefix)) for key,prefix in [('armor','A '),('blue','B ')]}
for k,col in groups.items():
    count=len(col.objects)
    assert count>0 and all(ob.type=='MESH' and not ob.animation_data and ob.parent==rig and
        any(m.type=='ARMATURE' and m.object==rig for m in ob.modifiers) for ob in col.objects)
    log['collections'][k]={'count':count,'multiWeight':sum(len(ob.vertex_groups)>1 for ob in col.objects)}
assert sum(c.type=='IK' and not c.use_stretch and c.pole_target==rig for b in rig.pose.bones for c in b.constraints)==2
log['externalImages']=[i.filepath for i in bpy.data.images if i.source=='FILE' and not i.packed_file and i.filepath]
assert not log['externalImages'] and not list(bpy.data.libraries)
def toggle(look):
    for k,col in groups.items():
        col.hide_render=k!=look;col.hide_viewport=k!=look
    bpy.context.view_layer.update()
def pose(f):
    scene.frame_set(int(f),subframe=f%1);bpy.context.view_layer.update()
def point(x):
    p=world_to_camera_view(scene,scene.camera,rig.matrix_world@x)
    return [round(320*p.x,5),round(scene.render.resolution_y*(1-p.y),5)]
def bones():
    return np.asarray([list(b.matrix[r]) for b in rig.pose.bones for r in range(4)],dtype=float)
def pick():
    fc=action.fcurves.find('pose.bones["arm.R"].rotation_euler',index=0)
    return next(k for k in fc.keyframe_points if k.co.x==13)
def value():
    return float(action.fcurves.find('pose.bones["arm.R"].rotation_euler',index=0).evaluate(13))
def pivot_mesh(look):
    obj=next(o for o in groups[look].objects if ('R.Gauntlet' in o.name if look=='armor' else 'Palm R' in o.name))
    obj=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    center=sum((v.co for v in obj.data.vertices),Vector())/len(obj.data.vertices)
    return point(center)
scene.render.threads_mode='FIXED';scene.render.threads=int(os.getenv('THREADS',4))
scene.cycles.samples=14
scene.cycles.use_denoising=True
scene.cycles.denoiser='OPENIMAGEDENOISE'
scene.cycles.denoising_prefilter='FAST'
scene.render.resolution_percentage=100
log['cyclesSamples']=scene.cycles.samples
log['cameras']=[o.name for o in scene.objects if o.type=='CAMERA']
log['lights']=[o.name for o in scene.objects if o.type=='LIGHT']
log['fitSha256']=hashlib.sha256(bpy.data.texts['fit.json'].as_string().encode('utf8')).hexdigest()
log['materials']=len(bpy.data.materials)
log['curveCount']=len(action.fcurves)
log['sampleFrames']=[1]+[5+i*.5 for i in range(65)]
log['fps']=scene.render.fps
assert log['bones']==27 and log['markers']['stepAlt · R']==13 and log['markers']['step · L']==29
assert not any('scale' in c.data_path for c in action.fcurves)
assert all(len(c.keyframe_points)==66 for c in action.fcurves)
def inspect_projection():
    differences=[]
    for p in [b.head for b in rig.pose.bones]+[Vector((0,0,0))]:
        x,y,z=rig.matrix_world@p
        expected=[160-x*104,245+104*(math.sin(math.pi/8)*y-math.cos(math.pi/8)*z)]
        differences.append(math.dist(expected,point(p)))
    return max(differences)
rig.rotation_euler.z=math.pi*.5
orig=value();start_sequence=[];end_sequence=[]
projection=[]
for f in log['sampleFrames']:
    pose(f);start_sequence.append(bones());projection.append(inspect_projection())
log['maxCameraDeltaPixels']=max(projection)
assert max(projection)<.002,max(projection)
log['loopMatrixDelta']=float(np.max(np.abs(start_sequence[-1]-start_sequence[1])))
log['view']='E';log['frame']=13;log['curve']='pose.bones["arm.R"].rotation_euler[0]';log['deltaDegrees']=32
# Reacquire the point after sorting. Blender may replace the underlying
# storage on update, so do not read through a cached keyframe pointer.
for name,offset in [('before',0),('edit',32),('restored',0)]:
    pose(1)
    if name!='before':
        pick().co.y=orig+math.radians(offset)
        action.fcurves.find('pose.bones["arm.R"].rotation_euler',index=0).update()
        action.update_tag();rig.update_tag()
    pose(13)
    log['cases'][name]={}
    for look in groups:
        toggle(look);pose(13)
        wrist=point(rig.pose.bones['hand.R'].head)
        log['cases'][name][look]={'angle':value(),'wrist':wrist,'meshCenter':pivot_mesh(look)}
        print('OBSERVED',name,look,log['cases'][name][look],flush=True)
        scene.render.filepath=str(dest/(name+'-'+look+'.png'))
        bpy.ops.render.render(write_still=True)
for f in log['sampleFrames']:pose(f);end_sequence.append(bones())
log['restoredMaxMatrixDelta']=float(np.max(np.abs(np.array(start_sequence)-np.array(end_sequence))))
log['fileUnchanged']=digest()==log['sourceSha256']
(out/'proof.json').write_text(json.dumps(log,indent=2))
assert log['loopMatrixDelta']<1e-5 and log['fileUnchanged'] and log['restoredMaxMatrixDelta']<1e-5
for look in groups:
    a,b,c=[log['cases'][k][look] for k in ('before','edit','restored')]
    assert a==c and abs(math.degrees(b['angle']-a['angle'])-32)<1e-4
    assert math.dist(a['meshCenter'],b['meshCenter'])>10
assert all(log['cases'][k]['blue']['wrist']==log['cases'][k]['armor']['wrist'] for k in log['cases'])
print('VERIFIED',log['sourceSha256'],log['restoredMaxMatrixDelta'])
