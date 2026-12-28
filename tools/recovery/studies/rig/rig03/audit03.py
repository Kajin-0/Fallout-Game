"""Reopen-file tests, visibility and contact diagnostics run inside Blender."""
from mathutils.bvhtree import BVHTree
import bpy
def collision(rig,cols):
    groups={}
    for o in cols['rig'].objects:
        if not o.vertex_groups:continue
        b=o.vertex_groups[0].name
        if '.' not in b:continue
        kind,side=b.split('.')
        k={'hand':'hand','forearm':'hand','thigh':'upper','foot':'boot','toe':'boot','shin':'lower'}.get(kind)
        if k:groups.setdefault(k+side,[]).append(o)
    deps=bpy.context.evaluated_depsgraph_get()
    def tree(group):
        v=[];polys=[];ids=[]
        for o in group:
            obj=o.evaluated_get(deps);mesh=obj.data;start=len(v)
            v.extend([x.co.copy() for x in mesh.vertices])
            polys.extend([tuple(start+i for i in p.vertices) for p in mesh.polygons])
            ids.extend([o.name]*len(mesh.polygons))
        return BVHTree.FromPolygons(v,polys),ids
    trees={k:tree(v) for k,v in groups.items()}
    obj={}
    for a,b in [('lowerR','lowerL'),('bootR','bootL'),('bootR','lowerL'),('bootL','lowerR'),('handR','upperR'),('handL','upperL'),('handR','lowerR'),('handL','lowerL'),('upperR','upperL')]:
        A,X=trees[a];B,Y=trees[b]
        cuts=A.overlap(B)
        if cuts:obj[a+' / '+b]=sorted(set((X[i],Y[j]) for i,j in cuts))
    return obj
def audit(g):
    out=g['out'];pose=g['pose'];save=g['save']
    c={}
    for i in range(1,9):
        pose('rig','SE'+str(i));c[i]=collision(g['rig'],g['cols'])
    save(out/'collision.json',c)
    if '--contacts' in g['argv']:return
    test(g)
import numpy as np,math,hashlib
def test(g):
    out=g['out'];pose=g['pose'];save=g['save'];rig=g['rig'];sc=g['scene'];capture=g['capture']
    m=g['matrices'];cols=g['cols'];render=g['render']
    a,=bpy.data.actions
    assert a==rig.animation_data.action and len(rig.data.bones)==27
    frames=list(range(1,32,4));checks=[]
    for fc in a.fcurves:
        assert [p.co.x for p in fc.keyframe_points]==frames
        assert all(p.interpolation=='CONSTANT' for p in fc.keyframe_points)
        assert not fc.modifiers
    assert sc.frame_end==32 and sc.render.fps==50 and not sc.render.use_motion_blur
    assert all(sc.camera.lock_location) and all(sc.camera.lock_rotation) and all(sc.camera.lock_scale)
    assert not bpy.data.libraries and not [x for x in bpy.data.images if x.source=='FILE' and not x.packed_file and x.filepath]
    mesh={}
    for s,c in cols.items():
        mesh[s]=dict(collection=c.name,count=len(c.objects),vertices=sum(len(o.data.vertices) for o in c.objects))
        assert all(o.type=='MESH' and o.parent==rig and any(k.type=='ARMATURE' and k.object==rig for k in o.modifiers) for o in c.objects)
    maxdelta=0;hashes=[];full=[];ik=0;length=0;proj=0
    for i in range(8):
        pose('rig','SE'+str(i+1));ref=m()
        hashes.append(hashlib.sha256(np.round(ref,5).tobytes()).hexdigest())
        for n in range(4):
            for sub in (0.,.5,.999):
                sc.frame_set(1+i*4+n,subframe=sub)
                maxdelta=max(maxdelta,float(np.max(np.abs(ref-m()))))
        for j,d in enumerate(g['BEARINGS']):
            k=d+str(i+1);data=[]
            for s in ['rig','blue']:
                pose(s,k);r=capture(s)
                maxdelta=max(maxdelta,float(np.max(np.abs(ref-m()))))
                data.append(r['joints'])
                ik=max(ik,r['ik']);length=max(length,r['maxBoneLengthError'])
                cam=g['camera'](0)
                for tag,v in r['local'].items():
                    x=cam@np.asarray(rig.matrix_world)@np.r_[v,1]
                    proj=max(proj,float(np.linalg.norm(x[:2]-r['features'][tag])))
            assert data[0]==data[1]
            full.append(k)
    assert len(set(hashes))==8 and maxdelta<.00001 and proj<.001
    # Reopen, edit a keyed control, render and revert it in memory. Check both
    # modifier stacks and both pixel arrays after a second key evaluation.
    fc=next(f for f in a.fcurves if f.data_path=='pose.bones["arm.R"].rotation_euler' and f.array_index==0)
    key=fc.keyframe_points[2];value=key.co.y;path=out/'control';outcomes={}
    for label,u in [('saved',value),('edit',value+math.radians(29.)),('restore',value)]:
        sc.frame_set(9)
        pb=rig.pose.bones['arm.R'];pb.rotation_euler.x=u
        pb.keyframe_insert('rotation_euler',index=0,frame=9,group='arm.R')
        fc.update();a.update_tag();rig.update_tag();sc.frame_set(1);sc.frame_set(9);rec={}
        print('CONTROL',label,u,pb.rotation_euler.x,capture('rig')['joints']['wristR'],flush=True)
        for s in ['rig','blue']:
            pose(s,'SE3');r=capture(s)
            file=path/(label+'-'+s+'.png');render(file,1,32)
            rec[s]=dict(wrist=r['joints']['wristR'],glove=r['features']['gloveR'],sha=g['digest'](file))
        assert rec['rig']['wrist']==rec['blue']['wrist']
        outcomes[label]=rec
    for s in ['rig','blue']:
        assert outcomes['saved'][s]['wrist']==outcomes['restore'][s]['wrist']
        travel=float(np.linalg.norm(np.subtract(outcomes['saved'][s]['wrist'],outcomes['edit'][s]['wrist'])))
        assert travel>10,travel
    save(out/'reopen.json',dict(fileHash=g['digest'](bpy.data.filepath),scene=sc.name,action=a.name,
        armature=rig.name,bones=len(rig.pose.bones),curves=len(a.fcurves),holds=frames,poseMatrixDigests=hashes,
        objects=mesh,materials=len(bpy.data.materials),lights=[o.name for o in sc.objects if o.type=='LIGHT'],
        camera=dict(name=sc.camera.name,scale=sc.camera.data.ortho_scale,locked=True,projectionErrorPx=proj),
        evaluations=96,commonJoints=full,largestMatrixDiff=maxdelta,ikMeters=ik,lengthErrorMeters=length,
        edited=dict(curve=fc.data_path,index=fc.array_index,frame=9,deltaDegrees=29.,travelPx=travel,results=outcomes)))
    print('AUDIT',maxdelta,ik,length,proj,travel)
