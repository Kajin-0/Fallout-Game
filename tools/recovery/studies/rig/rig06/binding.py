"""Retain the study hierarchy, retain fixed bind lengths, and express solved
controls as editable Euler and location channels. No handlers or drivers."""
import bpy
from mathutils import Euler
from stage import *
from kinematics import Bones,rest05
def model():return Bones(dict(rest=bind(),cfg={'walk':{'heel':-.12,'toe':.290}}))
def channels(sol,m,prev):
    mats,points,_,_,_=sol
    for b in R:
        tag=b.name
        if tag.startswith(('thigh.','shin.','foot.')) or tag=='ground':continue
        B=b.bone.matrix_local.to_3x3()
        if tag.startswith(('pole.','IK.')) or tag=='pelvis':
            yield tag,'location',list(B.inverted()@(Vector(points[tag])-b.bone.head_local))
        if tag.startswith('pole.'):continue
        par=Matrix(mats[m.index[b.parent.name],:,:3])
        if tag.startswith('plate.'):
            orig=Vector(points[b.parent.name])+par@(b.bone.head_local-b.parent.bone.head_local)
            yield tag,'location',list(B.inverted()@par.inverted()@(Vector(points[tag])-orig))
        local=B.inverted()@par.inverted()@Matrix(mats[m.index[tag],:,:3])@B
        e=local.to_euler('XYZ',prev.get(tag,Euler((0.,0.,0.))));prev[tag]=e.copy()
        yield tag,'rotation_euler',list(e)
def add_action(name,poses):
    a=bpy.data.actions.new(name);a.use_fake_user=True;rig.animation_data.action=a
    m=model();prev={};answers={}
    for f,pose in poses.items():
        sol=m.solve(pose);answers[f]=sol[0]
        for tag,prop,values in channels(sol,m,prev):
            setattr(R[tag],prop,values)
            R[tag].keyframe_insert(prop,frame=f,group=tag)
    for fc in a.fcurves:
        for p in fc.keyframe_points:p.interpolation='CONSTANT'
        fc.update()
    rig.update_tag();set_frame(0)
    for f,expected in answers.items():
        set_frame(f);err=np.abs(geom()-expected).max(axis=(1,2))
        print('DEFORM',f,err.max(),[(b.name,round(float(x),5)) for b,x in zip(R,err) if x>.0001])
        assert err.max()<.001
    return a
def store(path):
    sc.render.filepath='//frames/';bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(path).resolve()),compress=True,relative_remap=False)
def labels():
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                s=area.spaces.active;s.region_3d.view_perspective='CAMERA';s.region_3d.view_camera_zoom=12
                s.overlay.show_overlays=False;s.shading.type='SOLID';s.shading.color_type='MATERIAL'
                s.shading.show_cavity=True;s.shading.cavity_type='BOTH'
def export_mesh(out,look='suit',layers=None):
    out.mkdir(exist_ok=True,parents=True)
    idx={b.name:i for i,b in enumerate(R)};v=[];f=[];ranges=[]
    for ob in sorted((q for q in sc.objects if q.type=='MESH' and (layers is None or q.users_collection[0].name.split()[0] in layers)),key=lambda q:q.name):
        assert ob.parent==rig and len(ob.modifiers)==1 and ob.modifiers[0].type=='ARMATURE'
        data=ob.data;data.calc_loop_triangles()
        tri=np.empty(len(data.loop_triangles)*3,np.int32)
        data.loop_triangles.foreach_get('vertices',tri)
        start=len(v);f.append(tri.reshape(-1,3)+start)
        groups=[idx[g.name] for g in ob.vertex_groups]
        for p in data.vertices:
            g=p.groups;assert 0<len(g)<=2
            assert abs(sum(i.weight for i in g)-1)<1e-5
            v.append([*p.co,groups[g[0].group],groups[g[-1].group],1 if len(g)==1 else g[0].weight])
        ranges.append([ob.name,start,len(v),[g.name for g in ob.vertex_groups],ob.get('role','')])
    np.savez(out/(look+'.npz'),verts=np.asarray(v,'f4'),faces=np.vstack(f))
    save(out/'bind.json',dict(rest=bind(),cfg={'walk':{'heel':-.12,'toe':.290}}));save(out/(look+'-objects.json'),ranges)
    print('MESH',len(v),sum(len(a) for a in f),len(ranges),flush=True)
