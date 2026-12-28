"""Woven blue cloth and the sewn numerals. The two panels are painted in
the tailoring coordinates of the unposed shirt. No sheet texture is used."""
import bpy,numpy as np
from .paint import paints
from mathutils import Vector
def plate():
    size=768
    x,z=np.meshgrid(np.linspace(-.242,.242,size,dtype='f'),np.linspace(1.032,1.66,size,dtype='f'))
    def polygon(*points):
        p=np.zeros_like(x,bool)
        for (a,b),(c,d) in zip(points,points[1:]+points[:1]):
            if d!=b:p^=((b>z)!=(d>z))&(x<((c-a)*(z-b)/(d-b)+a))
        return p
    one=polygon((-.16,1.392),(-.16,1.458),(-.091,1.501),(-.064,1.501),(-.064,1.229),(-.121,1.229),(-.121,1.416))
    cap=polygon((-.037,1.501),(.137,1.501),(.064,1.384),(.048,1.343),(-.002,1.343),(.035,1.439),(-.037,1.439))
    X=x-.052;Y=z-1.309
    r=np.hypot(X,Y)
    # Outer radius, hooked shoulder and open lower terminal.
    angle=np.arctan2(Y,X)
    arc=(r<.087)&(r>.034)&(angle<np.deg2rad(115.))&(angle>np.deg2rad(-167.))
    three=arc|cap
    # Seam columns in the facing and double line of stitches down the front.
    band=(np.abs(x)<.031)&(z>1.098)&(z<1.593)
    edge=(np.abs(x)>.0284)&band
    piping=(np.abs(x)<.0016)&band
    stitch=(np.abs(np.abs(x)-.024)<.0009)&band&(np.sin(z*1290)>.07)
    tex=np.zeros((size,2*size,4),np.float32)
    tex[:,size:,0]=one|three
    # The collar seam meets the two blue lapels.
    tex[:,:size,0]=band
    # A subtle double-stitched arc below each front hip.
    gap=np.abs(x)
    seam=np.abs(z-(1.06-.041*np.sin(np.minimum(gap/.18,1.)*np.pi/2)))<.0014
    tex[:,:size,1]=seam*.24
    tex[:,:size,1]+=edge*.51+piping*.87+stitch*.46
    tex[:,:,3]=1
    image=bpy.data.images.new('13 • tailored chest and back',width=2*size,height=size,alpha=False,float_buffer=False)
    image.colorspace_settings.name='Non-Color';image.pixels.foreach_set(tex.ravel());image.update();image.file_format='PNG';image.pack()
    image.use_fake_user=True
    return image
def uv(mesh):
    a=mesh.attributes['stock']
    pos=np.empty(len(mesh.vertices)*3,np.float32);a.data.foreach_get('vector',pos)
    p=pos.reshape(-1,3)
    ls=np.empty(len(mesh.loops),np.int32);mesh.loops.foreach_get('vertex_index',ls)
    x,y,z=p[ls].T;rear=np.repeat(np.mean(y.reshape(-1,4),axis=1)<0,4)
    tex=mesh.uv_layers.new(name='13 • tailored panels')
    u=np.clip((x+.242)/.484,.004,.996)*.5+.5*rear
    v=(z-1.032)/.628
    tex.data.foreach_set('uv',np.stack([u,v],1).astype('f4').ravel())
    mesh.update()
colors={
 'cloth':((.028,.062,.138),.035,.636),
 'clothTrim':((.019,.047,.108),.028,.619),
 'ochre':((.584,.373,.061),.234,.474),
 'braid':((.684,.471,.083),.196,.449),
 'skin':((.400,.211,.129),.013,.488),
 'nail':((.459,.268,.182),.012,.388),
 'ear':((.246,.097,.058),.0,.527),
 'crease':((.082,.026,.014),.0,.643),
 'hair':((.045,.029,.019),.02,.507),
 'hairLight':((.086,.055,.032),.015,.468),
 'brow':((.038,.019,.011),.005,.582),
 'white':((.41,.368,.318),.01,.355),
 'iris':((.067,.044,.022),.027,.307),
 'pupil':((.006,.005,.0038),0,.245),
 'boot':((.084,.051,.032),.062,.487),
 'welt':((.091,.064,.039),.022,.507),
 'heel':((.026,.021,.017),.012,.615),
 'lace':((.066,.043,.027),.016,.592),
 'bronze':((.167,.126,.078),.62,.44)}
