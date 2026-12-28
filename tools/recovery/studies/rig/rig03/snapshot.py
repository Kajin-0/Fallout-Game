"""Blender 4.3.2. Build from an unmodified Rig 02 scene, or reopen and
render the user's animated Rig 03 file. No time remapping or extra poses.
"""
import bpy,sys,math,json,time,hashlib
from pathlib import Path
import numpy as np
from mathutils import Vector, Matrix, Euler
from bpy_extras.object_utils import world_to_camera_view
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from skeleton import *
argv=sys.argv[sys.argv.index('--')+1:]
out=Path(argv[0]).resolve();mode=argv[1];out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene;rig,=[o for o in scene.objects if o.type=='ARMATURE']
cols={k:next(c for c in scene.collection.children if c.name.startswith(p)) for k,p in [('rig','A '),('blue','B ')]}
R=rig.pose.bones
def read(p):return json.loads(Path(p).read_text())
def save(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=1,allow_nan=False)+'\n')
def digest(p):
    with open(p,'rb') as f:return hashlib.sha256(f.read()).hexdigest()
def text(name,val):
    if name in bpy.data.texts:bpy.data.texts.remove(bpy.data.texts[name])
    bpy.data.texts.new(name).write(val)
def show(suit):
    for tag,c in cols.items():
        c.hide_render=c.hide_viewport=tag!=suit
def pose(suit,k):
    name,i=k[:-1],int(k[-1])
    show(suit);rig.rotation_euler.z=rad(YAW[BEARINGS.index(name)])
    # Constant floor mark in 3D per view, applied before evaluation. The
    # transformation is identical for both costumes and all eight poses.
    shift=json.loads(bpy.data.texts['Floor marks.json'].as_string()).get(name,[0,0]) if 'Floor marks.json' in bpy.data.texts and '--bare' not in argv else [0,0]
    rig.location=(-shift[0]/104,shift[1]/(104*math.sin(math.pi/8)),0.)
    scene.frame_set(1+(i-1)*4);bpy.context.view_layer.update()
def matrices():
    return np.stack([np.asarray(b.matrix@b.bone.matrix_local.inverted())[:3,:] for b in R])
def project(p):
    uv=world_to_camera_view(scene,scene.camera,rig.matrix_world@Vector(p))
    return [round(320*uv.x,5),round(272*(1-uv.y),5)]
def point(b,delta=(0.,0.,0.)):
    pb=R[b]
    return pb.head+(pb.matrix.to_3x3()@pb.bone.matrix_local.to_3x3().inverted())@Vector(delta)
def capture(suit):
    armor=suit=='rig';joints={k:project(point(k)) for k in ('pelvis','head','neck')}
    f={};xyz={};feet={}
    def mark(key,b,v):
        p=point(b,v);xyz[key]=list(p);f[key]=project(p)
    mark('pelvis','pelvis',(0,0,0))
    mark('crown','head',(0,.041,.334*1.055) if armor else (.006,-.003,.225))
    mark('visor' if armor else 'brow','head',(0,.1947,.17935) if armor else (0,.101,.095))
    mark('belt','pelvis',(0,.17765,.15498) if armor else (0,.126,.043))
    if armor:mark('vent','torso',(0,-.236,.454*.847))
    for s,j in SIDES:
        b=lambda n:n+'.'+s
        for key,bname in [('hip','thigh'),('knee','shin'),('ankle','foot'),('toe','toe'),('shoulder','arm'),('elbow','forearm'),('wrist','hand')]:
            joints[key+s]=project(point(b(bname)))
        mark('shoulder'+s,b('plate') if armor else b('arm'),(j*.184*.865,0,.127*.98+.074) if armor else (j*.0461,0,.03))
        mark('elbow'+s,b('forearm'),(j*(.088*.76+.091),0,0) if armor else (0,0,0))
        mark('wrist'+s,b('hand'),(j*.088*.6,0,0) if armor else (0,0,0))
        mark('glove'+s,b('hand'),(.073*j,.013,-.116) if armor else (0,.013,-.111))
        pad=.027*j if armor else 0.
        mark('knee'+s,b('shin'),(pad,.115*1.025,-.052) if armor else (0,.068,0))
        mark('ankle'+s,b('foot'),(pad,0,.012) if armor else (0,0,0))
        mark('heel'+s,b('foot'),(pad,-.097,-.12));mark('toe'+s,b('toe'),(pad,.05,-.12))
        feet[s]=dict(heel=f['heel'+s],toe=f['toe'+s],zMeters=[xyz[n+s][2] for n in ('heel','toe')])
    length=max(abs(b.vector.length-b.bone.length) for b in R)
    ik=max((R['IK.'+s].head-R['foot.'+s].head).length for s,j in SIDES)
    return dict(joints=joints,features=f,local=xyz,feet=feet,maxBoneLengthError=length,ik=ik)
