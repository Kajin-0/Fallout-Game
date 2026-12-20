"""Convert the local differential sleeve solve to editable pre-skin shapes."""
from rig import *
from arms import weapon
def shapes():
 q=Rig('Vault')
 result=[];expected=[]
 for i in range(11):
  weapon(q,'pistol','Idle',i)
  q.settle()
  t=q.matrices()@q.bind
  X=(q.w@t[:,:3].reshape(20,-1).astype('f')).reshape(-1,3,4)
  linear=np.einsum('ijk,ik->ij',X[:,:,:3],q.v)+X[:,:,3]
  skin=q.skin()
  floor=min(skin[:,2].min(),hands.combine(q)[0][:,2].min())
  expected.append(skin-[0,0,floor])
  if 0<i<10:
   idx=q.sleeve.ids
   delta=np.linalg.solve(X[idx,:,:3].astype(float),(skin-linear)[idx,:,None])[:,:,0]
   result.append(delta)
 data=A(result,'f')
 assert np.isfinite(data).all()
 print('Sleeve shapes',data.shape,'largest pre-skin displacement mm',np.linalg.norm(data,axis=2).max()*1000)
 np.savez_compressed(O/'sleeve.npz',ids=idx,offset=data)
 np.save(O/'wipe.npy',A(expected,'f'))
if __name__=='__main__':shapes()
