from pathlib import Path
from PIL import Image
from scipy import ndimage
import numpy as np,json,hashlib,sys
A=Path("art")
def read(path):
 im=Image.open(path).convert('RGBA')
 assert im.getbbox(),path
 return im
def save(im,name):
 im.save(A/(name+'.webp'),quality=95,method=4)
def grid(name,w,h,keys,get):
 a=Image.new('RGBA',(len(keys)*w,6*h))
 for r in range(6):
  for i,k in enumerate(keys):
   im=get(r,k)
   assert im.size==(w,h),(name,r,k,im.size)
   mask=np.array(im.getchannel('A'))>96
   assert mask.sum()>850 and not mask[[0,-1]].any() and not mask[:,[0,-1]].any(),(name,r,k,'clipped or empty')
   a.paste(im,(w*i,h*r))
 save(a,name)
def icons():
 # Retain the original helmet silhouette. Rebalance the item alone for the two dark wells.
 a=np.array(read('../lastdraw-16/art/power-icon.webp'))
 rgb=a[:,:,:3].astype(float);y=rgb@np.array([.26,.64,.10])
 tone=np.interp(y,[0,12,25,50,120,204,255],[10,27,46,77,144,218,252])
 a[:,:,:3]=np.clip(tone[:,:,None]*np.array([1.01,1,.972])+.27*(rgb-y[:,:,None]),0,255)
 lab,n=ndimage.label(a[:,:,3]>8,structure=np.ones((3,3)))
 a[:,:,3][lab!=1+np.argmax(np.bincount(lab.ravel())[1:])]=0
 Image.fromarray(a).save(A/'power-icon.webp',lossless=True,method=5)
 im=read('refs/Metal_Armor.webp')
 mask=np.asarray(im.getchannel('A'))
 im.putalpha(Image.fromarray(np.where(mask<6,0,mask).astype('uint8')))
 l,t,r,b=im.getbbox()
 im=im.crop((max(0,l-8),max(0,t-8),min(r+8,im.width),min(b+8,im.height)))
 im.thumbnail((376,325),Image.Resampling.LANCZOS)
 im.save(A/'metal-icon.webp',quality=97,method=6)
def human(skin):
 keys=[('shift',9,320,368)] if skin=='Peasant' else [('shift',17,320,368),('punch',8,320,260),('kick',16,320,300),('react',13,320,300)]
 for act,n,w,h in keys:
  grid(act+'-'+skin,w,h,range(n),lambda r,i:read(Path('tmp/'+skin)/f'{act}{r}_{i:02d}.png'))
def guns(skin):
 vault=False
 m=json.load(open('shot/muzzle.json' if vault else A/f'muzzle-{skin}.json'))
 cols=[('Equip',range(6)),('Idle',range(11 if vault else 1)),('Walk',range(8)),('High',range(0 if vault else 1,5)),('Low',[2,3,5])]
 info={'near':{},'hashes':{},'border':[]}
 def cell(row,k):
  act,i=k;f=f'{act}{row}_{i:02d}'
  firing=act in m
  path=Path('tmp/'+skin)/(f+'.png')
  im=read(path)
  if im.width==320:
   tmp=Image.new('RGBA',(400,392));tmp.paste(im,(40,0));im=tmp
  assert im.size==(400,392)
  mask=np.array(im.getchannel('A'))>96
  if mask[[0,-1]].any() or mask[:,[0,-1]].any():info['border'].append(f)
  if firing:
   info['hashes'][f]=hashlib.sha256(path.read_bytes()).hexdigest()
   x,y=m[act][i if vault else str(i)][row]
   yy,xx=np.nonzero(mask)
   info['near'][f]=round(float(np.hypot(xx+.5-x,yy+.5-y).min()),2)
  return im.resize((300,294),Image.Resampling.LANCZOS)
 grid('gun-'+skin,300,294,[(k,i) for k,ids in cols for i in ids],cell)
 json.dump(info,open('proof/plates-'+skin+'.json','w'),indent=1)
 print(skin,max(info['near'].values()),info['border'])
if __name__=='__main__':
 for k in sys.argv[1:] or ['icons','gun-T51b','gun-Metal','Peasant','Metal']:
  if k=='icons':icons()
  elif k.startswith('gun-'):guns(k[4:])
  else:human(k)
