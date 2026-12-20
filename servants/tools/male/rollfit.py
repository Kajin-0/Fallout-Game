"""Refine axial roll in local space, keeping solved elbow, grip and palm fixed."""
from anatomy import *
from arms import weapon,weapon_clips
from body import play,clips
from scipy.optimize import least_squares
import sys
def fit(s):
 q=Rig(s);out={}
 for w in weapons+['body']:
  if w=='spear':continue
  cache={}
  for c,n in (clips if w=='body' else weapon_clips(w)).items():
   rows=[]
   for i in range(n):
    if w=='body':play(q,c,i)
    else:weapon(q,w,c,i)
    q.settle()
    rows.append((q.tag,q.d.copy(),q.p.copy()))
   cache[c]=rows
   stop=c.startswith('Stop')
   if stop:rows=[cache['Walk'][int(c[4:])]]+rows+[cache['Ready' if w=='spear' else 'Idle'][0]]
   if len(rows)<3:continue
   flags,d,p=zip(*rows);d=A(d);p=A(p)
   for m,arm in enumerate([5,9]):
    axis=np.diff(p[:,arm:arm+3],axis=1)
    axis/=np.linalg.norm(axis,axis=-1,keepdims=True)
    l0=d[:,arm-1:arm+3]
    def evaluate(x,detail=False):
     v=np.zeros((len(d),2));v[1:-1]=np.reshape(x,(-1,2))
     world=l0.copy()
     turn=Rot.from_rotvec(np.deg2rad((axis*v[:,:,None]).reshape(-1,3))).as_matrix()
     world[:,1:3]=turn.reshape(len(d),2,3,3)@world[:,1:3]
     local=world[:,:-1].transpose(0,1,3,2)@world[:,1:]
     step=dif(local[:-1],local[1:])
     if detail:return step.max()
     return np.r_[np.maximum(0,step-87).ravel()*2.9,np.maximum(0,dif(world[:-1],world[1:])-98).ravel()*.52,x*.28,np.diff(v,axis=0).ravel()*.08]
    x=np.zeros((len(rows)-2)*2)
    if evaluate(x,True)<99:continue
    result=least_squares(evaluate,x,bounds=(-51,51),max_nfev=22,diff_step=.001)
    if evaluate(result.x,True)>evaluate(x,True):continue
    for name,ab in zip(flags[1:-1],result.x.reshape(-1,2)):
     if abs(ab).max()<.2:continue
     out.setdefault(name,[0]*4)[m*2:m*2+2]=np.round(ab,2).tolist()
 print(s,len(out),flush=True)
 return out
if __name__=='__main__':
 fixed={k:{t:a for t,a in v.items() if t.startswith('spear/')} for k,v in axial.items()}
 axial.clear()
 # The standard body, short gloves and power shell use three hand scales.
 from concurrent.futures import ProcessPoolExecutor
 bases=['Vault','Leather','T51b']
 with ProcessPoolExecutor(3) as pool:
  data=dict(zip(bases,pool.map(fit,bases)))
 for k in bases:data[k].update(fixed[k])
 rollfile.write_text(json.dumps(data,indent=1)+'\n')
