"""Blender assembly from the immutable control plus fitted mesh arrays."""
from pathlib import Path
import sys,os
home=Path(__file__).resolve().parent
sys.path.insert(0,str(home.parent/'rig06'))
from animate import *
import motion
d=Path(sys.argv[sys.argv.index('--')+1]);motion.DATA=d
dest=Path(sys.argv[-1]);dest.mkdir(parents=True,exist_ok=True)
L=int(d.name[-1])
assert sha(bpy.data.filepath)=='d17bc078b640abef36214ba56c217803f54929a5aeebfc5cc19ecb07ebbc32c4'
show('human');view(0);act('01');rig.animation_data.action=None
R['ground'].location=(0.,0.,0.)
keep={n for n,*_ in read(d/'pieces.json')}
db=bpy.data
for o in list(db.objects):
 if o.type=='MESH' and o.name not in keep:db.objects.remove(o,do_unlink=True)
for c in list(db.collections):
 if c.name[:2] in SHELL:db.collections.remove(c)
for a in list(db.actions):db.actions.remove(a)
for t in list(db.texts):db.texts.remove(t)
for i in list(db.images):
 if i.name.startswith(('Ref 3','Ref 4','Ref 5')):db.images.remove(i)
for m in db.materials:m.use_fake_user=False
db.orphans_purge(do_recursive=True)
group={c.name[:2]:c for c in db.collections}
sc.name='Last Draw   /   Rig 07'
rig.name='Vault 13   /   Rig 07';rig.data.name='Vault 13   /   Shared bind'
for k in list(rig.keys()):del rig[k]
def mat(name,color,rough=.55,attr=False):
 m=db.materials.new('07 • '+name)
 m.use_nodes=True;tree=m.node_tree;nd=tree.nodes;bs=nd.get('Principled BSDF')
 m.diffuse_color=(*color,1);bs.inputs['Base Color'].default_value=(*color,1)
 bs.inputs['Roughness'].default_value=rough
 bs.inputs['Specular IOR Level'].default_value=.29
 if attr:
    a=nd.new('ShaderNodeVertexColor');a.layer_name='Pigment';a.location=(-360,310)
    tree.links.new(a.outputs[0],bs.inputs['Base Color'])
 if name in ['Warm sienna','Combed umber']:
    noise=nd.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=162
    noise.inputs['Detail'].default_value=2;noise.location=(-510,-140)
    bump=nd.new('ShaderNodeBump');bump.location=(-250,-80)
    bump.inputs['Strength'].default_value=.26
    bump.inputs['Distance'].default_value=.00036
    tree.links.new(noise.outputs['Fac'],bump.inputs['Height']);tree.links.new(bump.outputs[0],bs.inputs['Normal'])
 return m
flesh=mat('Warm sienna',(.402,.214,.13),.542,True)
hair=mat('Combed umber',(.04,.023,.013),.536,True)
brows=mat('Sable',(.031,.014,.009))
eyes=mat('Ivory',(.48,.419,.34),.31)
iris=mat('Hazel',(.05,.022,.011),.23,True)
core=mat('Underform',(.28,.29,.30))
def dye(me,rgb,name='Pigment'):
    a=me.color_attributes.new(name=name,type='FLOAT_COLOR',domain='POINT')
    a.data.foreach_set('color',np.c_[rgb,np.ones(len(rgb))].astype('f4').ravel())
