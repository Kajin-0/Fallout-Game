"""Measure evaluated Blender geometry, including interkeys and local normals."""
from study9 import *
from contacts import depth
from bake import ptr
import ctypes as C,csv
lib9=C.CDLL(str(O/'diagnostic.so'))
def raster(v,t,d,width=408):
 v=np.ascontiguousarray(v,'f');t=np.ascontiguousarray(t,'i')
 ids=np.full((720,width),-1,'i')
 lib9.labels(ptr(v),len(v),ptr(t),len(t),ptr(cams),d,ptr(ids),width)
 return ids
def norm(x):return np.linalg.norm(x,axis=-1)
def normalize(x):return x/np.maximum(1e-8,norm(x)[...,None])
def measures(v,t):
 a,b,c=v[t].transpose(1,0,2)
 return np.stack([norm(b-a),norm(c-b),norm(a-c)],1),np.cross(b-a,c-a)
def get(ed):
 data=np.load(O/(ed+'-evaluated.npz'))
 return data['w'],data['v'],data['joints'],data['hands'],data['skin']
def record(ed,q):
 w,basis,joints,handsL,skin=get(ed)
 t=q.faces
 x,y,z=q.basis.T
 scope=(x<-.105)&(z>1.035)&(z<1.553)
 rest,normals=measures(basis,t)
 zone=scope[t].all(1)&(norm(measures(q.basis,t)[1])>1.e-6)
 arm=t[zone];baseA=rest[zone]
 proper=normalize(normals[zone])
 axisWeights=w[arm].mean(1)
 influence=q.w[:,9:11].sum(1)
 fore=q.w[:,10]>.52
 head=q.w[:,3]>.5;torso=(x>-.102)&(abs(x)<.15)&(z>1.01)&(z<1.52)
 chest=t[torso[t].all(1)];skull=t[head[t].all(1)]
 belt=(abs(x)<.059)&(z>1.10)&(z<1.4)&(y>.097)
 back=(abs(x)<.10)&(z>1.19)&(z<1.43)&(y<-.09)
 heel=(z<.046)
 rows=[]
 base=q.basis
 vnames=['elbow','cuff','hand']
 for k,(Mtx,v,hand) in enumerate(zip(joints,skin,handsL)):
  lengths,n=measures(v,arm)
  stretch=(lengths/np.maximum(.002,baseA)).max(1)
  X=Mtx@q.bind
  predicted=(axisWeights@X[:,:3,:3].reshape(20,9)).reshape(-1,3,3)
  normalref=np.einsum('ijk,ik->ij',predicted,proper)
  facing=(normalize(normalref)*normalize(n)).sum(1)
  R=X[:,:3,:3]
  L=w@X[:,:3].reshape(20,-1)
  def linear(b):
   return np.einsum('ijk,ik->ij',L.reshape(-1,3,4)[:,:,:3],b)+L.reshape(-1,3,4)[:,:,3]
  def strain(b):
   ra,_=measures(b,arm);rr,_=measures(linear(b),arm)
   return float((rr/np.maximum(.002,ra)).max())
  if k:
   deg=Rot.from_matrix(Mtx[:,:3,:3]@joints[k-1,:,:3,:3].transpose(0,2,1)).magnitude()*180/np.pi
   delta=norm((v-skin[k-1])[scope])
  else:deg=np.zeros(20);delta=np.zeros(1)
  shoulder,elbow,cuff=Mtx[9:12,:3,3]
  palm=hand[:96].mean(0)
  flex=np.rad2deg(np.arccos(np.clip(unit(elbow-shoulder)@unit(cuff-elbow),-1,1)))
  uid=norm(hand-cuff).argmin()
  # Signed distances use a three-direction closed-ray test. The neck opening
  # is remote from the forehead, so also record unsigned closest points.
  from scipy.spatial import cKDTree
  kd=cKDTree(v[head])
  forepoints=v[fore]
  cuffskin=v[w[:,10]>.95]
  seam=cKDTree(cuffskin).query(hand[:32])[0].min()
  row=dict(version=ed,key=k/4,stretch=stretch.max(),p99=np.percentile(stretch,99),over3=(stretch>3).sum(),
    reversedProxy=(facing<0).sum(),areaUnder10pct=(norm(n)<.10*norm(normals[zone])).sum(),
    rawStretch=strain(base),linearStretch=strain(basis),elbowDeg=flex,
    armStep=deg[9],foreStep=deg[10],wristStep=deg[11],
    handToHead=depth(v,skull,hand).max(),sleeveToHead=depth(v,skull,forepoints).max(),
    handToChest=depth(v,chest,hand).max(),foreToChest=depth(v,chest,forepoints).max(),
    nearestHeadMM=1000*min(kd.query(hand)[0].min(),kd.query(forepoints)[0].min()),cuffSeamMM=1000*seam,
    radiusMM=1000*np.median(norm(v[(abs(z-1.201)<.015)&(influence>.8)]-elbow)),
    travelMM=1000*delta.max(),bootShiftMM=1000*norm((v-skin[0])[heel]).max(),
    placketArmPct=100*w[belt,9:11].sum(1).max(),numberArmPct=100*w[back,9:11].sum(1).max())
  rows.append({key:(round(float(u),5) if key!='version' else u) for key,u in row.items()})
  if k in [4,8,16,24,28]:
   np.savez(O/(ed+'-'+str(k)+'.npz'),f=facing,r=stretch,mask=zone)
 print(ed,'selected triangles',len(arm),'maxima', {k:max(r[k] for r in rows) for k in rows[0] if k!='version'},flush=True)
 return rows
