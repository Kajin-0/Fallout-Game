import bpy,numpy as np,os,json,sys
from pathlib import Path
O=Path(os.environ['O']);F=Path(os.environ['F'])
sys.path.insert(0,os.environ['M'])
import hands
scene=bpy.context.scene;actor=bpy.data.objects['Gate · Vault']
key='Vault';src=np.load(O/'Vault-skin.npz')
names=src['names'].tolist()
handObjects=['Palm.R','Palm.L']
raw=dict(np.load(O/'Vault-keys.npz'))
raw.update(dict(np.load(O/'classic-poses.npz')))
raw.update({k[:-4]+'/Run':a for k,a in np.load(F/'Vault-run.npz').items() if k.endswith('_mat')})
raw={k:v for k,v in raw.items() if '/' in k}
table=json.load(open(O/'Vault-motion.json'))
table.update(json.load(open(O/'classic.json')))
out={};count=0
assert len(raw)==len(bpy.data.actions)==108
for k,track in raw.items():
 actor.animation_data.action=bpy.data.actions[k];actor.update_tag()
 step=2 if k.endswith('/Run') else 4
 errors=[];hh=[]
 # R10's last four free slots are two separate two-key runtime
 # decelerations. Frame 41 closes each 20-key action back to zero.
 if step==2:track=np.concatenate((track[:20],track[:1]))
 for i,p in enumerate(track):
  scene.frame_set(1+step*i)
  actual=np.array([actor.pose.bones[n].matrix for n in names])
  errors.append(float(np.max(abs(actual-p))))
  count+=1
  if k not in table:continue
  for m,j in enumerate((7,11)):
   s=1-2*m
   kind=table[k][i]['hands'][m]
   a=hands.spec(key,s,kind)[2]+np.pi/2
   cs,sn=np.cos(a),np.sin(a)
   rot=np.array([[1,0,0],[0,cs,-sn],[0,sn,cs]])
   expect=hands.geometry(key,s,kind)[0]@rot@src['zero'][j,:3,:3]@p[j,:3,:3].T+p[j,:3,3]
   obj=bpy.data.objects[handObjects[m]].evaluated_get(bpy.context.evaluated_depsgraph_get())
   pts=np.empty(expect.shape,'f');obj.data.vertices.foreach_get('co',pts.ravel())
   hh.append(float(np.max(abs(expect-pts))))
 out[k]=[len(errors),max(errors),len(hh),max(hh or [0])]
print('actions',len(raw),'poses',count,'hands',sum(r[2] for r in out.values()),'worst',np.max(list(out.values()),axis=0),flush=True)
print([(k,v) for k,v in out.items() if max(v[1],v[3])>.0001][:8])
(F/'actions.json').write_text(json.dumps(out))
assert count==796+7 and max(max(v[1],v[3]) for v in out.values())<.001