def configure():
    cam=scene.camera;cam.data.shift_y=0
    scene.render.resolution_x=320;scene.render.resolution_y=272;scene.render.resolution_percentage=100
    scene.render.threads_mode='FIXED';scene.render.threads=3
    scene.render.filepath='//snapshots/';scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.color_depth='8'
    scene.cycles.samples=16;scene.cycles.use_denoising=False;scene.cycles.use_animated_seed=False
    scene.render.use_persistent_data=True;scene.render.use_motion_blur=False
    cam.lock_location=cam.lock_rotation=cam.lock_scale=(True,True,True)
    rig.name='03  /  Courier · Eight exposures'
    rig['help']='Frames 1 / 5 / 9 / 13 / 17 / 21 / 25 / 29. Each key holds 80 ms. Rotate object Z for the six locked views.'
    rig['footfall_source']='R at key 3, L at key 7. Project cadence, not archival timing.'
    scene.frame_start=1;scene.frame_end=32
    scene.frame_preview_start=1;scene.frame_preview_end=32;scene.use_preview_range=True
    scene.render.fps=50;scene.render.fps_base=1.0
    for t in list(scene.timeline_markers):scene.timeline_markers.remove(t)
    for t in list(bpy.data.texts):bpy.data.texts.remove(t)
    if rig.animation_data:rig.animation_data_clear()
    for a in list(bpy.data.actions):bpy.data.actions.remove(a)
    rig.rotation_euler.z=0
    for b in R:
        b.matrix_basis=Matrix.Identity(4)
        if b.name.startswith('shin.'):b.rotation_euler.x=rad(-14)
        if b.name.startswith('thigh.'):b.rotation_euler.x=rad(7)
    bpy.context.view_layer.update()
def install(model,poses):
    prev={};expected={}
    for i in range(1,9):
        cfg=poses[str(i)]
        mats,pt,feat,joints,ds=model.solve(cfg);k=1+4*(i-1);expected[i]=mats
        for n,b in enumerate(R):
            tag=b.name;B=b.bone.matrix_local.to_3x3()
            if tag.startswith(('thigh.','shin.','foot.')) or tag=='ground':continue
            if tag.startswith(('pole.','IK.')) or tag=='pelvis':
                b.location=B.inverted()@(Vector(pt[tag])-b.bone.head_local)
                b.keyframe_insert('location',frame=k,group=tag)
            if tag.startswith('pole.'):continue
            parent=b.parent
            par=Matrix(mats[model.index[parent.name],:,:3])
            local=B.inverted()@par.inverted()@Matrix(mats[n,:,:3])@B
            e=local.to_euler('XYZ',prev.get(tag,Euler((0.,0.,0.))))
            b.rotation_euler=e;prev[tag]=e.copy()
            b.keyframe_insert('rotation_euler',frame=k,group=tag)
        desc=str(i).zfill(2)+['  /  Transfer','  /  Reach','  /  R contact','  /  Load','  /  Transfer','  /  Reach','  /  L contact','  /  Load'][i-1]
        scene.timeline_markers.new(desc,frame=k)
    a=rig.animation_data.action;a.name='03  /  Pump 07  ·  Eight held poses'
    for m in scene.timeline_markers:a.pose_markers.new(m.name).frame=m.frame
    for fc in a.fcurves:
        for p in fc.keyframe_points:p.interpolation='CONSTANT'
        fc.update()
    agreement={}
    for i,m in expected.items():
        pose('rig','SE'+str(i));err=np.max(np.abs(matrices()-m),axis=(1,2))
        agreement[i]={b.name:float(e) for b,e in zip(R,err)}
        print('POSE',i,'max',float(err.max()),'errors',[(b.name,round(float(e),4)) for b,e in zip(R,err) if e>.0006],'IK',capture('rig')['ik'])
    save(out/'control-agreement.json',agreement)
