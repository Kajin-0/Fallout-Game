from pathlib import Path
from PIL import Image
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
def interactions(skin):
 height=312 if skin=="T51b" else 294
 columns=[(k,i) for k,n in [('Pickup',9),('Use',11)] for i in range(n)]
 def cell(d,k):
  name,i=k
  im=read(Path('tmp/'+skin)/f'{name}{d}_{i:02d}.png')
  assert im.size==(400,416 if skin=="T51b" else 392)
  return im.resize((300,height),Image.Resampling.LANCZOS)
 grid('interact-'+skin,300,height,columns,cell)
 print(skin,'120 interaction cells',flush=True)
if __name__=='__main__':
 for k in sys.argv[1:] or ['Metal','Combat','Leather','T51b','Vault','Jacket']:
  if k.startswith('interact-'):interactions(k[9:]);continue
  if k.startswith('gun-'):guns(k[4:]);continue
  if k.startswith('body-'):human(k[5:]);continue
  interactions(k)
  if k in ('Metal','Combat','Leather'):
   human(k)
   guns(k)
