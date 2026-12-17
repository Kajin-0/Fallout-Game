"""Compile the supplied sheets into a game atlas with a ground pivot per frame.
python pack.py in a directory with the seven WebP sheets and the v9 scorpion-walk.webp.
"""
from PIL import Image
import numpy as np, json,hashlib
from scipy import ndimage as nd
from pathlib import Path
out=Path('art');out.mkdir(exist_ok=True)
frames={}; assets={};inputs={}
def get(name):
 path=Path('Radscorpion_Adult_'+name+'.webp' if name!='walk' else 'scorpion-walk.webp')
 inputs[path.name]=hashlib.sha256(path.read_bytes()).hexdigest()
 return Image.open(path).convert('RGBA')
def cell(im,box,scale,kind,row,col):
 a=np.array(im.crop(box))
 r,g,b,l=a.transpose(2,0,1).astype('i2')
 # Use warm shell chroma to separate painted shadows from the yard shadow pass.
 if kind!='walk':
  core=(l>68)&(((r>b+6)&(r>g+2))|((r>150)&(r>=g)&(g>b+4)))
  m=nd.binary_closing(core,iterations=2,border_value=0)
  lab,n=nd.label(m,np.ones((3,3)))
  size=np.bincount(lab.ravel())
  m&=(size[lab]>=max(6,25/scale**2))
  m|=nd.binary_dilation(m,iterations=2)&(l>116)&(r+4>g)&(r>b)
  # Restore dark joint interiors and holes without painting gaps between legs.
  lab,n=nd.label(~m)
  sizes=np.bincount(lab.ravel())
  m|=(sizes[lab]<max(28,125/scale**2))&(l>60)
  a[:,:,3]=np.where(m,l,0)
 mask=a[:,:,3]>105
 y,x=np.where(mask)
 # Shadow-free pivot. Tail travel must never pull the abdomen off its hex.
 if kind=='walk': cx,cy=160,216
 else:
  side=[.50,1,.50,-.50,-1,-.50][row]
  bottom=np.percentile(y,99.6)
  cx=(x.min()+x.max())/2
  if kind=='strike':
   # Keep the near-side claws and feet in register while the tail unfolds.
   low=np.where(mask & (np.arange(mask.shape[0])[:,None]>bottom-34))
   cx=(np.percentile(low[1],1)+np.percentile(low[1],99))/2
   if col==1 and row in (1,4):cx+=side*2
   cy=bottom-[27,19,35,35,19,27][row]/scale
   if col==1 and row in (0,5):cy+=19
  elif kind=='hit':
   cx-=side*[ -24,-20,-14,-8,-3,0][col]/scale
   cy=bottom-[27,18,34,34,18,27][row]/scale
  elif kind=='dodge':
   cy=bottom-[27,18,34,34,18,27][row]/scale
  else:
   if kind=='pool':cx=[170,520,848,1197,1522,1877][row]-box[0]
   if kind in ['pool','back']:
    cy=([151,178,154,156,178,160] if kind=='pool' else [151,177,159,163,177,160])[row]
   elif kind=='fall':
    cy=bottom-25/scale
   else:cy=[153,143,140,140][col]
 l,t,u,v=Image.fromarray(a).getbbox()
 w,h=round((u-l)*scale),round((v-t)*scale)
 img=Image.fromarray(a).crop((l,t,u,v)).resize((w,h),Image.Resampling.LANCZOS)
 key=(kind,row,col)
 assets[key]=(img,round((cx-l)*scale),round((cy-t)*scale))
def split(name,kind,n,edges,scale,xs=None):
 im=get(name)
 xs=xs or [round(i*im.width/n) for i in range(n+1)]
 for j in range(len(edges)-1):
  for i in range(n):
   a,b=edges[j:j+2]
   left,right=xs[i:i+2]
   row,col=(i,0) if kind in ('back','pool') else (j,i)
   cell(im,(left,a[i] if type(a)==list else a,right,b[i] if type(b)==list else b),scale,kind,row,col)
split('walk','walk',8,list(range(0,1537,256)),1)
split('Tail_Strike','strike',11,[0,152,[301,301,296,301,301,301,301,301,301,301,301],447,596,746,887],1.98)
split('Hit','hit',6,[0,313,[600,600,600,600,600,585],860,1136,1428,1686],.738)
split('LaVStill_Dodge','dodge',5,[0,339,654,990,1350,1710,2025],.668,[0,398,800,1207,1611,2016])
split('LaVStill_On_Back','back',6,[0,261],.656,[0,324,708,1024,1332,1731,2048])
split('LaVStill_Bloodpool','pool',6,[0,256],.673,[0,310,709,1024,1332,1734,2048])
split('Knockdown_Backwards','fall',8,[0,290],.667)
split('BloodPool','bleed',4,[0,321],.301)
# Pack cropped images with transparent gutters. Coordinates in 310-unit actor space.
atlas=Image.new('RGBA',(2560,4096))
x=y=3;line=0
for (kind,row,col),(im,ax,ay) in assets.items():
 # Normalize atlas resolution while preserving relative motion.
 z=.8
 w,h=round(im.width*z),round(im.height*z)
 ax,ay=round(ax*z),round(ay*z)
 im=im.resize((w,h),Image.Resampling.LANCZOS)
 im.putalpha(im.getchannel('A').point(lambda a: round(a/17)*17))
 if x+w>=2558:x=3;y+=line+6;line=0
 atlas.paste(im,(x,y))
 frames.setdefault(kind,[[] for _ in range(6)])[row].append([x,y,w,h,ax,ay])
 x+=w+6;line=max(line,h)
assert y+line<4094
atlas.crop((0,0,2560,y+line+3)).save(out/'adult.webp',quality=86,method=5)
(out/'frames.json').write_text(json.dumps(frames,separators=(',',':'))+'\n')
(out/'inputs.json').write_text(json.dumps(inputs,indent=2)+'\n')
print(len(assets),y+line,(out/'adult.webp').stat().st_size)
