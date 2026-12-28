"""Wearable geometry in rest space. Unified texture coordinates stay on the mesh."""
from math import sin,cos,pi,tau,radians,exp,sqrt,copysign
from mathutils import Vector,Matrix
import bpy,random,math
from action import SIDES

def paint(name,color,metal=.0,rough=.53,grain=0,weather=False):
    m=bpy.data.materials.new(name);m.use_nodes=True
    bs=m.node_tree.nodes['Principled BSDF']
    m.diffuse_color=(*color,1)
    bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
    if grain:
        n=m.node_tree.nodes;wire=m.node_tree.links.new
        tc=n.new('ShaderNodeTexCoord');tc.location=(-1100,200)
        noise=n.new('ShaderNodeTexNoise');noise.location=(-850,200)
        noise.inputs['Scale'].default_value=grain;noise.inputs['Detail'].default_value=4
        wire(tc.outputs['Generated'],noise.inputs['Vector'])
        grad=n.new('ShaderNodeValToRGB');grad.location=(-550,270)
        for elem,w,v in zip(grad.color_ramp.elements,(.2,.8),(.58,1.36)):
            elem.position=w;elem.color=(*[c*v for c in color],1)
        wire(noise.outputs['Fac'],grad.inputs['Fac']);wire(grad.outputs[0],bs.inputs['Base Color'])
        bump=n.new('ShaderNodeBump');bump.location=(-375,-20)
        bump.inputs['Strength'].default_value=.19 if metal>.2 else .13
        bump.inputs['Distance'].default_value=.0017 if metal>.2 else .0011
        wire(noise.outputs['Fac'],bump.inputs['Height']);wire(bump.outputs[0],bs.inputs['Normal'])
        if weather:
            # Pigment chips follow convex casting edges, with roughness from
            # the same rest-coordinate noise. No frame-dependent screen grain.
            profile=n.new('ShaderNodeMapRange');profile.location=(-590,-220)
            profile.inputs[3].default_value=rough-.082
            profile.inputs[4].default_value=rough+.093
            wire(noise.outputs['Fac'],profile.inputs[0]);wire(profile.outputs[0],bs.inputs['Roughness'])
            if metal>.6 and ('olive' in name or 'dark' in name):
                geo=n.new('ShaderNodeNewGeometry');geo.location=(-1080,590)
                wear=n.new('ShaderNodeMapRange');wear.location=(-775,590)
                for i,v in enumerate([.504,.591,0,.52]):wear.inputs[i+1].default_value=v
                wire(geo.outputs['Pointiness'],wear.inputs[0])
                mix=n.new('ShaderNodeMixRGB');mix.location=(-350,475)
                mix.inputs[2].default_value=(.384,.352,.284,1)
                wire(wear.outputs[0],mix.inputs[0]);wire(grad.outputs[0],mix.inputs[1]);wire(mix.outputs[0],bs.inputs['Base Color'])
    return m

def materials(look,weather=False):
    entries={
    'armor':dict(olive=((.151,.17,.121),.76,.318,32),steel=((.294,.294,.275),.85,.303,47),
        edge=((.52,.51,.48),.9,.234,18),dark=((.089,.095,.077),.78,.335,31),
        black=((.009,.011,.010),.28,.45),rubber=((.03,.03,.021),.16,.57,26),
        brass=((.11,.086,.054),.77,.35,23),leather=((.086,.022,.015),.24,.54,25),
        glass=((.003,.006,.008),.31,.126)),
    'blue':dict(indigo=((.020,.042,.101),.045,.57,55),cobalt=((.023,.048,.109),.04,.54,86),
        seam=((.078,.129,.226),.03,.55,60),navy=((.011,.021,.053),.04,.565,34),
        shadow=((.015,.026,.046),.056,.65),yellow=((.72,.426,.07),.135,.48,61),
        welt=((.915,.58,.131),.19,.43,40),zip=((.185,.071,.012),.22,.45),
        leather=((.047,.041,.030),.16,.39,44),heel=((.013,.014,.012),.065,.565),
        edge=((.098,.09,.065),.25,.405,27),skin=((.50,.214,.116),.0,.52,38),
        hair=((.039,.023,.014),.08,.53,23),lock=((.075,.044,.023),.11,.545),
        beard=((.263,.116,.064),.03,.59,44),brow=((.029,.015,.009),.025,.6),
        lip=((.223,.063,.036),.005,.515),lid=((.222,.088,.048),0,.56),
        eye=((.205,.137,.096),0,.56),stud=((.50,.42,.265),.865,.253))}
    if weather:
        entries['armor'].update(olive=((.134,.144,.091),.785,.341,22),
          steel=((.29,.292,.283),.888,.274,37),black=((.004,.005,.004),.16,.54),
          dark=((.071,.076,.057),.747,.307,30),leather=((.063,.016,.009),.19,.49,19),
          rubber=((.019,.02,.014),.20,.57,22),glass=((.0015,.0032,.004),.17,.17),
          brass=((.148,.115,.061),.73,.38,19))
        entries['blue'].update(indigo=((.016,.030,.080),.01,.69,43),cobalt=((.018,.039,.091),.0,.611,57),
          navy=((.009,.015,.038),.01,.65,43),leather=((.041,.032,.022),.15,.45,34),
          seam=((.056,.104,.182),.02,.54,45),skin=((.456,.178,.083),0,.54,33),
          hair=((.024,.013,.008),.02,.55,18),yellow=((.62,.345,.037),.09,.55,42))
    return {k:paint(('T-51b / ' if look=='armor' else '13 / ')+k,*args,weather=weather) for k,args in entries[look].items()}

