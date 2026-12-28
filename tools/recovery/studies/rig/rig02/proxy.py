"""Blender + CPU raster shortlist. Search uses E, SE, NW, W, at 0:80:560 ms.
The two diagnostic bearings never enter this objective. No pose selection.
"""
from pathlib import Path
import numpy as np
import bpy,time,ctypes,copy,sys,math
from mathutils import Matrix
from common import HEAD,save,read
import action,gait
from random import Random
class Raster:
    def __init__(self,rig,col,so):
        bones=list(rig.pose.bones)
        self.bones=[(b,b.bone.matrix_local.inverted()) for b in bones]
        indices={b.name:i for i,b in enumerate(bones)}
        verts=[];faces=[];off=0
        for ob in col.objects:
            mesh=ob.data
            mesh.calc_loop_triangles()
            f=np.empty(len(mesh.loop_triangles)*3,dtype=np.int32)
            mesh.loop_triangles.foreach_get('vertices',f)
            groups=[indices[g.name] for g in ob.vertex_groups]
            v=[]
            for x in mesh.vertices:
                groups_v=x.groups
                assert 0<len(groups_v)<=2
                a=groups_v[0];b=groups_v[-1]
                v.append([*x.co,groups[a.group],groups[b.group],1 if len(groups_v)==1 else a.weight])
            faces.append(f+off);verts.extend(v);off+=len(v)
        self.vertices=np.ascontiguousarray(verts,dtype=np.float32)
        self.f=np.concatenate(faces)
        self.mask=np.empty((272,320),dtype=np.uint8)
        self.rig=rig
        self.m=np.empty((len(self.bones),2,4),dtype=np.float32)
        self.lib=ctypes.CDLL(so);fn=self.lib.project;fn.restype=None
        fn.argtypes=[ctypes.c_int,ctypes.c_int]+[ctypes.c_void_p]*4
        self.run=fn
        print('SEARCH vertices',len(verts),'faces',len(self.f)//3,flush=True)
    def project(self):
        view=Matrix(((-104,0,0,160),(0,104*.382683432,-104*.92387953,245)))@self.rig.matrix_world
        for i,(pb,bind) in enumerate(self.bones):
            m=view@pb.matrix@bind
            self.m[i,0]=m[0];self.m[i,1]=m[1]
        self.run(len(self.vertices),len(self.f)//3,self.vertices.ctypes.data,self.f.ctypes.data,self.m.ctypes.data,self.mask.ctypes.data)
        return self.mask
def iou(a,b):return float((a&b).sum()/(a|b).sum())
def execute(ns):
    cfg=ns['cfg'];job=ns['job'];rig=ns['rig'];cols=ns['cols'];out=ns['out']
    clock=time.perf_counter()
    targets=dict(np.load(job['ref']))
    raster={k:Raster(rig,c,job['raster']) for k,c in cols.items()}
    for col in cols.values():col.hide_viewport=True
    def apply(c,q):
        action.push(rig,c,q);bpy.context.view_layer.update()
    def walking(c):
        scores={};peak=0;worst=0;knees=[];floor=0
        # Rigid rotations of the same local poses are reused for the other profile.
        for pair in [(1,4),(2,5)]:
            for b in (0,1):
                track=gait.track(c,pair[0],pair[0],b)
                for k in range(4):
                    q=track[8*k]
                    apply(c,q)
                    tol=ns['within_rig']();peak=max(peak,tol['reachError']);knees.extend(tol['kneeFlex'])
                    for d in pair:
                        rig.rotation_euler.z=math.radians(gait.DEG[d]);bpy.context.view_layer.update()
                        mask=raster['armor'].project()
                        tag=HEAD[d]+str(k+1+b*4)
                        scores[tag]=iou(mask,targets[tag])
        values=list(scores.values())
        objective=np.mean(values)*.79+np.mean(sorted(values)[:6])*.13+.08*scores['W1']-max(0,peak-.00015)*3
        return dict(score=objective,fit=np.mean(values),min=min(values),worst=min(scores,key=scores.get),
            W1=scores['W1'],kneeRange=[min(knees),max(knees)],reachError=peak,perPose=scores)
    def neutral(c):
        scores={};width={};spans={}
        for tag in ('armor-SE','blue-SW','blue-NE'):
            suit,name=tag.split('-');d=HEAD.index(name)
            q=gait.track(c,d,d,0,148,'idle')[0];apply(c,q)
            reached=ns['within_rig']()
            mask=raster[suit].project()
            scores[tag]=iou(mask,targets[tag])
            def dims(m):
                u=np.where(m[72:109])[1];v=np.where(m[215:235])[1]
                return int(u.max()-u.min()+1),float(v[v>=160].mean()-v[v<160].mean())
            m,n=dims(mask);r,s=dims(targets[tag])
            width[tag]=m/r-1;spans[tag]=n/s-1
        x,y,z=scores.values()
        objective=.38*x+.3*y+.32*z-.75*max(0,.827-x)-.03*sum(max(0,abs(n)-.05) for n in list(width.values())+list(spans.values()))
        if job.get('preserveStance'):
            objective=.40*x+.3*y+.3*z-.85*max(0,.84-x)-.32*abs(y-z)-.13*sum(max(0,abs(n)-.046) for n in list(width.values())+list(spans.values()))
        return dict(score=objective,values=scores,width=width,stance=spans,reachError=reached['reachError'])
    rng=Random(job['seed']);trials=[];best=copy.deepcopy(cfg)
    def search(channel,reason,probes,n,manual=()):
        nonlocal best
        baseline=copy.deepcopy(best)
        fn=neutral if channel=='neutral' else walking
        # Latin hypercube including opposite boundaries for each parameter.
        samples={}
        for k,(lo,hi) in probes.items():
            vals=[lo+(hi-lo)*j/max(1,n-1) for j in range(n)]
            rng.shuffle(vals);samples[k]=vals
        changes=[{}]+list(manual)+[{k:round(v[j],5) for k,v in samples.items()} for j in range(n)]
        group=[]
        for delta in changes:
            candidate=copy.deepcopy(baseline);candidate[channel].update(delta)
            r=fn(candidate);record=dict(ix=len(trials),reason=reason,channel=channel,delta=delta,**r)
            group.append((record,candidate));trials.append(record)
        winner,best=max(group,key=lambda x:x[0]['score'])
        save(out/('pick-%02d.json'%winner['ix']),best)
        print('SEARCH',reason,winner['ix'],round(group[0][0]['score'],5),'=>',round(winner['score'],5),winner['delta'],
          'scores',winner.get('values',round(winner.get('W1',0),3)),round(time.perf_counter()-clock,2),flush=True)
    for g in job['groups']:search(**g)
    save(out/'best.json',best)
    save(out/'search-result.json',dict(trials=trials,seed=job['seed'],groups=job['groups'],base=cfg,best=best,seconds=time.perf_counter()-clock))
    print('TOTAL',len(trials),round(time.perf_counter()-clock,2),flush=True)
