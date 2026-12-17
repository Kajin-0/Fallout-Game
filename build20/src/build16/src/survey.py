import bpy, numpy as np, os
for k,f in [('Vault','Shift13_Vault'),('Leather','Shift14_Leather'),('T51b','Shift13_T51b'),('Jacket','Rig15_Jacket'),('Combat','Rig15_Combat')]:
 bpy.ops.wm.open_mainfile(filepath=os.path.abspath(('source13/' if k=='T51b' else '../lastdraw-15-build/')+f+'.blend'),use_scripts=False)
 s=bpy.context.scene;a=next(o for o in s.objects if o.type=='ARMATURE');a.animation_data.action=bpy.data.actions['01 | Standing'];s.frame_set(1)
 print(k,[(o.name,len(o.data.vertices))for o in s.objects if o.type=='MESH'])
 if k in ['Vault','T51b']:
  for b in a.pose.bones:print(b.name,np.round(b.head,3))
 if k=='T51b': continue
 o=max([o for o in s.objects if o.type=='MESH'],key=lambda o:len(o.data.vertices));print(o.matrix_world, [g.name for g in o.vertex_groups])
 p=np.zeros(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',p);p=p.reshape(-1,3);x,y,z=p.T
 print('bounds',p.min(0),p.max(0))
 if k not in ['Vault','Leather']:continue
 w=np.zeros((len(p),len(o.vertex_groups)),np.float32)
 for i,v in enumerate(o.data.vertices):
  for g in v.groups:w[i,g.group]=g.weight
 e=np.zeros(len(o.data.edges)*2,np.int32);o.data.edges.foreach_get('vertices',e)
 np.savez('art/'+k,p=p,w=w,e=e.reshape(-1,2))
 for h in [1.06,1.16,1.25,1.30,1.34,1.38,1.42,1.46,1.50,1.54]:
  mask=(abs(z-h)<.012)
  if (mask&(abs(x)>.2)).any():print(h, np.round([np.percentile(abs(x[mask]),99.8),*np.percentile(y[mask&(abs(x)<.16)],[.5,99.5]),*np.percentile(y[mask&(abs(x)>.2)],[.5,99.5])],4))
