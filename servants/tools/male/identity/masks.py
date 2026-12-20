"""Project visible old skin, removal and foreground spans from evaluated triangles."""
from registry import *
import hands,struct,base64,zlib,time
from rig import rot
from props import model
from functools import lru_cache
from scipy.ndimage import maximum_filter,minimum_filter
from PIL import ImageFilter
@lru_cache(2)
def sheet(path):return Image.open(art/path).convert('RGBA')
def material(q):
 x,y,z=q.v[q.faces].mean(1).T
 w=q.w[q.faces].mean(1)
 arm=(abs(x)>.174)&(z<1.526)&(z>.734)
 h=(abs(x)<.113)&(z>1.577)&(y>-.132)&(w[:,3]>.28)
 neck=(abs(x)<.165)&(z>1.405)&(y>-.11)
 # The suit's gold piping and leather yoke both have a warm hue. Limit
 # exposed skin to their material boundaries before sampling lit colors.
 if q.name=='Vault':
  a=q.uv.mean(1)
  mask=np.array(Image.open(Q/'surfaces/material.png'))
  code=mask[((1-a[:,1])*4095).astype(int),(a[:,0]*4095).astype(int)]
  h&=(code==70)|(code==40)|(z>1.59)
  neck&=code==70
 if q.name=='Peasant':
  h&=z>1.61;arm&=z<1.043;neck&=z>1.59
 if q.name=='Metal':
  h&=((x<.102)|(z>1.634))&(y<.17)
  neck&=(z>1.515)&(abs(x)<.104)
  # The wide stance puts both trouser legs inside the arm envelope.
  # Use triangle ownership in bind space, then the unlit material to
  # distinguish bracers, pauldrons and the collar from exposed skin.
  owner=w.argmax(1)
  tex=np.asarray(Image.open(O/'Metal.image').convert('RGB'))
  u,v=q.uv.mean(1).T
  r,g,b=tex[((1-v)*(len(tex)-1)).astype(int),(u*(tex.shape[1]-1)).astype(int)].astype('i').T
  bare=(r-g>30)&(g-b>15)&(r>110)
  arm&=np.isin(owner,[4,5,6,8,9,10])&bare
  neck&=np.isin(owner,[2,3])&bare
 if q.name=='Leather':neck&=(z>1.535)&(abs(x)<.091)&(y>-.071)
 if q.name=='Jacket':h&=(z>1.588)|(y>.058)
 flags=np.where(h,1,np.where(neck,2,np.where(arm,3+((x<0)*1),0))).astype('i')
 if q.name=='Metal':
  # Retain visible hips, legs and boots when a folded pose brings them
  # inside the antialiased perimeter of the replacement head.
  flags[(owner==0)|(owner>=12)]=8
 if q.name=='Vault':
  # The original chin continues below the head weight cutoff. Distinguish
  # its underside from the throat, which must still overlap the collar.
  flags[(flags==2)&(y>.070)&(z>1.549)&(w[:,3]>.48)]=7
 return flags
def geometry(q,key,m,meta,flags):
 q.rest();q.tag=key.replace(':','')
 q.d=m[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1);q.p=m[:,:3,3].copy()
 for j,kind in zip([5,9],meta['hands']):
  q.frames[j]=q.d[j+2]@rot(-90-np.degrees(hands.spec(q.name,1 if j==5 else -1,kind)[2]))
  q.shapes[j]=kind
 if key.startswith('body/Chunk:') and int(key.split(':')[1])>=11:q.blood=('Chunk',1)
 v=q.deform();f=q.faces
 verts=[v];indices=[f];materials=[flags]
 if q.name=='Vault' or not key.isdigit():
  h,ht,c=hands.combine(q)
  indices.append(ht+len(v));verts.append(h)
  materials.append(np.full(len(ht),5 if q.name in ('Vault','Metal') else 6,'i'))
 if meta.get('prop'):
  w=key.split('/')[0]
  raw=np.array(meta['prop']);h,ht,c=model(w,q.name)
  indices.append(ht+sum(map(len,verts)));verts.append(h@raw[3:].reshape(3,3).T+raw[:3])
  materials.append(np.full(len(ht),6,'i'))
 return np.vstack(verts).astype('f'),np.vstack(indices).astype('i'),np.r_[np.concatenate(materials),-1]
