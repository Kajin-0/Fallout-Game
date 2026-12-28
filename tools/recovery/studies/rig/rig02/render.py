"""Run with Blender 4.3 in background. Never writes to game assets."""
import bpy,sys,os,time,json,math,statistics
from pathlib import Path
from mathutils import Vector,Matrix
from bpy_extras.object_utils import world_to_camera_view
HERE=Path(__file__).resolve().parent;sys.path[:0]=[str(HERE),str(HERE.parent)]
from action import DIR,YAW,FRAMES,SIDES,ACTION,setup
import surfaces,action,gait,joints
from common import read,save as dump
args=sys.argv[sys.argv.index('--')+1:];out=Path(args[0]).resolve();mode=args[1]
out.mkdir(parents=True,exist_ok=True)
def collections():
    root=bpy.context.scene.collection
    return {key:next(col for col in root.children if col.name.startswith(prefix)) for key,prefix in [('armor','A '),('blue','B ')]}
if mode=='saved':
    # Open the .blend on the command line. Read its keyed transforms, its
    # actual surfaces and lights, plus the embedded fit behind the turn IK.
    # Don't run construction again or save over the user's scene.
    if not bpy.data.filepath:raise ValueError('Open character.blend first')
    job=read(args[2]);mode='production'
    cfg=json.loads(bpy.data.texts['fit.json'].as_string())
    scene=bpy.context.scene
    rig,=[o for o in scene.objects if o.type=='ARMATURE']
    cols=collections()