def bell(x,m,w):return np.exp(-((x-m)/w)**2)
def finish(ob,v):
 n=ob.name;x,y,z=v[:,:3].astype('f8').T
 def wash(w,rgb):c[:]+=w[:,None]*(np.array(rgb)-c)
 if n.startswith(('Portrait','Anatomical')):
    m=flesh;c=np.tile([.443,.235,.143],(len(x),1))
    if n=='Portrait':
        front=np.clip((y-.046)/.046,0,1)
        wash(.48*bell(z,1.654,.039)*front,[.206,.112,.081])
        wash(.75*bell(z,1.661,.008)*bell(x,0,.027)*front,[.29,.078,.05])
        wash(.56*bell(z,1.721,.014)*bell(abs(x),.035,.026)*front,[.124,.061,.036])
        wash(.32*bell(z,1.695,.018)*bell(abs(x),.044,.023)*front,[.56,.174,.11])
        wash(.35*bell(abs(x),.09,.013),[.392,.123,.066])
    else:
        wash(.31*bell(z,.819,.019),[.46,.148,.1])
        if L:
            wash(np.full(len(z),.20),[.37,.158,.086])
    if L and n=='Portrait':
        wash((.49 if L>=2 else .72)*bell(z,1.718,.010)*bell(abs(x),.033,.030)*front,[.055,.027,.02])
        wash(.54*bell(z,1.639,.030)*front,[.159,.091,.059])
        wash(.38*bell(z,1.70,.026)*bell(abs(x),.041,.035)*front,[.482,.194,.095])
        if L>=2:
            wash(.54*bell(z,1.651,.0048)*front,[.207,.048,.021])
            wash(.35*bell(z,1.633,.027)*front,[.13,.082,.054])
            wash(.23*bell(z,1.786,.052)*front,[.404,.18,.089])
        if L==3:
            wash(.57*bell(z,1.737,.0063)*bell(abs(x),.034,.029)*front,[.079,.033,.016])
            wash(.66*bell(z,1.649,.004)*front*bell(x,0,.034),[.155,.047,.027])
            wash(.36*bell(z,1.684,.023)*bell(abs(x),.034-.39*(z-1.66),.004)*front,[.118,.056,.033])
            wash(.65*bell(z,1.626,.024)*front,[.139,.075,.038])
            wash(.24*bell(z,1.758,.002)*front,[.21,.11,.074])
    dye(ob.data,c)
 elif n.startswith('iris'):
    m=iris;r=np.hypot(x-x.mean(),z-z.mean())
    c=np.tile([.030,.015,.009],(len(x),1))
    wash(bell(r,.004,.0016),[.127,.077,.029]);wash(np.clip((.003-r)*1600,0,1),[.004,.003,.002])
    dye(ob.data,c)
 elif n=='Swept crop':
    m=hair;a=np.arange(len(x))%240*np.pi/120
    w=(.92+.20*np.sin(41*a+np.cos(a*4))+.22*np.sin(97*a)+.12*np.sin(19*a))*(.84+.33*bell(z,1.816,.064))
    if L:w*=.77+.22*np.sin(a*59)+.095*np.cos(a*34)
    if L==3:
        tree=m.node_tree;ns=tree.nodes
        uv=ob.data.uv_layers.new(name='Sweep')
        loops=np.empty(len(ob.data.loops),'i');ob.data.loops.foreach_get('vertex_index',loops)
        UV=np.c_[(loops%240)/240.,loops//240/58.]
        uv.data.foreach_set('uv',UV.astype('f4').ravel())
        tex=ns.new('ShaderNodeTexCoord');tex.location=(-1250,-185)
        stretch=ns.new('ShaderNodeVectorMath');stretch.operation='MULTIPLY';stretch.inputs[1].default_value=(34.,1.8,1.)
        stretch.location=(-930,-193)
        noise=ns.get('Noise Texture');noise.inputs['Scale'].default_value=14
        tree.links.new(tex.outputs['UV'],stretch.inputs[0]);tree.links.new(stretch.outputs[0],noise.inputs['Vector'])
        mlt=ns.new('ShaderNodeMixRGB');mlt.blend_type='MULTIPLY';mlt.inputs[0].default_value=.85;mlt.location=(-76,486)
        p=ns.get('Principled BSDF');p.inputs['Roughness'].default_value=.63
        tree.links.new(p.inputs[0].links[0].from_socket,mlt.inputs[1])
        tree.links.new(noise.outputs['Fac'],mlt.inputs[2]);tree.links.new(mlt.outputs[0],p.inputs[0])
        ns.get('Bump').inputs['Distance'].default_value=.0012
        w*=1.635
    dye(ob.data,w[:,None]*np.array([[.043,.027,.018]]))
 elif n.startswith('Brow'):m=brows
 elif n.startswith('sclera'):m=eyes
 else:m=core
 ob.data.materials.append(m)
def custom(n,v):
 q=np.load(d/(n+'.npz'))['quads']
 me=db.meshes.new(n);me.from_pydata(v[:,:3].tolist(),[],[s if s[-1]!=-1 else s[:-1] for s in q.tolist()])
 me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
 me.update()
 ob=db.objects.new(n,me);group['05' if n=='Core' else '11' if n.startswith('Anatomical') else '13'].objects.link(ob)
 ob.parent=rig;ob.modifiers.new('Shared bind','ARMATURE').object=rig
 ob['role']='underform' if n=='Core' else 'hands' if n.startswith('Anatomical') else 'head'
 groups={ix:ob.vertex_groups.new(name=R[int(ix)].name) for ix in np.unique(v[:,3:5].astype('i'))}
 for i,(_,_,_,a,b,h) in enumerate(v.tolist()):
    groups[a].add([i],1 if a==b else h,'REPLACE')
    if a!=b:groups[b].add([i],1-h,'REPLACE')
 finish(ob,v)
v=np.load(d/'human.npz')['verts']
for n,l,r in read(d/'groups.json'):
 if n in keep:
    o=db.objects[n];me=o.data
    me.vertices.foreach_set('co',v[l:r,:3].copy().ravel());me.update()
    if L==3 and n.startswith('Stand collar'):
        if 'welt' in n:
            me.materials[0]=db.materials['13 • ochre']
        else:
            m=me.materials[0].copy();me.materials[0]=m;m.name='07 • Collar lining'
            nd=m.node_tree.nodes
            m.node_tree.links.new(nd.get('Pigment').outputs[0],nd.get('Principled BSDF').inputs[0])
    if n.startswith('Jumpsuit'):
        if L:
            # Map the fronts directly in the finished bind and retain panel boundaries.
            uv=me.uv_layers.active.data
            loops=np.empty(len(me.loops),'i');me.loops.foreach_get('vertex_index',loops)
            tx=np.empty((len(uv),2),'f4');uv.foreach_get('uv',tx.ravel())
            X,Y,Z=v[l:r,:3][loops].T
            u,w=tx.T
            u[:]=np.where(u<.5,.25,.75)+np.clip(X*1.017,-.248,.248)
            w[:]=np.minimum((Z-1.033)*1.67,.906)
            uv.foreach_set('uv',tx.ravel())
        q=np.load(d/'weave.npy')
        dye(me,np.tile((1-(.57 if L>=2 else .39)*q[:,None]),(1,3)),'Yoke and armscye')
        m=me.materials[0];tree=m.node_tree;nd=tree.nodes;p=nd.get('Principled BSDF')
        a=nd.new('ShaderNodeVertexColor');a.layer_name='Yoke and armscye';a.location=(-180,660)
        mult=nd.new('ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1;mult.location=(52,536)
        mult.label='Piped seams'
        dst=p.inputs['Base Color'];tree.links.new(dst.links[0].from_socket,mult.inputs[1]);tree.links.new(a.outputs[0],mult.inputs[2]);tree.links.new(mult.outputs[0],dst)
        p.inputs['Roughness'].default_value=.71
        p.inputs['Specular IOR Level'].default_value=.33
        for e in list(nd.get('Pigment').inputs)[1:3]:
            e.default_value=(*[ch*fac for ch,fac in zip(e.default_value,[.98,1.01,.96])],1)
 else:custom(n,v[l:r])
custom('Core',np.load(d/'Core.npz')['verts'])
for s in ['boot','heel','welt','ochre']:
 p=db.materials['13 • '+s].node_tree.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value+=.05
for o in sc.objects:
 if o.type=='LIGHT' and o.name.startswith('01'):o.data.size=.88 if L else 1.32
 if L and o.type=='LIGHT' and o.name.startswith('02'):o.data.energy=87. if L==3 else 78.
 if L==3 and o.type=='LIGHT' and o.name.startswith('03'):o.data.energy=175.
rig['Movement']='8 drawings at 80 ms. Ground moves on local +Y. Z = 90 degrees for E.'
rig['Origin']='See START HERE in the Text Editor.'
for f in ['human-fit.json','walk-fit.json']:
 t=db.texts.new(f);t.write((d/f).read_text())
t=db.texts.new('START HERE • Rig 07');t.write((home/'Guide.txt').read_text())
add_action('01 • Vault 13 / rest',{1:read(d/'human-fit.json')['pose']})
save(dest/'passage.json',add(True,d/'walk-fit.json'))
sc.render.fps=50;sc.render.fps_base=1;sc.frame_start=1;sc.frame_end=32
show('human');act('01');configure('human',3);view('SE');labels()
sc.cycles.samples=32;sc.cycles.use_denoising=True
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
export_mesh(dest/'saved','human',HUMAN)
db.orphans_purge(do_recursive=True)
assert not bpy.utils.blend_paths(absolute=True,packed=False)
store(dest/'scene.blend')
print('READY',len(db.objects),len(db.actions),[i.name for i in db.images])
