"""Raster each distinct pose relative to the pivot. Four skinny, independent color banks."""
from registry import *
from grooms import build
import time
# At 2x the Vault plate density. A six pixel perimeter is reserved for neck overlap.
def bake(i):
 ts=time.time();mesh=build(i,True)
 angles=np.load(O/'views.npy')
 rasters=np.lib.format.open_memmap(O/f'head{i}.npy','w+',dtype='uint8',shape=(len(angles),70,70,4))
 for j,angle in enumerate(angles):
  pix,z=draw(mesh,angle,400,140,140)
  assert max(pix[:,[0,-1],3].max(),pix[[0,-1],:,3].max())<120
  img=Image.fromarray(pix).resize((70,70),Image.Resampling.LANCZOS)
  rasters[j]=np.asarray(img)
  if j%250==0:print(i,j,round(time.time()-ts,1),flush=True)
 print('done',i,len(angles),round(time.time()-ts,1))
def pack(i):
 records=np.load(O/f'head{i}.npy',mmap_mode='r')
 tiles=[];offset=[None]*len(records)
 for j,p in enumerate(records):
  a=Image.fromarray(p)
  l,t,r,b=a.getchannel('A').point(lambda z:255 if z>6 else 0).getbbox()
  tiles.append((j,a.crop((l,t,r,b)),35-l,35-t))
 sheet=Image.new('RGBA',(3072,4096))
 x=y=h=0
 for j,a,ox,oy in sorted(tiles,key=lambda t:-t[1].height):
  w,b=a.size
  if x+w+4>sheet.width:y+=h;x=h=0
  sheet.paste(a,(x+2,y+2))
  offset[j]=[x+2,y+2,w,b,ox,oy]
  x+=w+4;h=max(h,b+4)
 assert y+h<=sheet.height
 (O/f'anchors{i}.json').write_text(json.dumps(offset,separators=(',',':')))
 dest=out/('ABCD'[i]+'.webp');out.mkdir(exist_ok=True)
 sheet.crop((0,0,sheet.width,y+h)).save(dest,quality=94,method=4,alpha_quality=100)
 print(dest.name,sheet.width,y+h,dest.stat().st_size)
if __name__=='__main__':
 i=int(sys.argv[1])
 if 'pack' not in sys.argv:bake(i)
 pack(i)
