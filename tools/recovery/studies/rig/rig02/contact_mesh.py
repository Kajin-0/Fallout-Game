"""Triangle overlap tests on the saved binding at geometric extrema."""
import numpy as np,time,math,bpy
from mathutils.bvhtree import BVHTree
from common import save
import gait as G
def execute(ns):
    job=ns['job'];cfg=ns['cfg'];out=ns['out'];clock=time.perf_counter()
    allrows={}
    tracks={}
    for suit,col in ns['cols'].items():
        groups={}
        for ob in col.objects:
            names=[g.name for g in ob.vertex_groups]
            tag=None
            for side,_ in G.SIDES:
                for key,bones in [('boot',['foot','toe']),('leg',['shin','thigh']),('glove',['hand','forearm'])]:
                    if any(b+'.'+side in names for b in bones):tag=key+side
            if tag:groups[ob]=tag
        records={}
        for label,r in job['cases'].items():
            c=r['item'];t=r['t'];mode=c['mode'];i=c['side']
            key=c['key']
            if key not in tracks:tracks[key]=G.track(cfg,c['inc'],c['out'],i,c['height'],mode)
            q=tracks[key][t//10]
            k=(t//10+i*32)%64
            if mode=='idle' or mode=='start' and not t:k=-1
            if mode=='stop':k=-1 if t>=280 else i*32
            ns['active'](suit,q,k)
            dep=bpy.context.evaluated_depsgraph_get()
            clouds={};tri={};names={};rest={}
            for ob,tag in groups.items():
                data=ob.evaluated_get(dep).data
                f=data.loop_triangles
                if not len(f):data.calc_loop_triangles();f=data.loop_triangles
                verts=np.empty(len(data.vertices)*3,dtype=np.float32)
                ijk=np.empty(len(f)*3,dtype=np.int32)
                data.vertices.foreach_get('co',verts);f.foreach_get('vertices',ijk)
                clouds.setdefault(tag,[]);tri.setdefault(tag,[]);names.setdefault(tag,[])
                offset=sum(map(len,clouds[tag]))
                if job.get('inspect'):
                    raw=np.empty_like(verts);ob.data.vertices.foreach_get('co',raw)
                    rest.setdefault(tag,[]).append(raw.reshape(-1,3))
                clouds[tag].append(verts.reshape(-1,3));tri[tag].append(ijk.reshape(-1,3)+offset)
                names[tag].extend([ob.name]*len(f))
            coords={k:np.concatenate(v) for k,v in clouds.items()}
            bvh={};bounds={k:(v.min(axis=0),v.max(axis=0)) for k,v in coords.items()}
            def mesh(k):
                if k not in bvh:bvh[k]=BVHTree.FromPolygons(coords[k].tolist(),np.concatenate(tri[k]).tolist(),all_triangles=True)
                return bvh[k]
            issues={}
            for a,b in [('bootR','bootL'),('bootR','legL'),('bootL','legR'),('legR','legL'),('gloveR','legR'),('gloveL','legL')]:
                if job.get('hands') and not a.startswith('glove'):continue
                if (bounds[a][0]>bounds[b][1]).any() or (bounds[b][0]>bounds[a][1]).any():continue
                collisions=mesh(a).overlap(mesh(b))
                if collisions:
                    suffix=a+'-'+b
                    pairs={}
                    for ii,jj in collisions:
                        n=names[a][ii]+' / '+names[b][jj]
                        pairs[n]=pairs.get(n,0)+1
                    issues[suffix]=pairs
                    if job.get('inspect'):
                        for z,ix in ((a,0),(b,1)):
                            ids=np.concatenate(tri[z])[[p[ix] for p in collisions]]
                            C=np.concatenate(rest[z])[ids].mean(axis=1)
                            U=coords[z][ids].mean(axis=1)
                            print('RESULT',label,suit,z,np.round(C.min(axis=0),3),np.round(C.max(axis=0),3),'z',round(float(U[:,2].mean()),3))
            records[label]=dict(overlaps=issues,floor={k:float(bounds[k][0][2]) for k in ('bootL','bootR')})
        allrows[suit]=records
        print('RESULT',suit,len(records),sum(bool(r['overlaps']) for r in records.values()),flush=True)
    save(out/'mesh.json',dict(tested=allrows,plan=job,seconds=time.perf_counter()-clock))
