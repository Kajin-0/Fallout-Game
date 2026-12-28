"""One Blender armature, one action. Positive Y is forward, wearer R is +X."""
import bpy, math
from math import radians as rad, sin, cos, pi
from mathutils import Vector, Euler, Matrix
import gait
SIDES=[('R',1),('L',-1)]
DIR=['NE','E','SE','SW','W','NW']
YAW=[150,90,30,-30,-90,-150]
ACTION='02  /  Pump 07 · shared step'
FRAMES=[1]+list(range(5,37,4))
def setup(scene,config,collection):
    a=config['body']
    h=a['hip'];w=a['span'];ch=h+a['chest'];should=a['shoulder']
    bone_data=bpy.data.armatures.new('Courier · skeleton')
    rig=bpy.data.objects.new('02  ·  Courier',bone_data)
    collection.objects.link(rig)
    rig.show_in_front=True;bone_data.display_type='OCTAHEDRAL'
    bpy.context.view_layer.objects.active=rig;rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(name,head,tail,parent=None,connect=False,skin=True):
        b=bone_data.edit_bones.new(name);b.head=head;b.tail=tail
        if parent:
            b.parent=bone_data.edit_bones[parent];b.use_connect=connect
        b.use_deform=skin
        if head[2]>tail[2]:b.align_roll((0,1,0))
        elif tail[2]>head[2]:b.align_roll((0,-1,0))
        else:b.align_roll((0,0,1))
    bone('ground',(0,0,0),(0,.4,0),skin=False)
    bone('pelvis',(0,0,h),(0,0,h+.080),'ground')
    bone('torso',(0,0,h+.080),(0,0,ch),'pelvis',True)
    bone('neck',(0,0,ch),(0,0,h+a['head']),'torso',True)
    bone('head',(0,0,h+a['head']),(0,0,h+a['head']+.24),'neck',True)
    for side,s in SIDES:
        def limb(name,head,tail,par=None,*args):
            bone(name+'.'+side,head,tail,par if par in ('ground','torso','pelvis',None) else par+'.'+side,*args)
        x=s*should
        limb('clavicle',(0,0,ch),(x,0,ch),'torso',True)
        limb('arm',(x,0,ch),(x,0,ch-a['arm']),'clavicle',True)
        z=ch-a['arm']
        limb('forearm',(x,0,z),(x,0,z-a['fore']),'arm',True)
        limb('hand',(x,0,z-a['fore']),(x,0,z-a['fore']-.147),'forearm',True)
        x=s*w;k=h-a['thigh'];f=k-a['shin']
        limb('thigh',(x,0,h),(x,0,k),'pelvis')
        limb('shin',(x,0,k),(x,0,f),'thigh',True)
        limb('foot',(x,0,f),(x,.158,f),'shin',True)
        limb('toe',(x,.158,f),(x,.224,f),'foot',True)
        limb('IK',(x,0,f),(x,.23,f),'ground',False,False)
        limb('pole',(x,.86,k),(x,1.02,k),'ground',False,False)
        limb('plate',(s*config['armor']['shellX'],0,ch),(s*config['armor']['shellX'],.16,ch),'clavicle')
    bpy.ops.object.mode_set(mode='OBJECT')
    groups={key:bone_data.collections.new(key) for key in ['Body','Leg IK','Plate clearance']}
    bs=rig.pose.bones
    for b in bs:
        b.rotation_mode='XYZ';b.lock_scale=(True,True,True)
        if b.name.startswith(('IK','pole')):group='Leg IK'
        elif b.name.startswith('plate'):group='Plate clearance'
        else:group='Body'
        groups[group].assign(b.bone)
        b.bone.color.palette={'Leg IK':'THEME03','Body':'THEME04','Plate clearance':'THEME09'}[group]
    def limit(name,xyz):
        c=bs[name].constraints.new('LIMIT_ROTATION');c.owner_space='LOCAL';c.use_transform_limit=True
        for axis,(lo,hi) in zip('xyz',xyz):
            setattr(c,'use_limit_'+axis,True)
            setattr(c,'min_'+axis,rad(lo));setattr(c,'max_'+axis,rad(hi))
    for side,s in SIDES:
        def p(n):return n+'.'+side
        leg=bs[p('shin')];upper=bs[p('thigh')]
        for b in (leg,upper):
            b.ik_stretch=0
            b.rotation_euler.x=rad(-14 if b==leg else 7)
        leg.lock_ik_y=True;leg.lock_ik_z=True
        leg.use_ik_limit_x=True;leg.ik_min_x=rad(-148);leg.ik_max_x=rad(-.5)
        upper.use_ik_limit_x=True;upper.ik_min_x=rad(-66);upper.ik_max_x=rad(127)
        k=leg.constraints.new('IK');k.name='Plant / knee pole'
        k.target=rig;k.subtarget=p('IK');k.pole_target=rig;k.pole_subtarget=p('pole')
        k.pole_angle=pi/2;k.chain_count=2;k.iterations=140;k.use_stretch=False
        o=bs[p('foot')].constraints.new('COPY_ROTATION')
        o.name='Sole roll';o.target=rig;o.subtarget=p('IK');o.owner_space=o.target_space='POSE'
        limit(p('arm'),[(-92,125),(-85,85),(-72,72)])
        limit(p('forearm'),[(0,146),(-80,80),(-12,12)])
        limit(p('hand'),[(-45,56),(-35,35),(-30,30)])
        limit(p('toe'),[(-25,46),(-5,5),(-5,5)])
    limit('torso',[(-46,36),(-52,52),(-25,25)])
    rig['sole_plane_m']=0.0
    rig['help']='1 neutral | 5:0.5:36.5 walk | 37 loop closure. Rotate ground or the armature for bearings. Both collections use these bones.'
    rig['footfall_source']='field.advance R at 160 ms, L at 480 ms in a 640 ms cycle'
    if collection.name.startswith('01'):key_action(scene,rig,config)
    return rig