def scene_setup(scene,cfg,col):
    cam=bpy.data.cameras.new('Sprite gate · ortho')
    obj=bpy.data.objects.new('Yard projection',cam);col.objects.link(obj)
    scene.camera=obj;cam.type='ORTHO'
    c=cfg['camera'];cam.ortho_scale=320/c['ppm'];p=radians(c['pitch'])
    focus=Vector((0,0,(c['floorY']-136)/(c['ppm']*cos(p))))
    obj.location=focus+Vector((0,10*cos(p),10*sin(p)))
    obj.rotation_euler=(focus-obj.location).to_track_quat('-Z','Y').to_euler()
    light=cfg['lighting'];world=scene.world=bpy.data.worlds.new('Neutral bounce')
    world.color=tuple(light['world']*v for v in (.955,1,1.09))
    def area(name,pos,energy,size,rgb):
        data=bpy.data.lights.new(name,'AREA');data.shape='DISK';data.energy=light[energy];data.size=size;data.color=rgb
        ob=bpy.data.objects.new(name,data);col.objects.link(ob)
        ob.location=pos;ob.rotation_euler=(Vector((0,0,1.2))-ob.location).to_track_quat('-Z','Y').to_euler()
    area('Canopy | key',(2.8,2.35,4.45),'key',light.get('size',2.10),(1,.949,.867))
    area('East wall | fill',(-3,2.1,3.3),'fill',3.5,(.755,.851,1))
    area('West wall | separation',(-1.55,-2.8,4.3),'rear',1.65,(1,.914,.742))
    area('Pipe glint | narrow',(2.6,-2,1.15),'rim',1.45,(.811,.891,1))
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU';scene.cycles.max_bounces=3
    scene.cycles.diffuse_bounces=1;scene.cycles.glossy_bounces=2
    scene.cycles.use_adaptive_sampling=False;scene.cycles.use_denoising=False
    scene.cycles.sample_clamp_direct=light.get('clamp',0)
    scene.cycles.sample_clamp_indirect=1.95;scene.cycles.samples=24
    scene.cycles.seed=14;scene.cycles.use_animated_seed=False
    scene.render.film_transparent=True;scene.render.use_persistent_data=True
    scene.render.threads_mode='FIXED';scene.render.threads=4
    # Add only lower-film padding for a far travelling heel. Same camera
    # centre, 104 px/m, screen coordinates, 22.5 degree elevation and pivot.
    width,height=c['tile']
    scene.render.resolution_x=width;scene.render.resolution_y=height;scene.render.resolution_percentage=100
    cam.shift_y=(272-height)/(2*width)
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
    scene.view_settings.view_transform='AgX';scene.view_settings.look=light.get('look','AgX - Medium High Contrast')
    scene.render.filepath='//frames/'