def uniforms():
    sew=plate()
    for key,(rgb,m,r) in colors.items():
        a=paints[key]=bpy.data.materials.new('13 • '+key)
        a.diffuse_color=(*rgb,1.);a.metallic=m;a.roughness=r;a.use_nodes=True
        nt=a.node_tree;ns=nt.nodes
        def node(typ,x,y,label):
            n=ns.new('ShaderNode'+typ);n.name=n.label=label;n.location=x,y;return n
        def plug(v,port):
            if isinstance(v,bpy.types.NodeSocket):nt.links.new(v,port)
            else:port.default_value=v
        out=ns['Material Output'];out.location=(748,90)
        s=ns['Principled BSDF'];s.location=(436,90)
        def p(name,v):plug(v,s.inputs[name])
        p('Base Color',(*rgb,1.));p('Metallic',m);p('Roughness',r)
        if key in ('white','iris','pupil'):
            p('Coat Weight',.32);p('Coat Roughness',.12)
            continue
        if key in ('bronze','nail','ear','brow','crease'):continue
        xyz=node('Attribute',-1460,170,'Fitted coordinates');xyz.attribute_name='stock'
        stock=xyz.outputs['Vector']
        def noise(x,y,label,coord,size,detail):
            t=node('TexNoise',x,y,label);t.noise_dimensions='3D'
            plug(size,t.inputs['Scale']);plug(detail,t.inputs['Detail']);plug(coord,t.inputs['Vector'])
            return t.outputs['Fac']
        def blend(x,y,label,c1,c2,weight):
            t=node('MixRGB',x,y,label)
            for v,u in [(c1,t.inputs[1]),(c2,t.inputs[2]),(weight,t.inputs[0])]:plug(v,u)
            return t.outputs[0]
        def math(x,y,op,a,b):
            t=node('Math',x,y,op);t.operation=op
            plug(a,t.inputs[0]);plug(b,t.inputs[1]);return t.outputs[0]
        def noisebump(x,y,base,strength,distance,old=None):
            n=node('Bump',x,y,'Relief')
            if old:plug(old,n.inputs['Normal'])
            plug(base,n.inputs['Height']);plug(strength,n.inputs['Strength']);plug(distance,n.inputs['Distance'])
            return n.outputs[0]
        fabric=key in ('cloth','clothTrim','ochre','braid')
        if fabric:
            p('Sheen Weight',.075 if key=='cloth' else .082);p('Sheen Roughness',.67)
        pat=noise(-1210,176,'Dye' if fabric else 'Variation',stock,38.,3.9)
        v=noise(-1210,-256,'Weft' if fabric else 'Grain',stock,515.,1.4)
        grain=.176 if key=='skin' else .311
        color=blend(-905,201,'Pigment',tuple(i*(1-grain) for i in rgb)+(1.,),tuple(i*(1+grain) for i in rgb)+(1.,),pat)
        normal=noisebump(-96,-309,v,.326 if fabric else .26,.00048 if fabric else .00031)
        if key=='clothTrim':
            loc=node('SeparateXYZ',-890,669,'Collar course');plug(stock,loc.inputs[0])
            height=math(-470,693,'ADD',loc.outputs[2],math(-706,669,'MULTIPLY',math(-907,408,'MAXIMUM',loc.outputs[1],0.),.267))
            band=math(-55,597,'MULTIPLY',math(-271,736,'GREATER_THAN',height,1.603),math(-267,460,'LESS_THAN',height,1.621))
            cx=math(-1178,894,'ABSOLUTE',loc.outputs[0],0)
            inset=math(-960,945,'LESS_THAN',cx,.0305)
            front=math(-755,994,'GREATER_THAN',loc.outputs[1],.047)
            stripe=math(-550,958,'MULTIPLY',front,inset)
            stripe=math(-342,946,'MULTIPLY',stripe,math(-530,1170,'LESS_THAN',height,1.609))
            band=math(-98,905,'MAXIMUM',band,stripe)
            thread=blend(-398,248,'Braid',(.53,.292,.045,1),(.761,.537,.104,1),pat)
            color=blend(184,528,'Gold collar',color,thread,band)
        if key=='cloth':
            uv=node('UVMap',-1453,725,'Panels');uv.uv_map='13 • tailored panels'
            tex=node('TexImage',-1210,740,'Trim and numerals');tex.image=sew;tex.extension='CLIP';tex.interpolation='Linear'
            plug(uv.outputs[0],tex.inputs[0])
            sep=node('SeparateColor',-893,688,'Gold and stitching');plug(tex.outputs[0],sep.inputs[0])
            gold,st=sep.outputs[0],sep.outputs[1]
            thread=blend(-689,395,'Gold thread',(.42,.246,.032,1),(.801,.592,.114,1),pat)
            band=blend(-441,563,'Appliqué',color,thread,gold)
            color=blend(-1,472,'Closure',band,(.184,.087,.017,1),st)
            relief=math(-312,82,'SUBTRACT',gold,st)
            normal=noisebump(180,-253,relief,.654,.0016,normal)
            p('Metallic',math(-145,245,'MULTIPLY',gold,.107))
        if key=='skin':
            glaze=node('Attribute',-910,784,'Complexion');glaze.attribute_name='tints'
            channels=node('SeparateXYZ',-677,757,'Hairline, lips and stubble');plug(glaze.outputs['Vector'],channels.inputs[0])
            c,l,b=channels.outputs
            st=math(-518,442,'MULTIPLY',b,.366)
            color=blend(-292,280,'Jaw',color,(.170,.103,.075,1),st)
            color=blend(-88,557,'Mouth',color,(.356,.123,.085,1),l)
            color=blend(128,630,'Hairline',color,(.043,.027,.016,1),c)
            p('Subsurface Weight',.057);p('Subsurface Scale',.0095)
        if key=='hair':
            vec=node('VectorMath',-876,-486,'Growth');vec.operation='MULTIPLY'
            plug((.923,.265,.164),vec.inputs[1]);plug(stock,vec.inputs[0])
            fiber=noise(-624,-488,'Strands',vec.outputs[0],437.,2.38)
            color=blend(-310,98,'Chestnut',(.009,.005,.003,1),(.077,.051,.028,1),fiber)
            normal=noisebump(160,-399,fiber,.54,.00092,normal)
            p('Sheen Weight',.073)
        p('Base Color',color);p('Normal',normal)