else:
    job=read(args[3]) if len(args)>3 else {}
    cfg=json.loads(Path(args[2]).resolve().read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    def new(name):
        col=bpy.data.collections.new(name);scene.collection.children.link(col);return col
    stage=new('00  /  Stage and camera');control=new('01  /  Skeleton' if mode!='search' else 'Proxy controls')
    cols={'armor':new('A  /  T-51b'),'blue':new('B  /  Blue 13')}
    surfaces.scene_setup(scene,cfg,stage);rig=setup(scene,cfg,control)
    surfaces.armor(rig,cfg,cols['armor']);surfaces.blue(rig,cfg,cols['blue'])
def show(suit,heading,pose,sub=0):
    for look,col in cols.items():
        col.hide_render=look!=suit;col.hide_viewport=look!=suit
    rig.rotation_euler.z=math.radians(YAW[DIR.index(heading)])
    scene.frame_set(FRAMES[pose]+sub);bpy.context.view_layer.update()
def project(p):
    # Orthographic projection. Independently compared to Blender camera
    # coordinates in the saved-scene audit.
    x,y,z=rig.matrix_world@Vector(p)
    return [round(160-104*x,4),round(245+104*(.382683432365*y-.923879532511*z),4)]
def local(bone,p=(0,0,0)):
    b=rig.pose.bones[bone]
    return b.head+(b.matrix.to_3x3()@b.bone.matrix_local.to_3x3().inverted())@Vector(p)
def sample(suit):
    a=cfg['body'];armor=suit=='armor';f=cfg['armor'];sc=f['headScale']
    points={k:project(local(k)) for k in ('pelvis','head','neck')}
    soles={};features={}
    def mark(k,b,p):features[k]=project(local(b,p))
    tailored=cfg['blue'].get('tailored',False)
    mark('crown','head',(0,f['helmetForward']-.006,.334*sc) if armor else ((.006,-.003,.216+cfg['blue']['hair']) if tailored else (0,.011,.234+cfg['blue']['hair'])))
    mark('visor','head',(0,f['helmetForward']+.14*sc,.17*sc) if armor else ((0,.101,.095) if tailored else (0,.109,.113)))
    mark('belt','pelvis',(0,.17*f['hipScale'][1],.193*f['hipScale'][2]) if armor else (0,.126,.043))
    mark('pelvis','pelvis',(0,0,0))
    if not armor:mark('backBelt','pelvis',(0,-.126,.061))
    for side,s in SIDES:
        def tag(n):return n+'.'+side
        for k,b in [('hip','thigh'),('knee','shin'),('ankle','foot'),('toe','toe'),('shoulder','arm'),('elbow','forearm'),('wrist','hand')]:
            points[k+side]=project(local(tag(b)))
        if armor:
            mark('shoulder'+side,tag('plate'),(s*.184*f['shellRadius'][0],0,.127*f['shellRadius'][2]+f['shellHeight']))
            mark('elbow'+side,tag('forearm'),(s*(f['armClearance']*.76+.091),0,0))
            mark('wrist'+side,tag('hand'),(s*f['armClearance']*.6,0,0))
            mark('knee'+side,tag('shin'),(f['shoeOut']*s,.115*f['greave'],-.052))
            mark('ankle'+side,tag('foot'),(s*f['shoeOut'],0,.012))
            heel,tip=cfg['walk']['heel'],cfg['walk']['toe']
        else:
            mark('shoulder'+side,tag('arm'),(s*.047*cfg['blue']['sleeve'],0,.03))
            for k,b in [('elbow','forearm'),('wrist','hand'),('knee','shin'),('ankle','foot')]:
                mark(k+side,tag(b),(0,.068 if k=='knee' else 0,0))
            heel,tip=cfg['walk']['heel'],cfg['walk']['toe']
        foot=tag('foot')
        pad=s*f['shoeOut'] if armor else 0
        h=local(foot,(pad,heel,-a['ankle']));t=local(tag('toe'),(pad,tip-.158,-a['ankle']))
        soles[side]={'heel':project(h),'toe':project(t),'confidence':1,
                     'zMeters':[round(h.z,6),round(t.z,6)]}
        features['heel'+side]=project(h);features['toe'+side]=project(t)
    return {'joints':points,'soles':soles,'features':features}
def within_rig():
    bs=rig.pose.bones
    return {'maxLengthDelta':max(abs(b.vector.length-b.bone.length) for b in bs),
        'reachError':max((bs['IK.'+s].head-bs['foot.'+s].head).length for s,_ in SIDES),
        'kneeFlex':[math.degrees(bs['thigh.'+s].vector.angle(bs['shin.'+s].vector)) for s,_ in SIDES]}
def write(file,data):file.write_text(json.dumps(data,indent=1))
def save():
    show('armor','SE',0)
    bpy.context.preferences.filepaths.save_version=0
    scene.render.filepath='//frames/'
    rig.select_set(True);bpy.context.view_layer.objects.active=rig
    # Useful starting view when opened interactively.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active;space.region_3d.view_perspective='CAMERA'
                space.region_3d.view_camera_zoom=19;space.overlay.show_overlays=False
                space.shading.type='SOLID';space.shading.color_type='MATERIAL'
    doc=bpy.data.texts.new('READ ME · Rig 02')
    doc.write('Last Draw  /  Rig 02\n\nOne armature. One action. The preview shows the horizontal stride. See rig/rig02/gait.py for contact IK through turns and size changes.\n\nSwitch collections A or B with the viewport and render toggles in the Outliner.\nThe saved actor faces southeast. Rotate the armature around Z for the other views.\nToggle overlays in Pose Mode to edit. Use IK.L and IK.R, the knee poles and the arm channels.\nThe armature origin is the floor. The sprite registration is (160,261). The 320-square gate adds 48 pixels below the reference frame.\n\nFrame 1 = relaxed neutral in and out of combat.\nPlay the preview range 5–36 at 50 fps. Keys every half-frame. 37 repeats 5.\nContact markers are at 13 (right) and 29 (left).\n\nGeometry, materials, lights, controls and motion are self contained.\nRebake with rig/rig02/render.py in saved mode to preserve your key edits.\nKeep the original fit.json in this file as the unedited reference for the turn IK.\n')
    conf=bpy.data.texts.new('fit.json');conf.write(json.dumps(cfg,indent=2))
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'character.blend'),compress=True)
def render(dest):
    dest.parent.mkdir(exist_ok=True,parents=True)
    scene.render.filepath=str(dest.resolve())
    start=time.perf_counter()
    # Cycles builds its own dependency graph at render time. Evaluating
    # the unadjusted walk in that graph would overwrite the world-space
    # IK contact and the per-step yaw. Freeze the resolved, editable pose
    # for this exposure only. The sole action remains in the saved source.
    ad=rig.animation_data
    original=ad.action
    def current():
        return np.asarray([list(b.matrix[i]) for b in rig.pose.bones for i in range(4)])
    before=current()
    try:
        ad.action=None
        bpy.context.view_layer.update()
        assert np.max(abs(before-current()))<.00005,'control moved on action detach'
        bpy.ops.render.render(write_still=True)
        bpy.context.view_layer.update()
        assert np.max(abs(before-current()))<.00005,'control moved in render'
    finally:
        ad.action=original
    return time.perf_counter()-start