def bind(obj,rig,weights):
    """Coordinate-preserving rigid binding or continuous two-bone skin."""
    obj.parent=rig;obj.matrix_parent_inverse=Matrix.Identity(4);obj.matrix_basis=Matrix.Identity(4)
    if isinstance(weights,str):
        obj.vertex_groups.new(name=weights).add(list(range(len(obj.data.vertices))),1,'REPLACE')
    else:
        groups={}
        for v in obj.data.vertices:
            w=weights(v.co)
            for bone,value in w.items():
                if value<=0:continue
                if bone not in groups:groups[bone]=obj.vertex_groups.new(name=bone)
                groups[bone].add([v.index],value,'REPLACE')
    mod=obj.modifiers.new('Courier · deformation','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=True
    return obj

def blend(a,b,v):
    t=max(0,min(1,v));t=t*t*(3-2*t);return {a:1-t,b:t}

def armor(rig,cfg,col):
    """Reuse the project's castings, with rest dimensions set once at binding."""
    import legs,arms,helmet,torso
    if cfg['armor'].get('remodel'):
        import headgear as helmet, arms02 as arms
    mat=materials('armor',cfg.get('weather',False));a=cfg['body'];fit=cfg['armor'];holders={}
    def place(bone,scale,off=(0,0,0),skin=None):
        e=bpy.data.objects.new('Mount · '+bone,None);col.objects.link(e)
        holders[e]=(bone,Vector(scale),Vector(off),skin);return e
    torso.build(place('torso',fit['torsoScale']),place('pelvis',fit['hipScale']),mat)
    helmet.build(place('head',(fit['headScale'],)*3,(0,fit['helmetForward'],0)),mat)
    for side,s in SIDES:
        def tag(b):return b+'.'+side
        leg,calf=fit['cuissard'],fit['greave'];boot=fit['bootScale'];pad=fit['armClearance']*s
        legs.build(place(tag('thigh'),(leg,leg,a['thigh']/.40),(s*.021,0,0)),
                   place(tag('shin'),(calf,calf,a['shin']/.395),(s*fit['shoeOut'],0,0)),
                   place(tag('foot'),(*boot,a['ankle']/.145),(s*fit['shoeOut'],0,0)),s,mat)
        arms.build(place(tag('arm'),(1.07,1.085,a['arm']/.354),(pad,0,0)),
                   place(tag('forearm'),(1.045,1.045,a['fore']/.314),(pad*.76,0,0)),
                   place(tag('hand'),(1.02,1,1),(pad*.6,0,0)),
                   place(tag('plate'),fit['shellRadius'],(0,0,fit['shellHeight'])),s,mat)
    for obj in list(col.objects):
        if obj.type!='MESH':continue
        bone,sc,off,skin=holders[obj.parent];origin=rig.data.bones[bone].head_local
        for v in obj.data.vertices:v.co=origin+off+Vector(tuple(x*y for x,y in zip(v.co,sc)))
        if fit.get('relief') and bone.startswith('thigh.'):
            # Scallop the inside of each rigid shell below the socket. Keep
            # the outer profile, leaving the paired legs room to articulate.
            sign=1 if bone.endswith('R') else -1
            for v in obj.data.vertices:
                d=(v.co-origin);u=d.x*sign
                if d.y<-.064 and 'Cuissard' in obj.name:
                    # Cut away the seat-facing quadrant under the hinge.
                    relief=fit.get('seatRelief',0)*exp(-((d.z+.131)/.145)**2)
                    v.co.y+=(-d.y-.064)*relief
                if u<-.031:
                    t=min(1,max(0,(-d.z-.16)/.24))
                    v.co.x+=sign*(-.031-u)*(.58-.37*t)
        # Curve the tread edges up beyond the shared heel and toe pivots.
        # A rest-space bevel keeps both boots clear of the plane during roll.
        if fit.get('relief') and bone.startswith('hand.'):
            for v in obj.data.vertices:v.co.x+=.012 if bone.endswith('R') else -.012
        if bone.startswith('foot.'):
            for v in obj.data.vertices:
                y=v.co.y
                rise=max(0,(y-cfg['walk']['toe'])*1.58,(cfg['walk']['heel']-y)*.64)
                if rise:v.co.z+=rise
        obj.data.update()
        if obj.name.startswith(('R.','L.')):
            side=obj.name[0]
            if 'Toe plate' in obj.name:bone='toe.'+side
            if 'Knee gasket' in obj.name or 'Knee joint' in obj.name:
                skin=lambda co:blend('shin.'+side,'thigh.'+side,.5+(co.z-origin.z)/.155)
            elif 'Arm bellows' in obj.name:
                skin=lambda co:blend('forearm.'+side,'arm.'+side,.5+(co.z-origin.z+a['arm'])/.13)
            elif 'Wrist seal' in obj.name:
                skin=lambda co:blend('hand.'+side,'forearm.'+side,.5+(co.z-origin.z)/.085)
            elif fit.get('relief') and any(b in obj.name for b in ('Cuissard','Hip welt','Hip seal')):
                # Keep the upper socket on the belt, with a short moving
                # transition to the rigid lower casting during crossed steps.
                z0=a['hip']
                skin=lambda co:blend('thigh.'+side,'pelvis',(co.z-z0+.181)/.143)
            elif 'Hip seal' in obj.name:
                skin=lambda co:blend('thigh.'+side,'pelvis',.5+(co.z-origin.z)/.135)
            if 'Cuissard' in obj.name:obj.data.materials[0]=mat['steel']
            if fit.get('remodel'):
                if 'Biceps' in obj.name:obj.data.materials[0]=mat['steel']
                if 'Finger hinge' in obj.name:obj.data.materials[0]=mat['brass']
                if 'Instep' in obj.name:obj.data.materials[0]=mat['dark']
                if 'Boot liner' in obj.name:obj.data.materials[0]=mat['black']
        bind(obj,rig,skin or bone)
    for e in holders:bpy.data.objects.remove(e,do_unlink=True)
    # A rolled under-skirt closes the gap between the pauldron and upper arm.
    t=Tailor(rig,col,mat)
    for side,s in SIDES:
        parent='arm.'+side
        origin=rig.data.bones[parent].head_local+Vector((s*fit['armClearance'],0,0))
        t.loft('Bell lip '+side,[(-.112,.110,.112),(-.104,.128,.124),(-.094,.137,.131),
            (-.084,.141,.138),(-.057,.141,.135),(-.024,.137,.136),(.039,.133,.132),(.083,.109,.105)],
            ['dark','steel','olive','olive','olive','olive','dark'],parent,origin,power=.89,
            warp=lambda p,u,j:(p[0],p[1],p[2]+.018*cos(u)*s))
    if fit.get('remodel'):
        # Rings interlock with the plated pelvis. Narrow at the waist,
        # extending the bellows into the underside of the breastplate.
        for i in range(3):
            h=.186+i*.022;r=.206+.005*i
            t.loft('Compression seal '+str(i),[(h,r-.007,.155),(h+.004,r,.162),
                    (h+.015,r,.162),(h+.02,r-.008,.159)],['black','dark','black'],
                    lambda p:blend('pelvis','torso',(p.z-a['hip']-.18)/.108),(0,0,a['hip']),.92)
        for s,side in [(1,'R'),(-1,'L')]:
            origin=rig.data.bones['foot.'+side].head_local+Vector((s*fit['shoeOut'],0,0))
            t.loft('Heel welt '+side,[(-.103,.108,.092,-.003),(-.1,.121,.101,-.004),
                (-.095,.121,.101,-.004),(-.091,.111,.095,-.003)],['black','dark','rubber'],'foot.'+side,origin,.6)
    # A raised bevel at the back service spindle.
    t.loft('Rear service collar',[(-.233,.038,.038),(-.23,.043,.043),(-.218,.043,.043),(-.21,.038,.038)],
            ['dark','edge','steel'],'torso',(0,0,a['hip']+.08+.454*fit['torsoScale'][2]),axis='Y')
    if fit.get('remodel'):
        for i in range(8):
            u=(i+.5)*pi/4
            t.ball('Vent bolt '+str(i),(.088*cos(u),-.220,a['hip']+.08+.454*fit['torsoScale'][2]+.079*sin(u)),(.006,.006,.006),'dark','torso',8,5)
    t.loft('Service core',[(-.236,.02,.02),(-.232,.026,.026),(-.22,.026,.026)],['steel','dark'],
           'torso',(0,0,a['hip']+.08+.454*fit['torsoScale'][2]),axis='Y',n=8)

class Tailor:
    def __init__(self,rig,col,mat=None):
        self.rig=rig;self.col=col;self.mat=mat or materials('blue')
    def mesh(self,name,verts,faces,color,skin,smooth=True):
        mesh=bpy.data.meshes.new(('13 · ' if 'skin' in self.mat else 'T-51b · ')+name);mesh.from_pydata(verts,[],faces)
        slots={}
        for p in mesh.polygons:
            m=color[p.index] if isinstance(color,list) else color
            if m not in slots:slots[m]=len(slots);mesh.materials.append(self.mat[m])
            p.material_index=slots[m];p.use_smooth=smooth and len(p.vertices)<=4
        mesh.update()
        ob=bpy.data.objects.new(mesh.name,mesh);self.col.objects.link(ob)
        return bind(ob,self.rig,skin)
    def loft(self,name,rows,color,skin,center=(0,0,0),power=1,n=32,warp=None,axis='Z'):
        # Rows are ordered bottom up (z, x radius, y radius, y bias, x bias).
        verts=[];faces=[];colors=[]
        def arc(v):return copysign(abs(v)**power,v)
        for j,row in enumerate(rows):
            z,r,t,dy,dx=(*row,0,0)[:5]
            for i in range(n):
                ang=tau*i/n;u=arc(cos(ang))*r+dx;v=arc(sin(ang))*t+dy
                p=(u,v,z) if axis=='Z' else (u,z,-v)
                if warp:p=warp(p,ang,j)
                verts.append(Vector(center)+Vector(p))
                if j:
                    a=(j-1)*n+i;b=(j-1)*n+(i+1)%n
                    faces.append((a,b,b+n,a+n))
                    colors.append(color[j-1] if isinstance(color,list) else color)
        faces.extend((list(reversed(range(n))),list(range(len(verts)-n,len(verts)))))
        return self.mesh(name,verts,faces,colors+[colors[0],colors[-1]],skin)
    def ball(self,name,center,r,color,bone,n=18,k=10):
        rows=[]
        for j in range(k+1):
            a=pi*(j/k-.5)
            rows.append((sin(a)*r[2],max(.0001,cos(a)*r[0]),max(.0001,cos(a)*r[1])))
        return self.loft(name,rows,color,bone,center,n=n)
    def seam_cord(self,name,surface,points,r,color,bone,n=8):
        # Place every stitch on the actual tailoring mesh. The dressing is
        # evaluated with the same skin as the fabric, even in the turn.
        from mathutils.bvhtree import BVHTree
        mesh=surface.data
        tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
        ps=[]
        for a,b in zip(points,points[1:]):
            seg=max(1,math.ceil((Vector(a)-Vector(b)).length/.012))
            ps.extend(Vector(a).lerp(Vector(b),i/seg) for i in range(seg))
        ps.append(Vector(points[-1]))
        result=[]
        for v in ps:
            t,normal,face,distance=tree.find_nearest(v)
            if result and (t-result[-1]).length<.0003:continue
            result.append(t)
        self.cord(name,result,r,color,bone,n)
    def cord(self,name,points,r,color,bone,n=8):
        ps=[Vector(p) for p in points];verts=[];faces=[]
        vec=None
        for j,p in enumerate(ps):
            d=(ps[min(j+1,len(ps)-1)]-ps[max(0,j-1)]).normalized()
            if vec is None:vec=d.orthogonal().normalized()
            else:vec=(vec-d*vec.dot(d)).normalized()
            alt=d.cross(vec);width=r[j] if isinstance(r,list) else r
            for i in range(n):
                ang=tau*i/n;verts.append(p+(vec*cos(ang)+alt*sin(ang))*width)
                if j:
                    a=(j-1)*n+i;b=(j-1)*n+(i+1)%n;faces.append((a,b,b+n,a+n))
        faces.extend((list(reversed(range(n))),list(range(len(verts)-n,len(verts)))))
        return self.mesh(name,verts,faces,color,bone)

def blue(rig,cfg,col):
    t=Tailor(rig,col,materials('blue',cfg.get('weather',False)));a=cfg['body'];fit=cfg['blue'];hip=a['hip'];ch=hip+a['chest']
    wide=fit['width'];tailored=fit.get('tailored',False)
    def body(co):return blend('pelvis','torso',(co.z-hip-.06)/.19)
    # Continuous ribcage and seat, pulled in at the belt. Soft asymmetric folds
    # are mesh detail on the cloth, independent of the viewing bearing.
    rows=[
        (-.121,.044,.047),(-.112,.094,.079),(-.093,.148,.108,-.006),(-.053,.171,.126,-.009),
        (-.026,.176,.13,-.009),(.010,.172,.124,-.003),(.053,.168,.116),(.10,.164,.112),
        (.128,.173,.12),(.137,.187,.124),(.151,.174,.121),(.17,.176,.12),
        (.207,.183,.119),(.259,.185,.129),(.308,.198,.138),(.354,.216,.146),
        (.412,.232,.15,.002),(.462,.244,.145),(.497,.254,.138),(.526,.26,.128),
        (.545,.254,.119),(.563,.226,.107),(.584,.168,.096),(.606,.103,.086),(.61,.079,.071)]
    def torso_warp(p,u,j):
        x,y,z=p
        fold=sin(4*u+z*58)+.64*sin(7*u-z*91)+.3*sin(12*u+z*21)
        v=exp(-((z-.19)/.088)**2)+.38*exp(-((z+.015)/.085)**2)
        if .03<z<.117:v=0
        if tailored:
            v*=1.23
            # Woven cloth folds over the belt. Keep the seams on the same surface.
            fold+=.55*sin(2*u+z*14)*cos(84*z+2.7*sin(3*u))
            y+=.003*v*fold*min(1,abs(x)/.07)
            x*=1-.022*exp(-((z-.17)/.09)**2)
        x=x*wide*(1+v*.027*fold)
        y=y*(1+v*.041*fold)+max(0,sin(u))*.009*exp(-((z-.46)/.086)**2)*(1-exp(-(x/.035)**2))
        return (x,y,z+v*.004*cos(3*u+z*40))
    jacket=t.loft('Coverall · seat and chest',rows,['indigo']*8+['cobalt']*16,body,(0,0,hip),.93,56,torso_warp)
    def shell(x,z,front=True):
        for i,b in enumerate(rows[1:]):
            q=rows[i]
            if z<=b[0]:break
        u=max(0,min(1,(z-q[0])/(b[0]-q[0])))
        r=(q[1]+u*(b[1]-q[1]))*wide
        ang=math.acos(copysign(min(.999,abs(x/r)**(1/.93)),x))
        if not front:ang=-ang
        def at(row):
            return torso_warp((x,(row[3] if len(row)>3 else 0)+row[2]*copysign(abs(sin(ang))**.93,sin(ang)),row[0]),ang,0)[1]
        return at(q)*(1-u)+at(b)*u+(.0035 if front else -.004)
    def seam(x,z,front=True):return (x,shell(x,z,front),hip+z)
    for s in [-1,1]:
        # Golden placket flares to the collar. Sewn into the body weights.
        vs=[];faces=[]
        for j in range(52):
            z=.068+j*.521/51;opening=.059*(max(0,z-.484)/.105)**1.33
            for i in range(5):
                x=s*(.001+opening+i*.0065)
                vs.append(seam(x,z))
                if j and i:
                    k=j*5+i;faces.append((k-6,k-5,k,k-1) if s<0 else (k-1,k,k-5,k-6))
        t.mesh('Golden placket',vs,faces,'yellow',body)
        t.cord('Zip reinforcement',[seam(s*(.025+.059*(max(0,z-.484)/.105)**1.33),z) for z in [.09+.497*i/38 for i in range(39)]],.0018,'welt',body)
        t.seam_cord('Hip dart',jacket,[seam(s*x,z) for x,z in [(.097,.065),(.107,.035),(.128,.01),(.153,-.027)]],.0027,'seam',body)
        if tailored:
            t.seam_cord('Yoke',jacket, [seam(s*x,z,False) for x,z in ((.012,.521),(.072,.523),(.125,.529),(.167,.526),(.198,.506))],.0029,'navy',body)
            t.seam_cord('Chest dart',jacket,[seam(s*x,z) for x,z in ((.108,.173),(.129,.246),(.142,.314),(.151,.385),(.184,.434))],.0022,'seam',body)
            t.seam_cord('Rib seam',jacket,[seam(s*x,z,False) for x,z in ((.118,.149),(.14,.218),(.153,.307),(.166,.404),(.187,.475))],.003,'navy',body)
            t.seam_cord('Front facing',jacket,[seam(s*x,z) for x,z in ((.032,.463),(.051,.51),(.078,.553),(.097,.558))],.004,'navy',body)
    t.cord('Zipper',[seam(0,.068+.42*i/36) for i in range(37)],.0039 if tailored else .0026,'zip',body)
    t.cord('Fly',[seam(0,z) for z in [-.1,-.08,-.055,-.03,.01,.06]],.0024,'navy',body)
    t.ball('Pull',(0,shell(0,.489)+.005,hip+.489),(.009,.005,.016),'stud','torso')
    # Raised numbers follow the curved back and bend with the same garment.
    one=[(-.104,.458),(-.066,.484),(-.039,.484),(-.039,.293),(-.076,.293),(-.076,.438),(-.104,.422)]
    three=[(-.017,.484),(.096,.484),(.096,.454),(.046,.404),(.068,.400),(.088,.389),
           (.101,.367),(.103,.338),(.093,.311),(.074,.295),(.048,.288),(.018,.288),
           (-.011,.3),(-.027,.322),(-.003,.343),(.013,.328),(.03,.32),(.05,.322),
           (.062,.331),(.066,.348),(.062,.365),(.049,.376),(.013,.376),(.007,.404),(.052,.45),(-.017,.45)]
    # Span-fill in short strips to follow the compound curvature exactly.
    for digit,pts in [('1',one),('3',three)]:
        levels=sorted(set([v[1] for v in pts]+[.29+i*.008 for i in range(25)]))
        vs=[];faces=[]
        for z0,z1 in zip(levels,levels[1:]):
            def cuts(z):
                return sorted(x+(z-y)*(w-x)/(h-y) for (x,y),(w,h) in zip(pts,pts[1:]+pts[:1]) if (y<=z)!=(h<=z))
            c0=cuts(z0+1e-7);c1=cuts(z1-1e-7)
            for j in range(0,len(c0),2):
                for k in range(9):
                    for c,z in [(c0,z0),(c1,z1)]:
                        x=c[j]+(c[j+1]-c[j])*k/8
                        vs.append(seam(x,z,False))
                    if k:
                        v=len(vs);faces.append((v-4,v-2,v-1,v-3))
        t.mesh('Back embroidery · '+digit,vs,faces,'yellow',body)
    t.loft('Woven belt',[(.037,.167,.116),(.042,.176,.126),(.047,.178,.128),(.051,.177,.128),
            (.061,.178,.129),(.088,.176,.126),(.096,.176,.124),(.1,.175,.123),(.105,.164,.115)],
            ['zip','welt','yellow','yellow','yellow','yellow','welt','zip'],'pelvis',(0,0,hip),.92,
            warp=lambda p,u,j:(p[0]*wide*(1.075 if tailored else 1),p[1]*(1.062 if tailored else 1),p[2]-.008*sin(u)+.002*sin(5*u)-(.012 if tailored else .018)))
    t.loft('Neck',[(.544,.072,.07),(.584,.076,.074),(.65,.068,.069,.013),(.738,.064,.069,.026)],'skin',
        lambda co:blend('torso','neck',(co.z-ch+.01)/.067),(0,0,hip))
    t.loft('Standing collar',[(.561,.101,.087),(.594,.11,.093),(.627,.106,.093),(.639,.104,.092),(.641,.096,.088)],
        ['navy','indigo','seam','navy'],'torso',(0,0,hip),.93,
        warp=lambda p,u,j:(p[0],p[1],p[2]-.058*max(0,sin(u))**6))
    if tailored:
        for s in [-1,1]:
            t.cord('Collar roll',[(s*.028,.084,hip+.502),(s*.085,.072,hip+.541),(s*.104,.03,hip+.573),(s*.10,-.034,hip+.576),(s*.065,-.078,hip+.569),(0,-.095,hip+.568)],
                   [.006,.013,.012,.011,.009,.009],'cobalt','torso',12)
            t.loft('Belt keeper',[(.024,.012,.006),(.026,.014,.007),(.082,.014,.007),(.088,.011,.006)],'zip','pelvis',(s*.125,.093,hip),.64,12)
        t.loft('Belt fastening',[(.022,.028,.011),(.025,.031,.013),(.063,.031,.013),(.067,.028,.01)],['zip','welt','zip'],'pelvis',(0,.133,hip),.48,12)
        t.ball('Press stud',(0,.147,hip+.043),(.009,.004,.009),'stud','pelvis')
    for side,s in SIDES:
        def tag(name):return name+'.'+side
        ar=tag('arm');fr=tag('forearm');hand=tag('hand')
        x=s*a['shoulder'];e=ch-a['arm'];wrist=e-a['fore']
        def sleeve(co):
            if co.z>ch-.134:return blend(ar,tag('clavicle'),(co.z-ch+.134)/.183)
            return blend(fr,ar,(co.z-e+.09)/.18)
        def folds(p,u,j):
            x,y,z=p
            v=exp(-(z/.104)**2)+.67*exp(-((z+.218)/.05)**2)
            k=1+v*(.058*cos(4*u+z*80)+.046*sin(3*u-z*109))
            cap=max(0,min(1,(z-.247)/.15))
            if tailored:
                b=max(0,min(1,(z-.06)/.184))
                # A shallow underarm gusset on the relaxed side narrows the
                # tricep, without pinching the clavicle or shrinking the torso.
                if s>0:x+=fit.get('ease',0)*max(0,cos(u))*exp(-((z-.16)/.072)**2)
                if s<0:
                    tuck=fit.get('gusset',0)*exp(-((z-.18)/.079)**2)
                    x+=tuck*max(0,-cos(u))**.55
                    y+=.39*tuck
                x-=s*.011*b*max(0,-sin(u))**.55
                z-=.021*b*max(.05,-sin(u))
                k+=.028*v*cos(5*u-118*z)
            return (x*k*fit['sleeve']-s*(.036*cap**2+fit.get('capInset',0)*max(0,min(1,(z-.135)/.119))),y*k*fit['sleeve'],z+v*.009*sin(2*u+z*33)-.042*cap**2-.015*cap*cos(u)*s)
        arm_cloth=t.loft('Sleeve '+side,[(-.276,.041,.042),(-.252,.048,.049),(-.245,.055,.054),(-.23,.054,.052),
            (-.21,.048,.053),(-.197,.052,.054),(-.174,.056,.058),(-.145,.058,.062),(-.11,.061,.067),
            (-.078,.065,.071),(-.068,.059,.06),(-.049,.064,.064),(-.024,.058,.062),(-.008,.061,.064),
            (.011,.061,.059),(.024,.057,.057),(.047,.067,.066),(.063,.06,.064),(.082,.064,.071),
            (.125,.067,.076),(.163,.069,.079),(.191,.073,.078),(.22,.07,.076),(.248,.076,.085),
            (.296,.084,.091),(.332,.084,.093),(.36,.078,.084),(.382,.065,.072),(.395,.041,.046),
            (.401,.016,.022)],'cobalt',sleeve,(x,0,e),.965,30,folds)
        if tailored:
            t.seam_cord('Inside arm '+side,arm_cloth,[(x+s*xx,y,e+z) for xx,y,z in [(.037,-.021,-.255),(.053,-.022,-.177),(.056,-.022,-.105),(.059,-.023,-.04),(.06,-.024,.01),(.062,-.022,.065),(.051,-.028,.137)]],.003,'navy',sleeve)
        t.loft('Turnback cuff '+side,[(-.004,.038,.04),(0,.044,.043),(.006,.046,.044),(.031,.047,.046),
            (.035,.048,.048),(.041,.049,.05),(.044,.043,.046)],['navy','indigo','indigo','seam','indigo','navy'],fr,(x,0,wrist))
        t.loft('Palm '+side,[(-.104,.021,.03,.005),(-.086,.026,.041),(-.062,.028,.043),(-.039,.027,.041),
            (-.011,.024,.035),(.012,.024,.034)],'skin',hand,(x,0,wrist),.78)
        for f in range(4):
            y=-.030+.020*f;z=wrist-.083+.009*abs(1.7-f)
            if tailored:
                t.ball('Knuckle',(x+.016*s,y,z+.006),(.009,.009,.013),'skin',hand,10,6)
                t.cord('Tendon',[(x+.022*s,y,z+.006),(x+.025*s,y*.74,wrist-.043),(x+.018*s,y*.43,wrist-.009)],.0022,'beard',hand)
            length=[.059,.074,.082,.074][f]
            t.cord('Finger '+side+str(f),[(x+.005*s,y,z+.012),(x+.003*s,y,z-.025),
                (x-(.015 if tailored else .007)*s,y+.003,z-length*.78),(x-(.033 if tailored else .017)*s,y+.006,z-length)], [.011,.0107,.0093,.0068],'skin',hand)
        t.cord('Thumb '+side,[(x-.008*s,.026,wrist-.037),(x-.019*s,.051,wrist-.069),(x-.029*s,.055,wrist-.098)],
            [.017,.014,.01],'skin',hand)
        # Pants retain a continuous knee loop instead of two intersecting rigid parts.
        thigh=tag('thigh');shin=tag('shin');foot=tag('foot');toe=tag('toe')
        x=s*a['span'];knee=hip-a['thigh'];ankle=knee-a['shin']
        def pants(co):
            if fit.get('ease') and co.z>hip-.20:
                seam=max(0,min(1,(.135-s*co.x)/.09))
                return blend(thigh,'pelvis',(co.z-hip+.122+.078*seam)/.154)
            if co.z>hip-.1:return blend(thigh,'pelvis',(co.z-hip+.1)/.16)
            return blend(shin,thigh,(co.z-knee+.10)/.21)
        def creases(p,u,j):
            x,y,z=p
            q=exp(-((z-.006)/.095)**2)+.65*exp(-((z+.24)/.062)**2)+.36*exp(-((z-.365)/.055)**2)
            if tailored:
                q*=1.25
                x+=.004*q*cos(u)*sin(137*z+3*u)
                if z>.36:
                    u0=min(1,(z-.36)/.122)
                    x=(1-u0*.18)*x-s*.021*u0
                    y*=1-.17*u0
                    z-=.032*u0
            m=fit['trouser']*(1+q*(.043*cos(3*u+z*72)+.041*sin(2*u-z*123)))
            px=x*m-s*.032*max(0,(z-.20)/.305)
            if fit.get('ease'):
                # Tuck into the continuous seat without a second centre bulge.
                if s*px<-.056:px+=s*(-.056-s*px)*.54
                px-=s*.009*max(0,min(1,(-z-.105)/.153))
            return (px,y*m,z+.012*q*sin(2*u+z*29))
        trouser=t.loft('Trouser '+side,[(-.285,.057,.065),(-.276,.067,.071),(-.267,.072,.073),(-.258,.071,.074),
            (-.246,.063,.066),(-.231,.07,.071),(-.21,.072,.074),(-.18,.07,.078),(-.135,.074,.083,-.008),
            (-.099,.079,.087,-.007),(-.074,.078,.085,-.006),(-.057,.069,.072),(-.04,.076,.075),
            (-.029,.07,.07),(-.009,.073,.074,.003),(.008,.072,.079,.006),(.021,.07,.075,.004),
            (.036,.079,.076),(.051,.075,.075),(.078,.079,.083),(.11,.08,.089),(.165,.087,.096),
            (.242,.095,.103),(.313,.1,.109),(.344,.101,.11),(.364,.097,.112),(.387,.103,.114),
            (.422,.103,.117),(.466,.094,.12),(.504,.086,.104)],'indigo',pants,(x,0,knee),.95,36,creases)
        t.seam_cord('Outside stitch '+side,trouser,[(x+s*u,0,knee+v) for u,v in [(.069,-.25),(.072,-.16),(.078,-.10),
            (.07,-.029),(.076,.03),(.08,.10),(.086,.19),(.088,.27),(.085,.336),(.08,.421)]],.0025,'seam',pants)
        def boot(co):
            # The upper shaft belongs to the shin. The bellows rotate smoothly
            # at the ankle while the sole and toe remain rigid on the floor.
            if co.z>ankle-.021:return blend(foot,shin,(co.z-ankle+.021)/.083)
            return blend(foot,toe,(co.y-.11)/.086)
        t.loft('Leather boot '+side,[(-.115,.06,.136,.051),(-.106,.066,.144,.051),(-.084,.066,.145,.051),
            (-.074,.064,.142,.05),(-.06,.063,.137,.049),(-.05,.061,.127,.043),(-.045,.06,.117,.036),
            (-.034,.058,.086,.016),(-.02,.057,.079,.008),(-.004,.054,.069),(.013,.054,.067),(.026,.058,.069),
            (.036,.054,.065),(.059,.056,.068),(.132,.066,.073),(.185,.070,.080),(.196,.071,.081),(.207,.063,.071)],
            ['heel','heel','edge','leather','leather','leather','leather','leather','leather','leather','leather',
             'leather','leather','leather','edge','leather','leather'],boot,(x,0,ankle),.64,
             warp=lambda p,u,j:(p[0]-s*.009*max(0,min(1,(p[2]-.006)/.087)) if fit.get('ease') else p[0],p[1],p[2]))
        if tailored:
            t.loft('Ankle gusset '+side,[(.031,.054,.062),(.037,.062,.07),(.045,.063,.071),(.054,.058,.066)],['heel','leather','edge'],boot,(x,0,ankle),.78)
            t.cord('Boot welt '+side,[(x+s*u,v,ankle+w) for u,v,w in ((.046,-.073,-.082),(.066,-.044,-.082),(.066,.042,-.082),(.063,.123,-.082),(.048,.171,-.082),(0,.195,-.082))],.0033,'edge',boot)
        for y,r in [(-.056,.041),(.123,.085)]:
            t.loft('Tread '+side,[(-.12,.059,r-.003,y),(-.115,.066,r,y),(-.104,.067,r,y)],'heel',boot,(x,0,ankle),.58)
    # Tailor the chest panels to the clavicle plane. Preserve the stitched
    # pattern across all pieces using the same, rest-space vertical mapping.
    for obj in col.objects:
        groups=[g.name for g in obj.vertex_groups]
        if not ('torso' in groups or 'neck' in groups):continue
        for v in obj.data.vertices:
            u=max(0,min(1,(v.co.z-hip-.115)/.44))
            v.co.z+=u*(a['chest']-.555)
        obj.data.update()
    portrait(t,hip+a['head'],fit)

def portrait(t,z,fit):
    # A small original head built in the same units as the helmet.
    rng=random.Random(1326);tailored=fit.get('tailored',False);pos=Vector((0,.012,z-.018) if tailored else (0,.020,z))
    def p(x,y,h):return pos+Vector((x,y,h))
    def relief(q,u,j):
        x,y,h=q
        if y>0:
            y+=.006*exp(-((abs(x)-.046)/.024)**2-((h-.089)/.024)**2)
            y-=.005*exp(-((abs(x)-.034)/.020)**2-((h-.119)/.012)**2)
            y+=.005*exp(-((h-.132)/.009)**2)
            y+=.003*exp(-((h-.025)/.021)**2)
        if tailored:
            x*=1.052+.032*exp(-((h-.06)/.055)**2)
            y+=.004*max(0,sin(u))*exp(-((h-.044)/.026)**2)
        return x,y,h
    t.loft('Jaw and cranium',[(.002,.023,.038,.045),(.008,.038,.052,.036),(.019,.053,.065,.025),
        (.032,.064,.073,.015),(.045,.067,.078,.012),(.059,.069,.082,.008),(.074,.070,.086,.003),
        (.086,.075,.09,.0),(.095,.077,.093,-.001),(.108,.077,.093,-.003),(.118,.078,.094,-.004),
        (.128,.079,.096,-.004),(.138,.08,.097,-.004),(.15,.081,.097,-.005),(.168,.08,.095,-.006),
        (.184,.076,.09,-.007),(.203,.066,.075,-.008),(.22,.045,.05,-.008),(.226,.02,.025,-.01)],
        ['beard']*4+['skin']*14,'head',pos,.858,52,relief)
    t.loft('Bridge and nose',[(.072,.006,.006,.093),(.077,.018,.016,.094),(.083,.018,.02,.096),
        (.089,.014,.022,.096),(.108,.011,.015,.092),(.129,.013,.008,.09)],'skin','head',pos,n=24)
    for s in (1,-1):
        t.ball('Ear',p(s*.078,-.003,.092),(.014,.018,.031),'skin','head')
        t.ball('Ear detail',p(s*.088,.001,.094),(.004,.010,.018),'lid','head')
        t.ball('Nostril',p(s*.010,.108,.079),(.004,.004,.003),'lid','head')
        t.ball('Eye socket',p(s*.033,.081,.113),(.02,.008,.009),'lid','head')
        t.ball('Eye',p(s*.034,.086,.113),(.014,.005,.0048),'eye','head')
        t.ball('Iris',p(s*.031,.091,.114),(.006,.003,.0057),'brow','head')
        t.cord('Brow ridge',[p(s*.011,.099,.119),p(s*.034,.095,.127),p(s*.051,.076,.13),p(s*.062,.067,.125)],
               [.0044,.0067,.0049,.002],'brow','head')
        t.cord('Cheek plane',[p(s*.022,.096,.078),p(s*.033,.087,.068),p(s*.036,.081,.052)],
               [.001,.0019,.001],'beard','head')
        if tailored:
            t.cord('Lower lid',[p(s*.018,.091,.113),p(s*.033,.094,.109),p(s*.048,.085,.113)],[.0028,.003,.0025],'lid','head')
            t.cord('Sideburn',[p(s*.074,.045,.164),p(s*.077,.039,.125),p(s*.075,.038,.089)],[.013,.011,.007],'hair','head')
            t.cord('Jaw edge',[p(s*.066,.039,.044),p(s*.053,.068,.031),p(s*.032,.087,.021)],[.014,.012,.009],'beard','head')
    t.cord('Mouth',[p(-.026,.084,.052),p(-.011,.092,.054),p(0,.093,.053),p(.013,.092,.054),p(.026,.084,.052)],
           [.0014,.0028,.0024,.0028,.0014],'lip','head')
    t.cord('Lower lip',[p(-.017,.09,.047),p(0,.093,.046),p(.017,.09,.047)],[.0016,.0039,.0016],'skin','head')
    # Short hairline with temple recesses, sideburns and a tapered nape.
    def hairpt(u,v,extra=0):
        front=sin(u)
        low=.101+.071*front-.018*exp(-((front-.49)/.17)**2)+.002*sin(7*u)
        if tailored:low+=.008*cos(3*u)+.006*sin(u*13)-.012*max(front,0)
        h=low+( .234+fit['hair']-low)*v
        f=sqrt(max(.0001,1-(max(0,h-.151)/(.083+fit['hair']))**2))
        if tailored:
            return p((.090+extra)*cos(u)*f+.006*v,(.109+extra)*front*f-.011+.007*sin(u*3)*v*f,h+.009*front*v*f)
        return p((.084+extra)*cos(u)*f,(.100+extra)*front*f-.009,h)
    verts=[];faces=[]
    for j in range(19):
        for i in range(48):
            u=tau*i/48;verts.append(hairpt(u,1-(1-j/18)**1.4,.002))
            if j:
                a=(j-1)*48+i;b=(j-1)*48+(i+1)%48;faces.append((a,b,b+48,a+48))
    faces.append(tuple(range(48*18,48*19)))
    t.mesh('Crew cut',verts,faces,'hair','head')
    for i in range(100):
        u=tau*i/100;start=rng.random()*.48
        t.cord('Comb', [hairpt(u+.15*v,start+v*(1-start),.003) for v in [0,.25,.47,.72,.96]],
               [.0004,.0016,.0024,.0018,.0004],'lock' if i%3==0 else 'hair','head',5)
