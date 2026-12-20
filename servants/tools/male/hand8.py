"""Probe the mounted pistol and brow sweep in 3D."""
from contacts import *
rows=[]
q=Rig('Vault')
for k,n in weapon_clips('pistol').items():
 for i in range(n):
  weapon(q,'pistol',k,i);q.settle()
  f={'take':k,'key':i}
  for j in (5,9):
   palm,fingers,_,g=hands.posed(q,j)
   x=unit(q.p[j+2]-q.p[j+1])
   f['wrist'+str(j)]=round(float(np.rad2deg(np.arccos(np.clip(-q.d[j+2][:,2]@x,-1,1)))),2)
   if j==9 and k=='Idle':
    head=q.w[:,3]>.32
    v=q.deform();t=q.faces[head[q.faces].all(1)]
    f['browDepth']=round(float(depth(v,t,palm).max()),3)
    f['sleeveDepth']=round(float(depth(v,t,v[q.w[:,10]>.5]).max()),3)
    print(k,i,np.round(q.p[10],2),np.round(q.p[11],2),f)
  rows.append(f)
for key in ('wrist5','wrist9'):
 print(key,max(rows,key=lambda t:t[key]))
(R/'proof/wrist.json').write_text(json.dumps(rows,indent=2))