def project(q,key,m,meta,ppm,rows,flags):
 v,f,parts=geometry(q,key,m,meta,flags)
 matrix=m[3]@q.bind[3]
 origin=np.array(pivot)+{'Vault':[0,0,0],'Metal':[.006,.011,.001],'Leather':[0,.012,0],'Jacket':[0,-.009,.007],'Peasant':[0,.024,.006],'Combat':[0,0,0]}[q.name]
 point=matrix[:3,:3]@origin+matrix[:3,3]
 for d,(r,view) in enumerate(zip(rows,views(meta))):
  path,x,y,w,h,ox,oy=r
  a=np.array(sheet(path).crop((x,y,x+w,y+h)))
  center=view@point;center[:2]=center[:2]*ppm+[ox,oy]
  p=v@view.T
  p[:,:2]=p[:,:2]*ppm+[ox-.5,oy-.5]
  z,idx,_=surface(p,f,w,h)
  part=parts[idx]
  red,green,blue,alpha=a.astype('i').transpose(2,0,1)
  if q.name=='Vault':
   jaw=part==7
   # Remove the extra chin only along the outer silhouette. Where the
   # torso sits behind it, retain the shaded base so no gap opens.
   if jaw.any():
    radius=max(2,round(ppm*.022))
    free=minimum_filter(a[:,:,3],size=2*radius+1)<92
    part[jaw&free]=1
    part[jaw&~free]=2
  old=part==1
  # In-front hand, shoulder or stock, plus the outer edge of the collar.
  other=(part>=0)&~old
  front=other&(z>center[2]-.012)&(part!=2)
  if q.name=='Metal':front|=part==8
  cover=front if q.name!='Combat' else np.zeros_like(front)
  exposed=(red>green+7)&(green>=blue+1)&(red>blue*1.13)&(red>34)&(alpha>25)
  skin=exposed&((part==2)|(part==5))
  if q.name!='Vault':
   # Bare upper arms and palms only. Exclude cloth, wooden stocks and dark gloves.
   arms=(part==3)|(part==4)
   if q.name=='Combat':
    skin=exposed&((part==2)|old)&(red>green*1.10)&(red>48)
   else:
    skin|=arms&exposed&(red>green*1.12)&(red>55)
  # The downsampled edge of the donor can extend beyond the geometric silhouette.
  edge=maximum_filter(old,size=3)
  remove=(edge&~other)|(old&~front)
  if q.name=='Combat':remove[:]=False
  if q.name=='Metal':
   # Never grow the mask over adjacent fabric or prop pixels. Keep
   # foreground occlusion independent of the tint classification.
   skin&=~remove
  else:skin=maximum_filter(skin,size=3)&exposed&~remove
  if q.name=='Vault':skin&=(blue>.49*green)&((part!=0)|(blue>.64*green))
  yield a,center,(remove,cover,skin),part
def encode(masks,center,ppm):
 # Runs never span two rows. Coordinates are in the original source rectangle.
 z=bytearray(struct.pack('<hhH',*np.rint(center[:2]*16).astype(int),round(ppm*4)))
 x,y=center[:2];r=ppm*.188
 for i,mask in enumerate(masks):
  if i==1:
   b=np.zeros_like(mask);s=np.s_[max(0,int(y-r)):int(y+r)+1,max(0,int(x-r)):int(x+r)+1];b[s]=mask[s];mask=b
  a,p=np.nonzero(np.diff(np.pad(mask,((0,0),(1,1))),axis=1))
  spans=np.stack([p[::2],a[::2],p[1::2]-p[::2]],1).astype('<u2')
  z+=struct.pack('<H',len(spans))+spans.tobytes()
 return bytes(z)
def layer(name,examples=False):
 q=Rig(name);flags=material(q);allposes={};ts=time.time()
 tests={'0','1','110','119','125','204','400','404','pistol/Idle:5','pistol/High:3','huntingRifle/Fire:1','spear/Thrust:3','free/Run:3','body/Chest:10','body/Prone:0','body/Chunk:14'}
 for key,m,meta,ppm,rows in frames(name):
  if examples and key not in tests:continue
  data=[]
  for d,(a,center,masks,part) in enumerate(project(q,key,m,meta,ppm,rows,flags)):
   data.append(encode(masks,center,ppm))
  allposes[key]=data
  if len(allposes)%100==0:print(name,len(allposes),round(time.time()-ts,1),flush=True)
 import pickle
 (O/(name+'-spans.bin')).write_bytes(pickle.dumps(allposes))
 print('done',name,len(allposes),time.time()-ts,flush=True)
def join():
 import pickle
 blob=bytearray();index={};pool={};count=0
 angles=json.load(open(O/'angles.json'))
 for name in names:
  index[name]={}
  table=pickle.loads((O/(name+'-spans.bin')).read_bytes())
  for key,rows in table.items():
   data=[]
   for d,r in enumerate(rows):
    if r not in pool:
     pool[r]=len(blob);blob+=r
    data.extend([angles[name][key][d],pool[r]])
    count+=1
   index[name][key]=data
  assert len(index[name])==len(angles[name])
 paths=['art/identity/'+i+'.webp' for i in 'ABCD']
 rects=[json.load(open(O/f'anchors{i}.json')) for i in range(4)]
 compressed=base64.b64encode(zlib.compress(blob,9)).decode()
 output=art.parent/'engine/identity-data.js'
 with output.open('w') as file:
  for k,obj in zip(['sources','rects','index','spans'],[paths,rects,index,compressed]):
   file.write('const identity'+k.title()+'='+json.dumps(obj,separators=(',',':'))+';\n')
 print('poses',count,'unique',len(pool),'mask bytes',len(blob),'total index',output.stat().st_size)
if __name__=='__main__':
 if sys.argv[1]=='join':join()
 else:layer(sys.argv[1],'examples' in sys.argv)
