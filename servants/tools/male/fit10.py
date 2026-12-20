"""Read-only reference registration, projection and inspection of run keys."""
from bake import Baker
from run10 import *
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage
from functools import lru_cache
import hashlib,sys
F=R/'proof';F.mkdir(exist_ok=True)
ppm=120
origin=A([124,226])
# Approximate visual belt centres on the original transparent sheet. Each
# row has different packing and each long split has its own horizontal pad.
belts=A([
[[98,139],[308,127],[513,116],[717,102],[923,119],[1128,138],[1329,135],[1533,116],[1738,106],[1951,123]],
[[104,377],[299,377],[511,370],[712,371],[937,382],[1132,383],[1324,380],[1540,374],[1740,376],[1963,377]],
[[102,610],[308,613],[509,606],[719,589],[934,610],[1126,617],[1332,612],[1535,604],[1742,585],[1947,607]],
[[110,850],[305,850],[514,838],[717,819],[920,842],[1120,849],[1333,849],[1536,842],[1731,820],[1931,845]],
[[102,1090],[315,1091],[511,1084],[716,1086],[903,1088],[1124,1089],[1336,1086],[1528,1083],[1737,1085],[1933,1092]],
[[103,1320],[313,1317],[516,1306],[722,1293],[917,1307],[1124,1326],[1326,1312],[1537,1297],[1737,1287],[1943,1305]]
])
@lru_cache(None)
def read():
 file=R/'Human_Male_Vault_13_Run.webp'
 assert hashlib.sha256(file.read_bytes()).hexdigest()=='aa7b85a41834719ed05dd381a4ddabb9f0d2cc9e3a51ca7c9d36b93dc617d45a'
 raw=Image.open(file)
 assert raw.size==(2048,1435) and raw.mode=='RGBA'
 rgba=A(raw)
 labels,n=ndimage.label(rgba[:,:,3]>0,np.ones((3,3)))
 areas=np.bincount(labels.ravel())
 small=(labels>0)&(areas[labels]<1000)
 large=(labels>0)&~small
 dist,nearest=ndimage.distance_transform_edt(~large,return_indices=True)
 labels[small]=labels[tuple(nearest[:,small])]
 boxes=ndimage.find_objects(labels);areas=np.bincount(labels.ravel())
 print('faint satellites',int(small.sum()),int(rgba[small,3].max()),float(dist[small].max()))
 crops={};proof={}
 for d in range(6):
  proof[names[d]]=[]
  for i in range(10):
   bx,by=belts[d,i]
   lab=labels[by,bx]
   assert lab and areas[lab]>1000
   y,x=boxes[lab-1];box=[x.start,y.start,x.stop,y.stop]
   data=rgba[y,x].copy();data[labels[y,x]!=lab]=0
   crops[d,i]=(Image.fromarray(data),A([bx-x.start,by-y.start]))
   proof[names[d]].append(dict(key=i,box=box,waist=[int(bx),int(by)],pixels=int(areas[lab])))
 assert sum(x['pixels'] for v in proof.values() for x in v)==int((rgba[:,:,3]>0).sum())
 (F/'cuts.json').write_text(json.dumps(proof,indent=1))
 return crops
def place(b,im,at,ratio=1.):
 size=tuple(np.maximum(1,np.rint(A(im.size)*ratio).astype(int)))
 if size!=im.size:im=im.resize(size,Image.Resampling.LANCZOS)
 b.alpha_composite(im,tuple(np.rint(at).astype(int)))
def canvas(entry,d,i,hip,source=False):
 b=Image.new('RGBA',(248,258))
 if source:
  im,pt=read()[d,i]
  place(b,im,origin-pt+ppm*(project[d]@A([0,.028,hip+.108]))+[0,1])
 else:
  im,u,v,r=entry
  place(b,im,origin-A([u,v])*(ppm/r),ppm/r)
 return b
def text(bg,pos,s,size=15,col='#f5dea5'):
 ImageDraw.Draw(bg).text(pos,s,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',size),fill=col)
def plan(label,views,H):
 tile=Image.new('RGB',(2480,6*516),'#615d56')
 scores=np.zeros((6,10))
 for d in range(6):
  for i in range(10):
   pair=[]
   for j in range(2):
    im=canvas(views[d,i],d,i,H[i],not j)
    b=Image.new('RGBA',im.size,'#595750' if not j else '#434644')
    ImageDraw.Draw(b).line((0,226,247,226),'#72706c')
    b.alpha_composite(im);text(b,(5,1),names[d]+' '+str(i)+' '+('R10' if j else 'Ref'),12)
    tile.paste(b,(i*248,(2*d+j)*258));pair.append(A(im)[:,:,3]>127)
   scores[d,i]=(pair[0]&pair[1]).sum()/(pair[0]|pair[1]).sum()
 tile.save(F/(label+'.jpg'),quality=95,subsampling=0)
 print(label,np.round(scores.mean(),4),np.round(scores,3))
 return scores
def pilot(label):
 q=Rig('Vault');b=Baker(q)
 data={};H=[]
 for i in range(10):
  run(q,i);H.append(q.p[0,2])
  for d,(im,u,v,_) in enumerate(b.render()[0]):data[d,i]=im,u,v,b.ppm
  print(i,np.round(q.p[[0,13,14,18,7]][:,[1,2]].ravel(),3))
 plan(label,data,H)
if __name__=='__main__':pilot(sys.argv[1])
