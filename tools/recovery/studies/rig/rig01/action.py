"""One Blender armature, one action. Positive Y is forward, wearer R is +X."""
import bpy, math
from math import radians as rad, sin, cos, pi
from mathutils import Vector, Euler, Matrix
SIDES=[('R',1),('L',-1)]
DIR=['NE','E','SE','SW','W','NW']
YAW=[150,90,30,-30,-90,-150]
ACTION='01  /  Relaxed stance + stride'
FRAMES=[1]+list(range(5,37,4))
def setup(scene,config,collection):
    a=config['body']
    h=a['hip'];w=a['span'];ch=h+a['chest'];should=a['shoulder']
    bone_data=bpy.data.armatures.new('Courier · skeleton')
    rig=bpy.data.objects.new('01  ·  Courier',bone_data)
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
    rig['help']='1 neutral | 5:4:33 walk | 37 loop closure. Rotate ground or the armature for bearings. Both collections use these bones.'
    rig['footfall_source']='field.advance R at 160 ms, L at 480 ms in a 640 ms cycle'
    key_action(scene,rig,config)
    return rig

def sole(j,s,cfg):
    # Each leg follows the same local curve, half a cycle apart. A pivot
    # remains fixed in the advancing ground frame through heel and toe rolls.
    w=cfg['walk'];a=cfg['body'];ankle=a['ankle'];roll=rad(w['roll'][j])
    stride=84*202/148/cfg['camera']['ppm']
    x=s*w['width']
    if j<=4:
        pivot=w['heel'] if j==0 else w['toe']
        y=w['heelReach']-stride*j/4 + pivot*(1-cos(roll))-ankle*sin(roll)
        z=ankle*cos(roll)-pivot*sin(roll)
    else:
        y=w['swingY'][j-5];z=w['swingZ'][j-5]
        x+=s*.016*sin(pi*(j-4)/4)
    return (x,y,z),roll

def key_action(scene,rig,cfg):
    a=cfg['body'];n=cfg['neutral'];w=cfg['walk'];bones=rig.pose.bones
    def setrot(name,x=0,y=0,z=0):
        b=bones[name];b.rotation_euler=tuple(map(rad,(x,y,z)))
        b.keyframe_insert('rotation_euler',frame=frame,group=name)
    def place(name,p):
        b=bones[name]
        b.location=b.bone.matrix_local.to_3x3().inverted()@(Vector(p)-b.bone.head_local)
        b.keyframe_insert('location',frame=frame,group=name)
    for idx,frame in enumerate(FRAMES+[37]):
        idle=idx==0;i=(idx-1)%8
        # Exposures 3 and 7 are contacts. Shoulder counter-rotation leads the hands.
        step=0 if idle else sin(pi*i/4)
        sway=0 if idle else -cos(pi*i/4)*w['sway']
        yaw=w['yaw']*step;twist=-w['twist']*step
        drop=0 if idle else w['drop'][(i+2)%4]
        lean=n['lean'] if idle else w['lean']
        place('pelvis',(sway,0,a['hip']-drop));setrot('pelvis',0,yaw)
        setrot('torso',-lean,twist-yaw,1.4*step)
        setrot('neck',2 if idle else 2.5,-twist*.42)
        setrot('head',-.7,-twist*.42,-.8*step)
        for side,s in SIDES:
            def tag(b):return b+'.'+side
            j=(i+(6 if side=='R' else 2))%8
            if idle:
                p=(s*n['spread'],s*n['stagger']+n['footAdvance'],a['ankle']);roll=0
                out=n['armOut'];swing=-n['armBack'];flex=n['elbow']
            else:
                p,roll=sole(j,s,cfg)
                out=w['armOut']+1.8*abs(step)
                swing=-w['armBack']-s*step*w['swing']
                flex=w['elbow']+6*max(0,-s*step)+3*max(0,s*step)
            place(tag('IK'),p);setrot(tag('IK'),math.degrees(roll),0,-s*n['turnout'] if idle else 0)
            place(tag('pole'),(s*(n.get('pole',.50) if idle else .186),.92,.53))
            setrot(tag('toe'),0)
            setrot(tag('clavicle'),0,0,0)
            setrot(tag('arm'),swing,0,-s*out);setrot(tag('forearm'),flex,s*3,s*(10 if idle else 6.5))
            setrot(tag('hand'),-4,s*2,s*4)
            # Clearance follows the same arm swing at much lower amplitude.
            setrot(tag('plate'),.17*swing,-s*(1+.17*(out-12)),0)
    # Subkeys describe only the constrained roll between the eight poses.
    # Follow the same planted point at the 50 Hz scene rate. No extra cells.
    stride=84*202/148/cfg['camera']['ppm']
    for side,s in SIDES:
        for frame in range(5,37):
            j=((frame-5)+(24 if side=='R' else 8))%32/4
            if j>=4 or j.is_integer():continue
            i=int(j);u=j-i
            # Ease the roll onto a flat foot, then accelerate into toe-off.
            if i==0:angle=w['roll'][0]*(1-u)**2
            elif i==1:angle=0
            elif i==2:angle=w['roll'][3]*u*u
            else:angle=w['roll'][3]-20*u-4*u*u
            r=rad(angle);pivot=w['heel'] if j<1 else w['toe']
            y=w['heelReach']-stride*j/4+pivot*(1-cos(r))-a['ankle']*sin(r)
            z=a['ankle']*cos(r)-pivot*sin(r)
            place('IK.'+side,(s*w['width'],y,z));setrot('IK.'+side,angle,0,0)
    ac=rig.animation_data.action;ac.name=ACTION
    for fc in ac.fcurves:
        for key in fc.keyframe_points:
            key.interpolation='CONSTANT' if key.co.x==1 else 'BEZIER'
            key.handle_left_type=key.handle_right_type='AUTO_CLAMPED'
        # Periodic end tangents: the first cycle key and its duplicate
        # have the same incoming and outgoing tangent.
        keys=fc.keyframe_points
        if keys[1].co.x==5 and keys[-1].co.x==37:
            a0,a1,a2=keys[-2],keys[1],keys[2]
            dx0=37-a0.co.x;dx2=a2.co.x-5
            m=(a2.co.y-a0.co.y)/(dx0+dx2)
            if (a2.co.y-a1.co.y)*(a1.co.y-a0.co.y)<=0:m=0
            for key in (a1,keys[-1]):
                key.handle_left_type=key.handle_right_type='FREE'
                key.handle_left=(key.co.x-dx0/3,key.co.y-dx0*m/3)
                key.handle_right=(key.co.x+dx2/3,key.co.y+dx2*m/3)
        fc.update()
    for name,frame in [('Neutral',1),('Cycle IN',5),('stepAlt · R',13),('step · L',29),('Cycle OUT',37)]:
        ac.pose_markers.new(name).frame=frame
        scene.timeline_markers.new(name,frame=frame)
    scene.render.fps=50;scene.render.fps_base=1
    scene.frame_start=1;scene.frame_end=36
    scene.frame_preview_start=5;scene.frame_preview_end=36;scene.use_preview_range=True
    scene.frame_set(5)