def build():
    bind=read(argv[2]);poses=read(argv[3]);model=Bones(bind)
    assert list(model.rest)==[b.name for b in R]
    configure();install(model,poses)
    if '--finish' in argv:
        from finish import refine
        refine(scene,cols)
        if '--final' in argv:
            from finish import close_finish
            close_finish(scene,cols)
        text('Floor marks.json',(HERE/'view_offsets.json').read_text())
    pose('rig','SE3')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active;space.region_3d.view_perspective='CAMERA';space.region_3d.view_camera_zoom=18
                space.overlay.show_overlays=False;space.shading.type='SOLID';space.shading.color_type='MATERIAL'
    text('READ ME · Rig 03','''PUMP 07   /   RIG 03
Eight held snapshots, one action. Both collections are skinned to Courier.
Select A for T-51b or B for Blue 13 in the Outliner. Toggle viewport and
render visibility together. No hidden IK correction, drivers or runtime 3D.
The read-only camera uses 104 px/m and 22.5 degrees elevation.
Rotate the armature object on Z, never the camera. See Floor marks.json.
For exact views the snapshot script also sets the per-view ground XY.
NE 150°   E 90°   SE 30°   SW −30°   W −90°   NW −150°.
Enable overlays and enter Pose Mode. Edit arm.R, pelvis, IK.R or pole.L,
then key location or rotation on 1, 5, 9, 13, 17, 21, 25 or 29.
Use Constant interpolation. No pose between holds. Frames 1–32 loop at 50 fps.
Project strike times are 160 and 480 ms. Atlas floor 160,245. Game pivot 160,261.
Use rig/rig03/snapshot.py in bake mode on your saved copy. It evaluates the
keys in this file. The embedded JSON is a record of the solve only.
''')
    text('Solved controls.json',json.dumps(poses,indent=2))
    text('Bind data.json',json.dumps(bind,indent=2))
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'character.blend'),compress=True)
def render(file,scale=1,samples=12):
    file.parent.mkdir(exist_ok=True,parents=True)
    scene.cycles.samples=samples;scene.render.filepath=str(file.resolve())
    scene.render.resolution_percentage=100*scale
    before=matrices();bpy.ops.render.render(write_still=True)
    bpy.context.view_layer.update()
    assert np.max(abs(before-matrices()))<.00001
    scene.render.resolution_percentage=100
def bake():
    scene.render.threads=3
    kp=['SE3','E3','W3']
    allkeys=kp+[d+str(i) for d in BEARINGS for i in range(1,9) if d+str(i) not in kp]
    if '--pilot' in argv:allkeys=['SE3','E3','W3','NE7','W1','SE6','SE7','E7','NW3','SW3','NE3','SE2','SE4']
    t=time.perf_counter();data={};n=0
    for suit in (['rig'] if '--bare' in argv else ['rig','blue']):
        for k in allkeys:
            pose(suit,k);r=capture(suit)
            data[suit+'/'+k]=r
            render(out/suit/(k+'.png'),1,(22 if scene.cycles.use_denoising else 8) if '--pilot' in argv else 56)
            print('BAKE',suit,k,r['ik'],r['maxBoneLengthError'],round(time.perf_counter()-t,3),flush=True)
            n+=1
    save(out/'baked.json',dict(scene=digest(bpy.data.filepath),frames=data,seconds=time.perf_counter()-t))
if mode=='build':build()
elif mode=='bake':bake()
elif mode=='condition':
    from condition03 import export
    export(globals())
else:
    from audit03 import audit
    audit(globals())
