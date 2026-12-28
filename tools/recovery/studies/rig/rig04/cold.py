"""A short, stand-alone reopen and render test for a moved source tree."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from binding import *
from animate import find
def equivalent(source,rebuilt,manifest):
    # BMesh may return the same bevel in a different order after a new
    # construction. Keep the original raw hash test for any relocated blend.
    reference=np.load(source)
    assert hashlib.sha256(reference['verts'].tobytes()).hexdigest()==manifest['vertexSha']
    assert hashlib.sha256(reference['faces'].tobytes()).hexdigest()==manifest['triangleSha']
    table=read(ROOT/'data/geometry/objects.json')
    a,b=reference['verts'],rebuilt['verts']
    assert a.shape==b.shape and reference['faces'].shape==rebuilt['faces'].shape
    order=np.arange(len(b),dtype=np.int32)
    for name,lo,hi,bones,tag in table:
        if np.array_equal(a[lo:hi],b[lo:hi]):continue
        x=a[lo:hi];y=b[lo:hi]
        # A one-to-one vertex correspondence inside the same named part.
        # The 1e-6 bound is in scene units, about 0.0001 native pixel.
        for n,v in enumerate(y):
            if np.max(np.abs(v-x[n]))<1.e-6:continue
            closest=int(np.argmin(np.sum((x-v)**2,axis=1)))
            order[lo+n]=lo+closest
    assert len(np.unique(order))==len(order)
    assert np.array_equal(a[order,3:],b[:,3:])
    difference=float(np.abs(a[order,:3]-b[:,:3]).max())
    assert difference<1.e-6,difference
    def oriented(f):
        # Rotate vertex triples, retaining the direction of winding.
        q=f[np.arange(len(f))[:,None],(np.argmin(f,axis=1)[:,None]+np.arange(3))%3]
        return q[np.lexsort(q[:,::-1].T)]
    assert np.array_equal(oriented(reference['faces']),oriented(order[rebuilt['faces']]))
    return dict(maxBindError=difference,triangleWinding=True,weights=True,
       reorderedVertices=int(np.count_nonzero(order!=np.arange(len(b)))))
def main(path):
    assert '--disable-autoexec' in sys.argv
    path.mkdir(exist_ok=True,parents=True)
    q=read(ROOT/'review/checks/reopened.json')
    assert not bpy.utils.blend_paths(absolute=True,packed=False)
    packed={i.name:hashlib.sha256(i.packed_file.data).hexdigest() for i in bpy.data.images if i.type=='IMAGE'}
    assert packed=={n:i['sha256'] for n,i in q['files'].items()}
    assert len(R)==27 and len(bpy.data.armatures)==1 and len(bpy.data.actions)==4
    assert not rig.animation_data.drivers
    assert set(R.keys())==set(q['bones'])
    view(0);act('C');c=geom()
    export_mesh(path)
    x=np.load(path/'armor.npz')
    vertex=hashlib.sha256(x['verts'].tobytes()).hexdigest()
    triangle=hashlib.sha256(x['faces'].tobytes()).hexdigest()
    rebuild='--rebuilt' in sys.argv
    if not rebuild:
        assert sha(bpy.data.filepath)==q['source']
        assert vertex==q['vertexSha'] and triangle==q['triangleSha']
    assert read(path/'objects.json')==read(ROOT/'data/geometry/objects.json')
    eq=equivalent(ROOT/'data/geometry/bind.npz',x,q)
    assert read(path/'bind.json')['rest']==q['bones']
    a=[]
    act('A')
    for f in range(1,33,4):set_frame(f);a.append(geom())
    act('B');e=0.
    for i in range(9):
        set_frame(1+4*i);e=max(e,float(abs(a[i%8]-geom()).max()))
    assert e<1.e-5
    act('D',169);m=geom();m[:,:,3]-=np.asarray(R['ground'].head)
    d=float(abs(c-m).max())
    assert d<1.e-5
    configure('walk')
    for tag,key,direction,f in [('A','SE3','SE',9),('A','NE1','NE',1),('B','SE3_5','SE',11)]:
        act(tag,f);view(direction,True)
        render(path/(key+'.png'),22,False)
    save(path/'cold.json',dict(source=sha(bpy.data.filepath),vertex=vertex,triangles=triangle,autoexec=False,
      packedImages=packed,external=bpy.utils.blend_paths(absolute=True,packed=False),actions=sorted(a.name for a in bpy.data.actions),
      rebuilt=rebuild,mesh=eq,maxRepeatError=e,endpointError=d))
if __name__=='__main__':main(Path(sys.argv[sys.argv.index('--')+1]))
