"""Run with Blender 4.3 in background. Never writes to game assets."""
import bpy,sys,os,time,json,math,statistics
from pathlib import Path
from mathutils import Vector,Matrix
from bpy_extras.object_utils import world_to_camera_view
HERE=Path(__file__).resolve().parent;sys.path[:0]=[str(HERE),str(HERE.parent)]
from action import DIR,YAW,FRAMES,SIDES,ACTION,setup
import surfaces
args=sys.argv[sys.argv.index('--')+1:];out=Path(args[0]).resolve();mode=args[1]
cfg=json.loads(Path(args[2]).resolve().read_text())
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def new(name):
    col=bpy.data.collections.new(name);scene.collection.children.link(col);return col
stage=new('00  /  Stage and camera');control=new('01  /  Skeleton')
cols={'armor':new('A  /  T-51b'),'blue':new('B  /  Blue 13')}
surfaces.scene_setup(scene,cfg,stage);rig=setup(scene,cfg,control)
surfaces.armor(rig,cfg,cols['armor']);surfaces.blue(rig,cfg,cols['blue'])
def show(suit,heading,pose,sub=0):
    for look,col in cols.items():
        col.hide_render=look!=suit;col.hide_viewport=look!=suit
    rig.rotation_euler.z=math.radians(YAW[DIR.index(heading)])
    scene.frame_set(FRAMES[pose]+sub);bpy.context.view_layer.update()
def project(p):
    v=world_to_camera_view(scene,scene.camera,rig.matrix_world@Vector(p))
    return [round(320*v.x,4),round(272*(1-v.y),4)]
def local(bone,p=(0,0,0)):
    b=rig.pose.bones[bone]
    return b.head+(b.matrix.to_3x3()@b.bone.matrix_local.to_3x3().inverted())@Vector(p)
def sample(suit):
    a=cfg['body'];armor=suit=='armor';f=cfg['armor'];sc=f['headScale']
    points={k:project(local(k)) for k in ('pelvis','head','neck')}
    soles={};features={}
    def mark(k,b,p):features[k]=project(local(b,p))
    mark('crown','head',(0,f['helmetForward']-.006,.334*sc) if armor else (0,.011,.234+cfg['blue']['hair']))
    mark('visor','head',(0,f['helmetForward']+.14*sc,.17*sc) if armor else (0,.109,.113))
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
    doc=bpy.data.texts.new('READ ME · Rig 01')
    doc.write('Last Draw  /  Rig 01\n\nOne armature. One action on that armature.\n\nSwitch collections A or B with the viewport and render toggles in the Outliner.\nThe saved camera looks southeast. Rotate the armature around Z for the other views.\nToggle overlays in Pose Mode to edit. Use IK.L and IK.R, the knee poles and the arm channels.\nThe armature origin is the floor. The sprite registration is (160,261).\n\nFrame 1 = relaxed neutral in and out of combat.\nPlay the preview range 5–36 at 50 fps. Keys every 4 frames. 37 repeats 5.\nContact markers are at 13 (right) and 29 (left).\n\nGeometry, materials, lights, controls and motion are self contained.\n')
    conf=bpy.data.texts.new('fit.json');conf.write(json.dumps(cfg,indent=2))
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'character.blend'),compress=True)
def render(dest):
    dest.parent.mkdir(exist_ok=True,parents=True)
    scene.render.filepath=str(dest)
    start=time.perf_counter();bpy.ops.render.render(write_still=True)
    return time.perf_counter()-start
def unlit():
    mat=bpy.data.materials.new('Diagnostic · unlit');mat.use_nodes=True;n=mat.node_tree.nodes
    emit=n.new('ShaderNodeEmission');mat.node_tree.links.new(emit.outputs[0],n['Material Output'].inputs[0])
    bpy.context.view_layer.material_override=mat;scene.cycles.samples=1
def geometry():
    pts={};lengths=[];dense={}
    for suit in cols:
        pts[suit]={};dense[suit]={}
        for d in ['E','SE','NW','W','NE','SW']:
            poses=[];frames=[]
            for i in range(9):
                show(suit,d,i);poses.append(sample(suit));lengths.append(within_rig())
                if i:
                    for sub in range(4):
                        show(suit,d,i,sub);frames.append(sample(suit)['soles'])
            pts[suit][d]=poses;dense[suit][d]=frames
    write(out/'points.json',pts);write(out/'dense.json',dense)
    write(out/'rig.json',{'armatures':len(bpy.data.armatures),'objects':sum(o.type=='ARMATURE' for o in scene.objects),
        'actions':[a.name for a in bpy.data.actions],'bones':len(rig.pose.bones),
        'meshes':{k:len(c.objects) for k,c in cols.items()},
        'skinnedMeshes':{k:sum(len(o.vertex_groups)>1 for o in c.objects) for k,c in cols.items()},
        'bindings':all(any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers) for c in cols.values() for o in c.objects),
        'boneLengths':{b.name:b.length for b in rig.data.bones},
        'reachMaxMeters':max(t['reachError'] for t in lengths),'lengthErrorMeters':max(t['maxLengthDelta'] for t in lengths),
        'kneeDegrees':[fn(v for r in lengths for v in r['kneeFlex']) for fn in (min,max)],
        'poseMarkers':{m.name:m.frame for m in rig.animation_data.action.pose_markers}})
if mode=='save':
    save();geometry()
else:
    if mode=='mask':unlit()
    if mode=='final':
        save();scene.render.resolution_percentage=int(os.environ.get('PERCENT','150'))
    if mode in ('mask','final'):geometry()
    if mode!='mask':scene.cycles.samples=int(os.environ.get('SAMPLES','24'))
    timings={}
    for d in os.environ.get('DIRECTIONS','E SE NW W NE SW').split():
        for suit in os.environ.get('LOOKS','armor blue').split():
            for i in map(int,os.environ.get('POSES','0 1 2 3 4 5 6 7 8').split()):
                show(suit,d,i)
                name=f'{suit}-{d}-{i}';duration=render(out/mode/(name+'.png'))
                timings[name]=duration;print('RIG01',mode,name,round(duration,3),flush=True)
                write(out/(mode+'-seconds.json'),timings)
    print('RIG01 done',len(timings),statistics.mean(timings.values()))
