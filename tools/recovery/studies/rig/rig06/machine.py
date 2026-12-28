"""Apply one cut to the actual weighted control geometry and bake the two takes."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import *
from animate import add,resources
where,dest,plan,saved=map(Path,sys.argv[sys.argv.index('--')+1:])
path=ROOT/'data/walk-fit.json'
assert sha(bpy.data.filepath)=='ddf02e5fe8fd61cd8fb0cefea1e45393febe044604e95844a3191aa3e8fc4a7f'
assert read(where/'bind.json')['rest']==bind()
rig.animation_data.action=None
for items in [bpy.data.actions,bpy.data.texts,sc.timeline_markers]:
    for item in list(items):items.remove(item)
rig.data.name='06 • shared pivots'
rig.location=(0.,0.,0.);rig.rotation_euler=(0.,0.,0.)
R['ground'].location=(0.,0.,0.)
for look,num,name,layers in (('human','01','Vault 13',HUMAN),('suit','02','T-51b',SHELL)):
    show(look)
    v=np.load(where/(look+'.npz'))['verts']
    assert read(where/(look+'.json'))==read(ROOT/('data/'+look+'-fit.json'))['pose']
    for ob,l,r,*_ in read(where/(look+'-objects.json')):
        geo=bpy.data.objects[ob].data
        assert len(geo.vertices)==r-l and geo.users==1
        geo.vertices.foreach_set('co',np.ascontiguousarray(v[l:r,:3]).ravel())
        geo.update()
    bpy.context.view_layer.update()
    export_mesh(saved,look,layers)
    assert np.array_equal(v,np.load(saved/(look+'.npz'))['verts'])
    add_action(num+' • '+name+' / standing',{1:read(where/(look+'.json'))})
export_mesh(saved,'body',{'05'})
assert np.array_equal(np.load(where/'body.npz')['verts'],np.load(saved/'body.npz')['verts'])
save(plan,{('human' if h else 'suit'):add(h,path) for h in [True,False]})
resources(path)
for n in ('human','suit'):
    txt=bpy.data.texts.new('Fit • '+n+'.json')
    txt.write((ROOT/('data/'+n+'-fit.json')).read_text())
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
dest.parent.mkdir(exist_ok=True,parents=True)
store(dest)
print('SAVED',dest,sha(dest))
