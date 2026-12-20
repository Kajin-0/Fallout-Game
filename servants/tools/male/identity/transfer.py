"""Transfer collar weights and audit all legacy, motion and run bind transforms."""
from registry import *
from scipy.spatial import cKDTree
q=Rig('Vault')
def directions(v):
 a,b,c=v[faces].transpose(1,0,2)
 return unit(np.cross(b-a,c-a))
report={}
s=np.array([m for k,m,meta,ppm,rows in frames('Vault')])@q.bind
for i in range(4):
 v=make(i)[0];x,y,z=v.T
 # Move only the hidden neck end into the suit. The neck overlaps the donor
 # between the gold collar and the jaw. The jaw and cranium remain rigid.
 v[:,1]+=.016*ease((1.56-z)/.042)
 inside=(q.v[:,2]>1.46)&(q.v[:,2]<1.595)&(abs(q.v[:,0])<.091)&(q.v[:,1]>-.11)
 d,j=cKDTree(q.v[inside]).query(v,k=5)
 a=1/(d+.0008)**2;a/=a.sum(1,keepdims=True)
 local=(q.w[inside][j]*a[:,:,None]).sum(1)
 w=.18*local+.82*q.w[inside][j[:,0]]
 w[:,4:]=0;w/=w.sum(1,keepdims=True)
 t=ease((z-1.562)/.039)
 t=np.maximum(t,ease((y-.056)/.024)*ease((z-1.54)/.029))
 w*=1-t[:,None];w[:,3]+=t
 seam=(abs(z-1.555)<.007)&(y<.056)
 jaw=(y>.084)&(z>1.57)
 # Compare the transferred seam against its nearest donor at each pose,
 # removing shared head rotation from the rest separation.
 a=v[seam];b=q.v[inside][j[seam,0]]
 wa=w[seam];wb=q.w[inside][j[seam,0]]
 def placed(p,weight):
  r=np.einsum('nb,kbij->knij',weight[:,:4],s[:,:4,:3,:],optimize=True)
  return np.einsum('knij,nj->kni',r,np.c_[p,np.ones(len(p))],optimize=True)
 gap=np.linalg.norm(placed(a,wa)-placed(b,wb),axis=2)
 delta=abs(gap-np.linalg.norm(a-b,axis=1))*1000
 dot=np.sum(directions(v)*directions(fit(xyz)),1)
 stats=dict(vertices=len(v),flips=int((dot<0).sum()),sumError=float(abs(w.sum(1)-1).max()),jawMin=float(w[jaw,3].min()),seamPoints=int(seam.sum()),samples=len(s),p95mm=float(np.percentile(delta,95)),maxmm=float(delta.max()))
 print(i,stats)
 assert stats['flips']==0 and stats['sumError']<.0001
 report['ABCD'[i]]=stats
 np.savez(O/f'shape{i}.npz',v=v,basis=fit(xyz),w=w[:,:4],faces=base['f'],uv=base['uv'])
(F/'rig.json').write_text(json.dumps(report,indent=2))