def unlit():
    mat=bpy.data.materials.new('Diagnostic · unlit');mat.use_nodes=True;n=mat.node_tree.nodes
    emit=n.new('ShaderNodeEmission');mat.node_tree.links.new(emit.outputs[0],n['Material Output'].inputs[0])
    bpy.context.view_layer.material_override=mat;scene.cycles.samples=1
def look(suit):
    for name,col in cols.items():
        col.hide_render=col.hide_viewport=name!=suit
def active(suit,q,k):
    look(suit)
    if k<0:scene.frame_set(1)
    else:scene.frame_set(5+(k%64)//2,subframe=(k%2)/2)
    action.push(rig,cfg,q,original=basis[0 if k<0 else 1+k%64])
    bpy.context.view_layer.update()
def probe(suit,q,k,idx):
    active(suit,q,k)
    src=sample(suit);checks=within_rig()
    error={}
    for side,s in SIDES:
        p=gait.markers(cfg,q,s,cfg['armor']['shoeOut'] if suit=='armor' else 0)
        for role in ('heel','toe'):
            dx,dy=gait.project(cfg,p[role])
            error[role+side]=math.dist((160+dx,245+dy),src['soles'][side][role])
    kneeResidual={}
    for side,s in SIDES:
        actual=rig.pose.bones['shin.'+side].head
        kneeResidual[side]=float(np.linalg.norm(joints.knee(cfg,q,s)-np.asarray(actual)))
    return dict(placement=idx,markers=src,mathError=error,kneeResidual=kneeResidual,**checks)
def bench():
    work=[]
    for suit in ('armor','blue'):
        for di,b,t,m in [(1,0,0,'walk'),(4,0,0,'walk'),(2,0,0,'idle'),(0,1,160,'walk'),(5,0,80,'walk')]:
            q=gait.track(cfg,di,di,b,148,m)[t//10]
            k=-1 if m=='idle' else b*32+t//10
            name=suit+'-'+DIR[di]+'-'+str(k)
            row=probe(suit,q,k,name)
            scene.render.resolution_percentage=job.get('percent',100)
            scene.cycles.samples=job.get('samples',16)
            row['secs']=render(out/(name+'.png'))
            work.append(row)
            print('BENCH',name,row['secs'],max(row['mathError'].values()),row['reachError'],flush=True)
    dump(out/'bench.json',work)
def coverage():
    import coverage
    def apply(suit,d):
        q=gait.track(cfg,DIR.index(d),DIR.index(d),0,148,'idle')[0]
        active(suit,q,-1)
    dump(out/'coverage.json',coverage.measure(rig,cols,apply))
import numpy as np
basis=action.reference(cfg)
if mode=='components':coverage()
elif mode=='bench':bench();coverage()
elif mode=='scene':save()
elif mode=='search':
    import proxy
    proxy.execute(globals())
elif mode=='production':
    import bake
    bake.execute(globals())
elif mode=='collisions':
    import contact_mesh
    contact_mesh.execute(globals())
