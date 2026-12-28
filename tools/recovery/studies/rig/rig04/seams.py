"""Evaluated shape evidence including fine parts. A surface intersection here
usually means two parts are assembled. Test unintended contacts separately."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from stage import *
from mathutils.bvhtree import BVHTree
import bmesh
def scan(eps):
    dg=bpy.context.evaluated_depsgraph_get()
    trees={};boxes=[];openmesh={};roots={}
    for ob in sorted((q for q in sc.objects if q.type=='MESH'),key=lambda q:q.name):
        key=ob.name;ev=ob.evaluated_get(dg);mesh=ev.data
        trees[key]=BVHTree.FromObject(ob,dg,epsilon=eps)
        boxes.append(np.array([np.min(ev.bound_box,0)-eps,np.max(ev.bound_box,0)+eps]))
        bm=bmesh.new();bm.from_mesh(mesh)
        n=sum(1 for e in bm.edges if not e.is_manifold)
        if n:openmesh[key]=n
        bm.free();roots[key]=key
    b=np.array(boxes);keys=list(trees)
    def root(k):
        while k!=roots[k]:
            roots[k]=roots[roots[k]]
            k=roots[k]
        return k
    for i,k in enumerate(keys):
        for j in np.where(((b[i,1]>=b[:i,0])&(b[i,0]<=b[:i,1])).all(-1))[0]:
            h=keys[j];a=root(k);c=root(h)
            if a!=c and trees[k].overlap(trees[h]):roots[a]=c
    groups={}
    for k in keys:groups.setdefault(root(k),[]).append(k)
    found=sorted(groups.values(),key=len,reverse=True)
    return dict(epsilonPerObject=eps,mainCount=len(found[0]),objectCount=len(keys),separated=found[1:],boundaryEdges=openmesh)
if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    act(args[1] if len(args)>1 else 'C',float(args[2]) if len(args)>2 else 1);view(0)
    info=scan(float(args[3]) if len(args)>3 else .0006)
    save(args[0],info);print('MAIN',info['mainCount'],info['objectCount'],'OPEN',len(info['boundaryEdges']),'SEPARATE',len(info['separated']))
