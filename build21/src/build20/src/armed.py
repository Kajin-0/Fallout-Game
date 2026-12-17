# Transfer rigid joint directions from the supplied Vault takes. Keep outfit meshes and bind lengths.
from mathutils import Quaternion as Q,Matrix as M
import json
src='../lastdraw-17/pistol/'
names=json.load(open(src+'motion.json'))['names']
acts=dict(np.load(src+'acts.npz'));acts.update(dict(np.load('../lastdraw-18/tmp/fire/fire.npz')))
base=acts['Equip'][0]
init()
scene.cycles.samples=4
arm.animation_data.action=bpy.data.actions['01 | Standing'];arm.update_tag();scene.frame_set(1);bpy.context.view_layer.update()
B=[arm.pose.bones[n] for n in names]
rest=[b.matrix.copy() for b in B]
arm.animation_data_clear()
with bpy.data.libraries.load(os.path.abspath(src+'Rig17_Vault_Pistol.blend')) as (lib,to):to.objects=['Sidearm | solid display prop']
prop=to.objects[0];scene.collection.objects.link(prop)
prop.animation_data_clear();prop.modifiers.clear();prop.parent=None
for m in prop.data.materials:
 if m and m.use_nodes:
  for name,col in [('Amber inlay',(.46,.165,.038)),('Worn edges',(.173,.179,.18)),('Blued iron',(.057,.063,.066))]:
   if m.name.startswith(name):m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*col,1)
def quat(t):return Q(t[6:]).normalized()
def place(row):
 world=[]
 for j,b in enumerate(B):
  par=b.parent;origin=rest[j].translation
  if par:
   ix=names.index(par.name);pos=world[ix]@rest[ix].inverted()@origin
  else:pos=origin+V(row[0,:3]-base[0,:3])
  delta=quat(row[j])@quat(base[j]).inverted()
  if j in [5,6,9,10,12,13,16,17]:
   ref=rest[j+1].translation-origin
   target=V(row[j+1,:3]-row[j,:3])
   delta=(delta@ref).rotation_difference(target)@delta
  w=M.LocRotScale(pos,delta@rest[j].to_quaternion(),V((1,1,1)))
  local=w
  if par:local=par.bone.matrix_local@world[ix].inverted()@w
  b.matrix_basis=b.bone.matrix_local.inverted()@local
  world.append(w)
 grip=world[7].translation
 rotation=quat(row[7])@quat(base[7]).inverted()
 prop.matrix_world=M.Translation(grip)@rotation.to_matrix().to_4x4()@M.Translation(-V(base[7,:3]))
 bpy.context.view_layer.update()
 return grip+rotation@V((-.009,.096,-.376))
ppm=164 if skin=='T51b' else 170
def muzzle(p,d):
 x,y,z=p;az=radians([150,90,30,-30,-90,-150][d])
 return [round(200+ppm*(y*sin(az)-x*cos(az)),2),round(348+ppm*((x*sin(az)+y*cos(az))*sin(radians(22.5))-z*cos(radians(22.5))),2)]
out={'Low':{},'High':{}}
for act,ids in [('High',[3,4,1,2]),('Low',[2,3,5]),('Idle',[0]),('Equip',range(6)),('Walk',range(8))]:
 for i in ids:
  if os.environ.get("FIRE_ONLY") and act not in out:continue
  prop.hide_render=act=='Equip' and i<2
  loc=place(acts[act][4*i])
  if skin=='Metal' and act=='Walk':
   mesh=bpy.data.objects[skin].evaluated_get(bpy.context.evaluated_depsgraph_get()).data
   xyz=np.empty((len(mesh.vertices),3),'f');mesh.vertices.foreach_get('co',xyz.ravel())
   row=acts[act][4*i].copy();row[0,2]-=xyz[:,2].min()
   loc=place(row)
  if act in out:out[act][str(i)]=[muzzle(loc,d) for d in range(6)]
  for d in range(6):expose(act,d,i,(400,392,348,ppm))
json.dump(out,open('art/muzzle-'+skin+'.json','w'))
