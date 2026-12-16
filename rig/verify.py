"""Check all courier keyframes in the Blender file and measure planted tread travel."""
import bpy, math
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from itertools import combinations

scene=bpy.context.scene
assert (scene.frame_start,scene.frame_end)==(1,228)
assert scene.render.resolution_x==448 and scene.render.resolution_y==336
assert not bpy.data.libraries
objects=scene.objects
def screen(v):
    uv=world_to_camera_view(scene,scene.camera,v)
    return Vector((448*uv.x,336*(1-uv.y)))
def loc(name):
    return objects[name].matrix_world.translation
def span(a,b):
    return (loc(a)-loc(b)).length
def extent(points):
    return max((p-q).length for p,q in combinations(points,2))
ranges={}
origins=[]
for f in range(1,229):
    scene.frame_set(f)
    origins.append(screen(loc('root')))
    for l,r in [('armL','armR'),('thighL','thighR')]+[(a+s,b+s) for s in 'LR'
            for a,b in [('arm','fore'),('fore','fist'),('thigh','shin'),('shin','boot')]]:
        ranges.setdefault((l,r),[]).append(span(l,r))
drift=max(max(v)-min(v) for v in ranges.values())
assert drift<1e-5 and extent(origins)<1e-4
print('Frames',len(origins),'floor anchor',tuple(round(n,3) for n in origins[0]),
      'peak span change',drift,'shoulder width',round(ranges['armL','armR'][0],4))
print('Rigid parts',sum(o.type=='MESH' for o in objects),'transform controls',sum(o.type=='EMPTY' for o in objects))
# Approximate foot slip at the middle tread over each three-frame flat-stance
# interval. This samples the authored poses, excluding heel lift and toe-off.
for height in [96,148,214]:
    slip=[[],[]]
    for row,(dx,dy) in enumerate([(42,-40),(84,0),(42,40),(-42,40),(-84,0),(-42,-40)]):
        step=Vector((dx,dy))*(height*(.48 if not dy else .425)/math.hypot(dx,1.9*dy)/8)
        for leg,offset in [('R',0),('L',4)]:
            tread=[]
            for phase in (1,2,3):
                scene.frame_set(row*38+2+phase+offset)
                p=objects['boot'+leg].matrix_world@Vector((0,0,-.145))
                tread.append(screen(p)*(height/222)+step*phase)
            slip[int(bool(dy))].append(extent(tread))
    print('Height',height,'px. Peak sampled slip in px, horizontal and diagonal',
          *(round(max(v),3) for v in slip))
