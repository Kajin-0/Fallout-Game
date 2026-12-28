"""One shared lighting setup. Local material changes stay on the 3D actor."""
import bpy,sys,math
from pathlib import Path
from mathutils import Vector
def refine(scene,cols):
    # Increase the size of the light reflected in long, curved metal plates.
    # Keep fill low on the lower leg and the crown out of clipping.
    scene.cycles.use_denoising=True;scene.cycles.denoiser='OPENIMAGEDENOISE'
    scene.cycles.denoising_prefilter='ACCURATE';scene.cycles.samples=48
    scene.cycles.sample_clamp_direct=4.4;scene.cycles.sample_clamp_indirect=1.8
    for light in scene.objects:
        if light.type!='LIGHT':continue
        label=light.name.split(' |')[0]
        energy,size,color={
            'Canopy':(460,2.65,(1,.964,.912)),
            'East wall':(136,3.15,(.82,.896,1)),
            'West wall':(214,2.16,(.975,.948,.851)),
            'Pipe glint':(34,1.75,(.85,.94,1))}[label]
        light.data.energy=energy;light.data.size=size;light.data.color=color
    # Neutral olive and cool metal from the supplied upgrade. Preserve
    # rest-space finish, soften subpixel bump and distinguish seals from plates.
    for m in bpy.data.materials:
        if not m.name.startswith('T-51b / '):continue
        label=m.name.split(' / ')[1]
        nodes=m.node_tree.nodes
        if label in ['steel','olive','dark','edge','brass']:
            bs=nodes['Principled BSDF']
            tint,metal,rough={
                'olive':((1.14,1.16,1.35),.67,.375),
                'dark':((1.11,1.14,1.27),.66,.38),
                'steel':((1.10,1.085,1.11),.82,.316),
                'edge':((.91,.93,.96),.84,.295),
                'brass':((.54,.66,.75),.60,.416)
            }[label]
            def rgb(c):return tuple(c[i]*tint[i] for i in range(3))+(1.,)
            bs.inputs['Base Color'].default_value=rgb(bs.inputs['Base Color'].default_value)
            bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
            m.diffuse_color=rgb(m.diffuse_color)
            for node in nodes:
                if node.type=='VALTORGB':
                    for element in node.color_ramp.elements:element.color=rgb(element.color)
                elif node.type=='MAP_RANGE' and node.inputs[1].default_value==0:
                    node.inputs[3].default_value=rough-.052;node.inputs[4].default_value=rough+.064
                elif node.type=='BUMP':node.inputs['Strength'].default_value=.088
    # Fine concentric trim and six separate impeller blades on the existing
    # rear spindle. Attached to torso, never to the camera or a facing.
    sys.path[:0]=[str(Path(__file__).resolve().parent.parent/'rig02')]
    import surfaces
    mats={m.name.split(' / ')[1]:m for m in bpy.data.materials if m.name.startswith('T-51b / ')}
    rig,=[o for o in scene.objects if o.type=='ARMATURE']
    parts=surfaces.Tailor(rig,cols['rig'],mats)
    z=rig.data.bones['torso'].head_local.z+.454*.847
    parts.loft('Vent · cold turned rim',[(-.227,.121,.114),(-.224,.128,.119),(-.218,.132,.122),(-.205,.128,.119),(-.198,.12,.114)],
        ['steel','edge','steel','olive'],'torso',(0,0,z),n=64,axis='Y')
    parts.loft('Vent · dark recess',[(-.229,.102,.096),(-.228,.109,.101),(-.224,.114,.107)],
        ['black','dark'],'torso',(0,0,z),n=64,axis='Y')
    for k in range(6):
        a=k*math.pi/3.
        v=[]
        for r in [.032,.055,.079,.094]:
            for da in [0,.23,.56]:
                phi=a+da+r*4.8
                v.append((r*math.cos(phi),-.231-.011*math.sin(da*6),z+.97*r*math.sin(phi)))
        parts.mesh('Vent · blade %d'%k,v,[(i,i+1,i+4,i+3) for i in (0,1,3,4,6,7)],['steel','dark']*3,'torso',False)
    parts.loft('Vent · spindle',[(-.251,.019,.019),(-.248,.029,.029),(-.240,.036,.036),(-.22,.035,.035)],
        ['steel','edge','dark'],'torso',(0,0,z),axis='Y')
def close_finish(scene,cols):
    # The polished blade faces read as a white star at yard size. Darken
    # the vanes and leave specular accents at the rim and the hub only.
    mats={m.name.split(' / ')[1]:m for m in bpy.data.materials if m.name.startswith('T-51b / ')}
    for o in cols['rig'].objects:
        if 'Vent · blade' in o.name:
            o.data.materials[0]=mats['dark'];o.data.materials[1]=mats['olive']
        if 'Vent · dark recess' in o.name:o.data.materials[0]=mats['dark']
        if 'Vent · spindle' in o.name:o.data.materials[0]=mats['olive']
        if 'Cuissard' in o.name:o.data.materials[0]=mats['steel']
    # Tame the blown white flash on convex thigh/helmet in the side view.
    for key in ['steel','edge','olive']:
        m=mats[key]
        for n in m.node_tree.nodes:
            if n.type=='VALTORGB':
                for e in n.color_ramp.elements:
                    e.color=tuple(c*(.84 if key=='steel' else .91) for c in e.color[:3])+(1.,)
            if n.type=='MAP_RANGE' and n.inputs[1].default_value==0:
                for i in (3,4):n.inputs[i].default_value+=.039
    scene.cycles.samples=56
