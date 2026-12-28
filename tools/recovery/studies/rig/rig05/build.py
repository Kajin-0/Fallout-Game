"""Rebuild the fitted geometry from source with optional unpigmented checks."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from binding import *
from model.form import paints,groups
from model.paint import pigments,lamps,palette
from model.man import build as build_male
from kinematics import SIDES
HUMAN={'10','11','12','13'}
SHELL={'20','21','22','30','31','32','40','41','42','50','51','52'}
def clay():
    a=bpy.data.materials.new('Matte • gray')
    a.use_nodes=True
    n=a.node_tree.nodes.get('Principled BSDF')
    n.inputs['Base Color'].default_value=(.325,.318,.305,1)
    n.inputs['Roughness'].default_value=.72
    return a
def unpainted():
    m=clay()
    for k in list(palette)+'skin nail braid ochre cloth clothTrim heel welt boot lace bronze hair hairLight brow white iris pupil ear crease'.split():paints[k]=m
def suit(source):
    from model.legs import legs
    from model.arms import arms
    from model.head import head
    from model.core import core
    from model.man import continuous
    core();head();continuous(source,'buffer')
    for s,j in SIDES:arms(s,j,source);legs(s,j)
def show(look):
    keys=HUMAN if look=='human' else SHELL
    for c in sc.collection.children:
        tag=c.name.split()[0]
        if tag in ('00','01'):continue
        if tag.isnumeric():c.hide_render=c.hide_viewport=tag not in keys
    bpy.context.view_layer.update()
def displace(out,key,recipe):
    import morphology
    data=np.load(out/(key+'.npz'));ranges=read(out/(key+'-objects.json'))
    v=data['verts'];faces=data['faces']
    corrected=morphology.apply(key,v,ranges,model(),recipe['sculpt'])
    for name,l,h,_,_ in ranges:
        obj=bpy.data.objects[name];mesh=obj.data
        mesh.vertices.foreach_set('co',np.ascontiguousarray(corrected[l:h,:3]).ravel());mesh.update()
    np.savez(out/(key+'.npz'),verts=corrected,faces=faces)
    bpy.context.view_layer.update()
def get_fit(look,args):
    tag='--fit-'+look
    path=(Path(args[args.index(tag)+1]) if tag in args else ROOT/'data'/(look+'-fit.json'))
    if path.is_file():return read(path)
    return dict(pose=read(ROOT/('data/'+look+'.json')),sculpt={})
def build(out,anatomy,args):
    reset()
    if '--lit' in args:pigments()
    else:unpainted()
    lamps(sc)
    save(out/'bind.json',dict(rest=bind(),cfg={'walk':{'heel':-.118,'toe':.275}}))
    h=get_fit('human',args);a=get_fit('suit',args)
    save(out/'human.json',h['pose']);save(out/'suit.json',a['pose'])
    if '--armor' not in args:
        build_male(anatomy)
        add_action('01 • Vault • standing',{1:h['pose']})
        show('human');configure('human');act('01')
        export_mesh(out,'human',HUMAN)
        export_mesh(out,'body',{'05'})
        if h['sculpt']:
            for name in ['body','human']:displace(out,name,h)
    if '--human' not in args:
        suit(anatomy)
        add_action('02 • Armor • standing',{1:a['pose']})
        show('suit');configure();act('02')
        export_mesh(out,'suit',SHELL)
        if a['sculpt']:displace(out,'suit',a)
    print('LAYERS',list(groups),flush=True)
    view('SE');labels()
    if '--draft' not in args:store(out/'standing.blend')
if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    out=Path(args[0]).resolve();out.mkdir(exist_ok=True,parents=True)
    build(out,Path(args[1]).resolve(),args[2:])
