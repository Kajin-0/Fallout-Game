"""Compare projected and skin-space fit using the same archived joint matrices."""
from rig import *
import sys
from scipy.spatial import cKDTree
from pathlib import Path
F=Path(os.environ["F"])
def field(v,f):
 b,c,d=v[f].transpose(1,0,2)
 return np.cross(c-b,d-b)
def checks(label):
 q=Rig('Vault')
 if not (O/'before.npz').exists():
  np.savez(O/'before.npz',v=q.r9,w=q.r9_weights,f=q.faces,uv=q.uv)
 r=np.load(O/'before.npz')
 assert np.array_equal(r['v'],q.r9) and np.array_equal(r['w'],q.r9_weights)
 delta=q.v-r['v'];dw=q.w-r['w']
 assert np.array_equal(r['uv'],q.uv) and np.array_equal(q.faces,r['f'])
 assert q.w.min()>=0 and abs(q.w.sum(1)-1).max()<1e-6
 selection=(np.linalg.norm(delta,axis=1)>1e-7)
 assert not selection[(r['v'][:,2]>=1.046)|(r['v'][:,2]<=.536)].any()
 f=q.faces[selection[q.faces].any(1)]
 a=field(r['v'],f);b=field(q.v,f)
 ratio=np.linalg.norm(b,axis=1)/np.maximum(1e-12,np.linalg.norm(a,axis=1))
 dv=np.linalg.norm(delta,axis=1)
 n=(a*b).sum(1)
 stats=dict(vertices=len(q.v),triangles=len(q.faces),affected=int(selection.sum()),maxmm=float(dv.max()*1000),
  affectedTriangles=len(f),reversals=int((n<=0).sum()),areaRatioP01P50P99=np.percentile(ratio,[1,50,99]).tolist(),
  weights=int(np.any(dw!=0,axis=1).sum()),maxWeight=float(abs(dw).max()),weightError=float(abs(q.w.sum(1)-1).max()))
 print(stats,flush=True)
 if (n<=0).any():print(r['v'][f[n<=0]].mean(1)[:6])
 arrays=dict(np.load(O/'prev/Vault-keys.npz'))
 run=np.load(Path(os.environ['R10'])/'proof/Vault-run.npz')
 for key in run.files:
  if key.endswith('_mat'):arrays[key[:-4]+'/Run']=run[key]
 for key,t in np.load(O/'Vault-classic.npz').items():arrays['classic/'+key]=t
 ids,inv=np.unique(f.ravel(),return_inverse=True);inv=inv.reshape(f.shape)
 metrics={};cases=0
 # Omit the joined saddle and compare only disconnected thigh surfaces.
 x,y,z=r['v'][ids].T
 band=(z<.781)&(z>.59)
 left=band&(x<0);right=band&(x>0)
 def measure(pos,base):
  mag=np.linalg.norm(field(pos,inv),axis=1)/np.maximum(1e-12,np.linalg.norm(base,axis=1))
  gap=cKDTree(pos[left]).query(pos[right],distance_upper_bound=.25)[0].min()
  return [round(float(min(gap,.25)*1000),2),round(float((mag<.2).mean()*100),4),round(float((mag>1.8).mean()*100),4)]
 for k,track in arrays.items():
  if '/' not in k:continue
  t=track@q.bind;cases+=len(t)
  if k.split('/')[0] not in ['body','classic','free','pistol','huntingRifle']:continue
  rows=[]
  for i,g in enumerate(t):
   results=[]
   for v,w,base in [(r['v'],r['w'],a),(q.v,q.w,b)]:
    m=(w[ids]@g[:,:3,:].reshape(20,-1)).reshape(-1,3,4)
    p=np.einsum('ijk,ik->ij',m[:,:,:3],v[ids])+m[:,:,3]
    results.append(measure(p,base))
   rows.append(results)
  metrics[k]=rows
 data=np.asarray([p for row in metrics.values() for p in row])
 stats['samples']=len(data);stats['keys']=cases
 stats['minGapMm']=data[:,:,0].min(0).tolist()
 stats['percentAreaUnder20Mean']=data[:,:,1].mean(0).tolist()
 stats['percentAreaOver180Mean']=data[:,:,2].mean(0).tolist()
 stats['percentAreaUnder20Worst']=data[:,:,1].max(0).tolist()
 print(stats,flush=True)
 for k in ['free/Run','classic/kick','body/Climb','body/RiseChest','body/Chunk']:
  v=np.asarray(metrics[k]);print(k,np.round(v.min(0)[:,0],2),np.round(v.max(0)[:,1],3))
 (O/(label+'-pose.json')).write_text(json.dumps(metrics))
 (O/(label+'-geom.json')).write_text(json.dumps(stats,indent=1))
 if label=='final':
  assert stats['reversals']==0
  np.savez_compressed(F/'Vault-R14.npz',delta=delta,weights=dw,ids=ids)
if __name__=='__main__':checks(sys.argv[1])
