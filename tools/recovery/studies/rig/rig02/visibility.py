"""Reopen the file and project exact mesh depth, once for each selected plate.
The two isolated-shoe buffers are only an occlusion check and a sampling mask.
Pixel translations are recovered separately from the shipping Chromium image.
"""
import bpy,numpy as np,sys,ctypes as C
from pathlib import Path
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
import action,gait as G
from common import *
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
fill=C.CDLL(str(out/'depth.so')).fill
fill.restype=None;fill.argtypes=[C.c_int,C.c_int]+[C.c_void_p]*4
scene=bpy.context.scene
rig,=[o for o in scene.objects if o.type=='ARMATURE']
cfg=json.loads(bpy.data.texts['fit.json'].as_string())
refs=action.reference(cfg)
plans=read(out/'plates.json');assets={}
full='--full' in sys.argv
cols={key:next(col for col in scene.collection.children if col.name.startswith(prefix)) for key,prefix in [('armor','A '),('blue','B ')]}
def show(k):
    for name,c in cols.items():c.hide_render=c.hide_viewport=k!=name
    bpy.context.view_layer.update()
def geometry(suit,clip,t):
    i=clip['side'];mode=clip['mode']
    key=clip['key']
    if key not in tracks:tracks[key]=G.track(cfg,clip['inc'],clip['out'],i,clip['height'],mode)
    q=tracks[key][t//10]
    f=(t//10+i*32)%64
    if mode=='idle' or mode=='start' and not t:f=-1
    if mode=='stop':f=-1 if t>=280 else i*32
    scene.frame_set(1 if f<0 else 5+f//2,subframe=0 if f<0 else (f%2)*.5)
    action.push(rig,cfg,q,original=refs[f+1]);bpy.context.view_layer.update()
    dep=bpy.context.evaluated_depsgraph_get()
    z=np.full((3,640,640),-1e9,dtype='f4');mask=np.zeros(z.shape,dtype='uint8')
    # World X is screen-left, positive Y toward lens. Near is positive.
    sine,cosine=math.sin(math.pi/8),math.cos(math.pi/8)
    project=np.array([[-208,0,0,320],[0,208*sine,-208*cosine,490],[0,cosine,sine,0]],np.float32)
    for obj in cols[suit].objects:
        ob=obj.evaluated_get(dep);geo=ob.data
        if obj not in assets:
            keys={g.name for g in obj.vertex_groups}
            side=next((i+1 for i,k in enumerate(('L','R')) if 'foot.'+k in keys or 'toe.'+k in keys),0)
            f3=geo.loop_triangles
            if not len(f3):geo.calc_loop_triangles();f3=geo.loop_triangles
            tri=np.empty(len(f3)*3,np.int32);f3.foreach_get('vertices',tri)
            raw=np.empty(len(obj.data.vertices)*3,np.float32);obj.data.vertices.foreach_get('co',raw)
            assets[obj]=side,tri,raw.reshape(-1,3)
        side,tri,rest=assets[obj]
        xyz=np.empty(len(geo.vertices)*3,np.float32)
        geo.vertices.foreach_get('co',xyz)
        assert xyz.size==rest.size
        m=project@np.asarray(ob.matrix_world,np.float32)
        pts=np.empty((len(rest),5),np.float32)
        pts[:,:3]=xyz.reshape(-1,3)@m[:,:3].T+m[:,3]
        if not full and pts[:,1].max()<255:continue
        pts[:,3:]=rest[:,1:]
        fill(len(tri)//3,side,pts.ctypes.data,tri.ctypes.data,z.ctypes.data,mask.ctypes.data)
    if full:
        return (z[0]>-1e8).reshape(320,2,320,2).sum(axis=(1,3),dtype=np.uint8)
    return mask
tracks={};t0=time.perf_counter()
cache=out/'masks';cache.mkdir(exist_ok=True)
for suit in cols:
    show(suit);n=0
    for tag,rec in plans.items():
        if rec['suit']!=suit:continue
        dest=cache/(tag+'.npz')
        if dest.exists():continue
        m=geometry(suit,rec['clip'],rec['t'])
        np.savez_compressed(dest,mask=m)
        n+=1
    print('VISIBLE',suit,n,round(time.perf_counter()-t0,2),flush=True)