def channels(cfg,q):
    n=cfg['neutral'];a=cfg['body'];w=cfg['walk']
    loc={'pelvis':q['pelvis']};amp=q['amp'];step=q['step'];twist=q['twist'];py=q['py']
    rot={'pelvis':(0,py,0),'torso':(-q['lean'],twist-py,1.4*step),
         'neck':(2+.5*amp,-twist*.42,0),'head':(-.7,-twist*.42,-.8*step)}
    for side,s in SIDES:
        def tag(b):return b+'.'+side
        x,y,z,r,dy=q['feet'][s]
        loc[tag('IK')]=(x,y,z);rot[tag('IK')]=(r,0,dy)
        # Follow the planted foot direction partway while the pelvis changes
        # direction. The pole stays forward of the same hip at the pass.
        loc[tag('pole')]=gait.pole(cfg,q,s)
        u=q['arms'][s]
        out=u['armOut'];swing=u['swing'];elbow=u['bend']
        rot[tag('toe')]=(0,0,0);rot[tag('clavicle')]=(0,0,u['clav'])
        rot[tag('arm')]=(swing,0,-s*out);rot[tag('forearm')]=(elbow,s*3,s*(10-3.5*amp))
        rot[tag('hand')]=(-4,s*2,s*4)
        rot[tag('plate')]=(.17*swing,-s*(1+.17*(out-12)),0)
    return loc,rot

def push(rig,cfg,q,key=None,original=None):
    """Corrections to the *evaluated* action leave the user's key edits intact."""
    baseLoc,baseRot=channels(cfg,original) if original else ({},{})
    loc,rot=channels(cfg,q);bones=rig.pose.bones
    for name,p in loc.items():
        b=bones[name];inv=b.bone.matrix_local.to_3x3().inverted()
        if original:b.location+=inv@(Vector(p)-Vector(baseLoc[name]))
        else:b.location=inv@(Vector(p)-b.bone.head_local)
        if key is not None:b.keyframe_insert('location',frame=key,group=name)
    for name,v in rot.items():
        b=bones[name]
        if original:b.rotation_euler=tuple(float(v0+rad(v1-v2)) for v0,v1,v2 in zip(b.rotation_euler,v,baseRot[name]))
        else:b.rotation_euler=tuple(map(rad,v))
        if key is not None:b.keyframe_insert('rotation_euler',frame=key,group=name)
    if key is None:rig.rotation_euler.z=rad(q['yaw'])

def reference(c):
    # The step has the same keys and markers for both costumes. Directional
    # IK and contact adapters operate downstream of this one action.
    out=[gait.solve(c,1,1,0,0,148,'idle')]
    for i in (0,1):out+=gait.track(c,1,1,i)[:-1]
    return out
def key_action(scene,rig,c):
    poses=reference(c)
    push(rig,c,poses[0],1)
    for k,p in enumerate(poses[1:]+[poses[1]]):
        push(rig,c,p,5+k*.5)
    ac=rig.animation_data.action
    ac.name=ACTION
    for fc in ac.fcurves:
        keys=fc.keyframe_points
        for k in keys:
            k.interpolation='CONSTANT' if k.co.x<2 else 'BEZIER'
            k.handle_left_type=k.handle_right_type='AUTO_CLAMPED'
        if len(keys)>3:
            a0,a1,a2=keys[-2],keys[1],keys[2]
            m=a2.co.y-a0.co.y
            if (a2.co.y-a1.co.y)*(a1.co.y-a0.co.y)<=0:m=0
            for p in (a1,keys[-1]):
                p.handle_left_type=p.handle_right_type='FREE'
                p.handle_left=(p.co.x-1/6,p.co.y-m/6)
                p.handle_right=(p.co.x+1/6,p.co.y+m/6)
        fc.update()
    for name,frame in [('Neutral',1),('Cycle IN',5),('stepAlt · R',13),('step · L',29),('Cycle OUT',37)]:
        ac.pose_markers.new(name).frame=frame
        scene.timeline_markers.new(name,frame=frame)
    scene.render.fps=50;scene.render.fps_base=1
    scene.frame_start=1;scene.frame_end=36
    scene.frame_preview_start=5;scene.frame_preview_end=36;scene.use_preview_range=True
    scene.frame_set(5)
