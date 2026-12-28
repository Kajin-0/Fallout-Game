"""Restrained rolled steel, enamel and elastomer. The stock attribute is in
undeformed space. Normal Cycles lights, no projected or view-dependent decals."""
import bpy
from mathutils import Vector
paints={}
palette={
# linear pigment, metallic, roughness, edge treatment
 'olive':((.145,.15,.105),.68,.38,.36),
 'green':((.131,.139,.099),.63,.409,.31),
 'darkolive':((.080,.085,.060),.60,.43,.17),
 'pale':((.228,.225,.166),.71,.36,.36),
 'iron':((.118,.119,.115),.76,.385,.31),
 'steel':((.247,.243,.229),.72,.346,.32),
 'pewter':((.17,.168,.15),.74,.39,.34),
 'silver':((.328,.328,.306),.79,.316,.28),
 'nickel':((.375,.374,.349),.81,.317,.22),
 'hose':((.138,.126,.091),.57,.407,.24),
 'cable':((.050,.044,.032),.51,.405,.18),
 'leather':((.068,.014,.008),.23,.505,.06),
 'seal':((.010,.010,.008),.07,.66,.01),
 'bellows':((.024,.024,.018),.28,.546,.04),
 'oxide':((.027,.027,.023),.65,.448,.08),
 'gunmetal':((.064,.069,.065),.706,.395,.18),
 'visor':((.0028,.0047,.0048),.62,.215,0),
 'optic':((.019,.008,.005),.34,.187,.01),
 'clay':((.36,.355,.332),0.,.66,0)}
def pigments():
    for key,(rgb,m,r,w) in palette.items():
        a=paints[key]=bpy.data.materials.new('05 • '+key)
        a.use_fake_user=True
        a.diffuse_color=(*rgb,1.);a.metallic=m;a.roughness=r;a.use_nodes=True
        nt=a.node_tree;ns=nt.nodes
        def nd(typ,x,y,name):
            n=ns.new('ShaderNode'+typ);n.location=(x,y);n.name=n.label=name
            return n
        def link(u,v):nt.links.new(u,v)
        out=ns['Material Output'];out.location=(620,200)
        s=ns['Principled BSDF'];s.location=(320,200)
        def param(name,v):s.inputs[name].default_value=v
        param('Base Color',(*rgb,1.));param('Metallic',m);param('Roughness',r)
        if key in ['visor','optic']:
            param('Coat Weight',.16);param('Coat Roughness',.155)
        if not w or key=='optic':continue
        xyz=nd('Attribute',-1200,170,'Bind position');xyz.attribute_name='stock'
        edge=nd('Attribute',-1200,500,'Exposed edges');edge.attribute_name='breakline'
        def noise(label,y,scale,fine):
            tex=nd('TexNoise',-960,y,label);tex.noise_dimensions='3D'
            tex.inputs['Scale'].default_value=scale;tex.inputs['Detail'].default_value=fine
            tex.inputs['Roughness'].default_value=.59
            link(xyz.outputs['Vector'],tex.inputs['Vector']);return tex.outputs['Fac']
        broad=noise('Oxidation',240,16.,3.2);fine=noise('Fine machining',-150,315.,2.3)
        def mix(label,x,y,l,h,a):
            z=nd('MixRGB',x,y,label)
            z.inputs[1].default_value=(*l,1.);z.inputs[2].default_value=(*h,1.)
            link(a,z.inputs[0]);return z
        pat=mix('Local patina',-660,195,[x*.56 for x in rgb],[x*1.42 for x in rgb],broad)
        mask=nd('Math',-820,530,'Wear');mask.operation='MULTIPLY'
        link(fine,mask.inputs[0]);link(edge.outputs['Fac'],mask.inputs[1])
        amount=nd('Math',-585,530,'Burnish');amount.operation='MULTIPLY';amount.inputs[1].default_value=w*1.8
        link(mask.outputs[0],amount.inputs[0])
        worn=mix('Rubbed metal',-355,355,rgb,(.415,.406,.37),amount.outputs[0])
        link(pat.outputs[0],worn.inputs[1])
        # Sparse drag marks in the stock and restrained pigment loss along the rolls.
        stretch=nd('VectorMath',-970,-570,'Rolling direction');stretch.operation='MULTIPLY'
        stretch.inputs[1].default_value=(1.1,1.38,.108);link(xyz.outputs['Vector'],stretch.inputs[0])
        drag=nd('TexNoise',-740,-570,'Scuff');drag.inputs['Scale'].default_value=212.;drag.inputs['Detail'].default_value=1.4
        link(stretch.outputs[0],drag.inputs['Vector'])
        top=nd('MapRange',-474,-423,'Sparse scuff')
        top.inputs['From Min'].default_value=.64;top.inputs['From Max'].default_value=.823
        top.inputs['To Max'].default_value=.46*w;link(drag.outputs['Fac'],top.inputs['Value'])
        nick=mix('Brushed pigment',-75,435,rgb,(.392,.391,.35),top.outputs[0])
        link(worn.outputs[0],nick.inputs[1]);link(nick.outputs[0],s.inputs['Base Color'])
        rag=nd('MapRange',-370,-25,'Oil and polish');rag.inputs['To Min'].default_value=r-.105;rag.inputs['To Max'].default_value=r+.105
        link(fine,rag.inputs['Value']);link(rag.outputs['Result'],s.inputs['Roughness'])
        bump=nd('Bump',30,-130,'Grain');bump.inputs['Strength'].default_value=.345;bump.inputs['Distance'].default_value=.00025
        link(fine,bump.inputs['Height'])
        peen=nd('Bump',43,-382,'Casting');peen.inputs['Strength'].default_value=.375;peen.inputs['Distance'].default_value=.0018
        link(broad,peen.inputs['Height']);link(bump.outputs['Normal'],peen.inputs['Normal']);link(peen.outputs['Normal'],s.inputs['Normal'])
    from .uniform import uniforms
    uniforms()
def lamps(sc):
    col=next(c for c in sc.collection.children if c.name.startswith('00'))
    for ob in list(sc.objects):
        if ob.type=='LIGHT':bpy.data.objects.remove(ob,do_unlink=True)
    def area(label,pos,aim,w,h,power,c):
        lamp=bpy.data.lights.new(label,'AREA');lamp.shape='RECTANGLE';lamp.size=w;lamp.size_y=h
        lamp.energy=power;lamp.color=c
        ob=bpy.data.objects.new(label,lamp);col.objects.link(ob);ob.location=pos
        ob.rotation_euler=(Vector(aim)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    area('01 • Softbox', (2.63,2.34,5.15),(0,0,1.12),1.02,1.805,425,(1,.97,.92))
    area('02 • Skylight',(-2.63,2.82,3.63),(0,0,1.05),3.65,2.8,111,(.83,.90,1))
    area('03 • Rim',(-1.24,-2.84,4.75),(0,0,1.17),2.83,1.45,132,(1,.967,.902))
    area('04 • Long bounce',(2.9,-.8,1.84),(0,0,.95),1.16,3.5,48,(.895,.937,1))
    sc.world.use_nodes=False;sc.world.color=(.124,.125,.126)
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - High Contrast'
    sc.view_settings.exposure=-.28
    sc.cycles.max_bounces=4;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=2
    sc.cycles.sample_clamp_indirect=2.6;sc.cycles.blur_glossy=1.1;sc.cycles.use_light_tree=True
    sc.cycles.pixel_filter_type='BLACKMAN_HARRIS';sc.cycles.filter_width=1.15