def diagnostic(q,records):
 # Constant grey, body weights and engineering strain share the same projection.
 out=Image.new('RGB',(7*460,8*329),'#2a2d2e')
 labels=['Encoded','Matte geometry','Rig axes','Spine / arm / fore','Edge stretch','Normal agreement','Unlit parts']
 for i,(d,k) in enumerate([(5,1),(3,2),(4,4),(0,6)]):
  for j,ed in enumerate(['R8','R9']):
   w,basis,joints,h,skin=get(ed)
   v=skin[4*k];t=q.faces
   lt=hands.geometry('Vault',-1,'wipe')[1]
   V=np.vstack([v,h[4*k]]);T=np.vstack([t,lt+len(v)])
   ids=raster(V,T,d,576)
   x=288;y=154
   mask=ids>=0
   data=np.load(O/(ed+'-'+str(4*k)+'.npz'))
   _,n=measures(V,T)
   diffuse=normalize(n)@normalize(cams[d]+[0,0,1.])
   shade=(.33+.64*abs(diffuse))
   colors=np.repeat(shade[:,None],3,axis=1)*238
   for m in range(7):
    bg=np.zeros((*ids.shape,3),'B');bg[:]=[95,91,84]
    c=colors.copy()
    if m==6:
     c[:len(t)]=[82,104,144]
     c[:len(t)][w[t,3].mean(1)>.45]=[140,124,99]
     c[:len(t)][q.w[t,9:11].sum(2).mean(1)>.50]=[99,155,175]
     c[len(t):]=[246,191,111]
    if m==3:
     weights=w[t].mean(1)
     c[:len(t)]=np.stack([weights[:,1]+weights[:,8],weights[:,9],weights[:,10]],1)*190+42
    elif m in [4,5]:
     zone=np.flatnonzero(data['mask'])
     a=data['r'] if m==4 else 1-data['f']
     hot=np.clip((a-1)/2 if m==4 else a,0,1)
     c[zone]=A([45,132,133])+(A([253,94,40])-A([45,132,133]))*hot[:,None]
    bg[mask]=c[ids[mask]].clip(0,255).astype('B')
    if not m:
     entry=r8(d,k) if not j else frame(table['pistol/Idle'][k][d])
     b=draw(entry,360,576,720).convert('RGB')
    else:b=Image.fromarray(bg)
    if m==2:
     p=(joints[4*k,8:12,:3,3]@project[d].T*360+[288,644])
     dr=ImageDraw.Draw(b)
     dr.line(list(map(tuple,p)),(249,201,98),4)
     for a,u in zip(p,joints[4*k,8:12,:3,:3]):
      dr.ellipse([*(a-5),*(a+5)],fill='#db7437')
      for axis,col in zip(u.T,['#fb8264','#a9f76d','#7dcdeb']):dr.line([tuple(a),tuple(a+project[d]@axis*30)],col,3)
    ox=m*460;oy=(2*i+j)*329
    out.paste(b.crop((x-229,y-151,x+229,y+151)),(ox,oy+24))
    text(ImageDraw.Draw(out),(ox+6,oy+3),f'{ed}  {names[d]} {k}    {labels[m]}',14)
 out.save(F/'diagnostic.png')
if __name__=='__main__':
 q=Rig('Vault')
 if len(sys.argv)>1:
  records=record(sys.argv[1],q)
  with (F/(sys.argv[1]+'-mesh.csv')).open('w') as stream:
   writer=csv.DictWriter(stream,fieldnames=list(records[0]));writer.writeheader();writer.writerows(records)
 else:diagnostic(q,None)
