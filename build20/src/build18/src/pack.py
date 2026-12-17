from pathlib import Path
from PIL import Image
import sys,json,hashlib
import numpy as np
A=Path("art")
D=Path("../lastdraw-16/art")
V=Path("../lastdraw-17/unarmed/proof/render")
P=Path("../lastdraw-17/pistol/sprites")
S=Path("shot/sprites")
views=['NE','E','SE','SW','W','NW']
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
   a.paste(im,(w*i,h*r))
 save(a,name)
def suit():
 root=Path('tmp/T51b')
 for act,n,w,h in [('shift',9,280,322),('punch',8,320,260),('kick',16,320,300),('react',13,320,300)]:
  grid(act+'-T51b',w,h,range(n),lambda r,i:read(root/f'{act}{r}_{i:02d}.png'))
 im=read(root/'shift2_00.png').crop((64,28,211,162))
 save(im,'power-icon')
 im=read('refs/10mm_Pistol.webp')
 im=im.crop(im.getchannel('A').point(lambda x:255 if x>20 else 0).getbbox())
 im.thumbnail((348,300),Image.Resampling.LANCZOS)
 save(im,'pistol')
def unarmed():
 down=read(D/'react-Vault.webp')
 def motion(d,k):
  act,i=k
  out=Image.new('RGBA',(384,300))
  if act=='Down':out.paste(down.crop((1280,300*d,1600,300*(d+1))),(32,39))
  else:
   src=read(V/f'{act}-{i+1:02d}-{views[d]}.png')
   out.paste(src.resize((375,300),Image.Resampling.LANCZOS),(5,0))
  return out
 for key,clips in [('punch',[('Punch',10)]),('kick',[('Kick',16)]),('react',[('Hit1',6),('Hit2',6),('Dodge',8),('Down',1)])]:
  grid(key+'-Vault',384,300,[(k,i) for k,n in clips for i in range(n)],motion)
def guns(skin):
 vault=skin=='Vault'
 m=json.load(open('shot/muzzle.json' if vault else A/f'muzzle-{skin}.json'))
 cols=[('Equip',range(6)),('Idle',range(11 if vault else 1)),('Walk',range(8)),('High',range(0 if vault else 1,5)),('Low',[2,3,5])]
 info={'near':{},'hashes':{},'border':[]}
 def cell(row,k):
  act,i=k;f=f'{act}{row}_{i:02d}'
  firing=act in m
  path=(S if firing else P)/(f+'.webp') if vault else Path('tmp/'+skin)/(f+'.png')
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
 for key in sys.argv[1:] or ['suit','unarmed','Vault','Jacket','Leather','Combat','T51b']:
  if key=='suit':suit()
  elif key=='unarmed':unarmed()
  else:guns(key)
