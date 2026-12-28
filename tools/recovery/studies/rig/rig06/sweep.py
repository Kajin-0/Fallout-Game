"""Evaluate unintended contacts on Blender's actual deformed shell triangles.
Internal overlap of mating plates, hidden undersuit or seal is intentional."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import *
from mathutils.bvhtree import BVHTree
def group(k):
    prefix=k.split(' | ')[0].split('.')[0]
    side='.'+k.split(' | ')[0].split('.')[1] if '.' in k.split(' | ')[0] else ''
    typ={'Glove':'hand','Vambrace':'forearm','Cuissard':'thigh','Greave':'shin','Hindfoot':'foot','Toe':'toe','Pauldron':'shell',
         'Upper arm':'bicep','Dome':'head','Temple':'head','Brow':'head','Brow clasp':'head','Intake':'head','Rebreather':'head','Cuirass':'torso',
         'Pelvis':'pelvis','Hip cheeks':'pelvis','Seat':'pelvis','Backplate':'fan'}.get(prefix,None)
    if typ is None:return None
    return typ if typ in ('head','torso','pelvis','fan') else typ+side
class Collision:
    def __init__(self):
        self.items={}
        self.pairs=[('shin.R','shin.L'),('head','fan'),('thigh.R','thigh.L'),('shell.R','shell.L')]
        for s,r in [('R','L'),('L','R')]:
            def n(t):return t+'.'+s
            def v(t):return t+'.'+r
            for a in ['hand','forearm']:
                for b in ['pelvis',n('thigh'),n('shin'),'torso','fan',v('thigh')]:self.pairs.append((n(a),b))
            self.pairs+=[(n('shell'),'head'),(n('shell'),'fan'),(n('shell'),n('forearm')),(n('toe'),v('shin')),(n('foot'),v('shin')),
                         (n('shin'),v('thigh')),(n('foot'),v('toe')),(n('hand'),n('foot'))]
        self.pairs+=[('foot.L','foot.R'),('toe.R','toe.L')]
        for ob in sc.objects:
            if ob.type!='MESH':continue
            key=group(ob.name)
            if key is None:continue
            mesh=ob.data;mesh.calc_loop_triangles()
            q=np.empty((len(mesh.loop_triangles),3),dtype='i4')
            mesh.loop_triangles.foreach_get('vertices',q.ravel())
            self.items.setdefault(key,[]).append((ob,q))
    def check(self,f,detail=False):
        set_frame(f)
        dg=bpy.context.evaluated_depsgraph_get();bvh={};aabb={}
        for k,objects in self.items.items():
            vertices=[];faces=[];idx=0
            for ob,t in objects:
                ev=ob.evaluated_get(dg).data
                q=np.empty((len(ev.vertices),3),dtype='f4')
                ev.vertices.foreach_get('co',q.ravel())
                vertices.append(q);faces.append(t+idx);idx+=len(q)
            v=np.vstack(vertices);aabb[k]=v.min(0),v.max(0)
            bvh[k]=[v,np.vstack(faces)]
        def get(k):
            if isinstance(bvh[k],list):
                v,t=bvh[k];bvh[k]=BVHTree.FromPolygons(v.tolist(),t.tolist(),all_triangles=True)
            return bvh[k]
        hits={}
        for k,h in self.pairs:
            if not (np.all(aabb[k][0]<=aabb[h][1]) and np.all(aabb[h][0]<=aabb[k][1])):continue
            overlap=get(k).overlap(get(h))
            if not overlap:continue
            if detail:
                def ids(tag):
                    return np.cumsum([len(t) for ob,t in self.items[tag]])
                ix=np.searchsorted(ids(k),np.array(overlap)[:,0],side='right')
                jx=np.searchsorted(ids(h),np.array(overlap)[:,1],side='right')
                for i,j in zip(ix,jx):
                    pair=self.items[k][i][0].name+' / '+self.items[h][j][0].name
                    hits[pair]=hits.get(pair,0)+1
            else:hits[k+' / '+h]=len(overlap)
        return hits
if __name__=='__main__':
    out,a,step,end=sys.argv[sys.argv.index('--')+1:]
    show('suit');view(0);act(a);checker=Collision();series={}
    times=list(np.arange(1,float(end)+1e-7,float(step)))
    if a=='21' and float(step)<=.5:times=sorted(set(times)|{28.625,28.75,28.875})
    for u in times:
        if a=='22' and 33.<u<137.:continue  # verified duplicate of B in verify.py
        series[str(u)]=checker.check(u,True)
        print(round(float(u),3),series[str(u)],flush=True)
    save(out,dict(take=a,step=float(step),tested=checker.pairs,series=series))
