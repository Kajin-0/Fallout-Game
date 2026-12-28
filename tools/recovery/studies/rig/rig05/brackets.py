"""Mechanical return hinges for the two upper-leg guards.
The original vertices, bone lengths, and 27-bone driver are unchanged.
Both auxiliaries share the knee point with the existing upper leg and
follow that chain. No stretch or per-drawing offsets.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import *
def audit(before,after,look):
    v0,v1=[np.load(root/(look+'.npz')) for root in (before,after)]
    # The original fitting cache was triangulated before sculpting. Blender
    # updates n-gon tessellation after reopening. Check actual topology below.
    assert v0['faces'].shape==v1['faces'].shape
    for k in [0,1,2,5]:assert np.array_equal(v0['verts'][:,k],v1['verts'][:,k])
    for x,y in zip(read(before/(look+'-objects.json')),read(after/(look+'-objects.json'))):
        if x[0].startswith('Cuissard.'):
            s=x[0].split(' | ')[0][-1];assert x[3]==['thigh.'+s]
            x[3]=['bracket.'+s]
        assert x==y
def topology():
    h=hashlib.sha256()
    for ob in sorted((o for o in sc.objects if o.type=='MESH'),key=lambda o:o.name):
        data=ob.data;data.calc_loop_triangles()
        for refs,prop,q in [(data.polygons,'loop_total',1),(data.loops,'vertex_index',1),(data.loop_triangles,'vertices',3)]:
            a=np.empty(len(refs)*q,np.int32);refs.foreach_get(prop,a);h.update(a.tobytes())
    return h.hexdigest()
def hinges(before,out):
    base=bind();original=topology()
    m0={}
    for j in ('01','02'):
        act(j);m0[j]=dict(zip(R.keys(),geom()))
    rig.animation_data.action=None
    bpy.context.view_layer.objects.active=rig;rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for s,j in SIDES:
        bones=rig.data.edit_bones
        parent=bones['thigh.'+s]
        g=bones.new('bracket.'+s)
        g.head=parent.tail;g.tail=parent.tail+Vector([0,.082,0])
        g.use_connect=False;g.parent=parent;g.roll=0.
    bpy.ops.object.mode_set(mode='OBJECT')
    for s,j in SIDES:
        b=R['bracket.'+s];b.rotation_mode='XYZ';b.matrix_basis=Matrix.Identity(4)
        b['attachment']='Knee bushing. Rotates the rigid thigh guard, zero at rest.'
        for ob in sc.objects:
            if ob.name.startswith('Cuissard.'+s+' | '):
                assert len(ob.vertex_groups)==1
                ob.vertex_groups[0].name=b.name
    for k,v in base.items():assert v==bind()[k]
    for j in ('01','02'):
        act(j)
        for s,_ in SIDES:
            b=R['bracket.'+s];b.rotation_euler=(0.,0.,0.)
            b.keyframe_insert('rotation_euler',frame=1,group=b.name)
        rig.update_tag();set_frame(0);set_frame(1)
        now=dict(zip(R.keys(),geom()))
        assert max(np.max(abs(now[k]-v)) for k,v in m0[j].items())<1e-6
        for s,_ in SIDES:
            assert np.max(abs(now['bracket.'+s]-now['thigh.'+s]))<1.e-6
    for look,ids in [('human',HUMAN),('body',{'05'}),('suit',SHELL)]:
        export_mesh(out,look,ids);audit(before,out,look)
        if look!='body':save(out/(look+'.json'),read(before/(look+'.json')))
    assert topology()==original
    print('INVARIANT',original)
    act('02');show('suit');view('SE')
    store(out/'standing.blend')
if __name__=='__main__':
    hinges(Path(bpy.data.filepath).parent,Path(sys.argv[-1]))
