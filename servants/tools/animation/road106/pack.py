"""Pack P08's evaluated views against the original 106 rest registration."""
import hashlib, json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
root,work,installation,dest=map(Path,sys.argv[1:])
load=lambda path:json.loads(path.read_text())
plan=load(work/'plan.json')
native=load(installation/'servants/art/originals/RoadLocal.json')
assert native['id']==106 and native['order']=='NE E SE SW W NW'.split()
body=native['groups']['Body']
source=Image.open(installation/'servants/art/originals'/body['pages'][0]).convert('RGBA')
spec=load(root/'reference/game.json')
cams=load(root/'reference/cameras.json')
# First ink in each native Idle cell, in that cell's own coordinate system.
origins=[r['origin'] for r in spec['references'] if r['source']=='s']
starts=[(4,2),(3,6),(4,7),(4,7),(2,3),(5,1)]
pins=[]
for d in range(6):
 _,x,y,w,h,u,v=body['clips']['Idle'][3][10*d]
 sx,sy=starts[d];mx,my=origins[d]
 pins.append((int(2*(48+sx+u-mx)),int(2*(78+sy+v-my))))
def texture(r):
 p=Image.open(work/f"out{r['id']}.png")
 assert p.size==(1152,192)
 v=np.load(work/f"K{r['id']}.npz")['01']
 feet=v[v[:,2]<.12]
 for d,angle in enumerate(native['order']):
  im=p.crop((192*d,0,192*d+192,192))
  # Native floor layer. Only the evaluated low foot surface casts contact.
  m=np.array(cams[angle]['matrix']);points=(feet-m[:3,3])@m[:3,:2]
  xy=np.rint(points*[68.6,-68.6]+96).astype(int)
  a=np.zeros((192,192),'uint8')
  np.maximum.at(a,(xy[:,1],xy[:,0]),np.clip((1-feet[:,2]/.12)*255,0,255).astype('uint8'))
  mask=Image.fromarray(a).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(3)).point(lambda x:x*113/255)
  shadow=Image.new('RGBA',im.size,(23,15,9,0));shadow.putalpha(mask)
  layer=Image.alpha_composite(shadow,im)
  box=layer.getbbox()
  assert min(box)>0 and max(box)<192,(r,d,box)
  u,v=pins[d]
  yield d,layer.crop(box),[u-box[0],v-box[1]],im
def pack(title,rows):
 clips=[[] for _ in range(6)]
 tiles=[];unique={}
 for r in rows:
  for d,cut,xy,im in texture(r):
   digest=hashlib.sha256(cut.tobytes()).digest()
   if digest not in unique:
    unique[digest]=[];tiles.append((cut,unique[digest]))
   unique[digest].append((d,len(clips[d]),xy))
   clips[d].append(None)
 out=Image.new('RGBA',(1408,3072))
 x=y=2;line=0;end=0
 for im,which in sorted(tiles,key=lambda q:-q[0].height):
  w,h=im.size
  if x+w+2>out.width:x=2;y+=line+4;line=0
  assert y+h+2<=out.height
  out.paste(im,(x,y))
  for d,i,xy in which:clips[d][i]=[x,y,w,h,*xy]
  x+=w+4;line=max(line,h);end=max(end,x-2)
 out=out.crop((0,0,end,y+line+2))
 path=dest/('106-'+title+'.webp')
 out.save(path,lossless=True,method=5)
 decoded=Image.open(path).convert('RGBA')
 assert decoded.size==out.size and np.array_equal(np.array(decoded.getchannel('A')),np.array(out.getchannel('A')))
 for line in clips:
  for u,v,w,h,ox,oy in line:
   assert decoded.crop((u-2,v-2,u+w+2,v+h+2)).getbbox()==(2,2,w+2,h+2)
 print(title,len(rows),len(tiles),out.size,path.stat().st_size,flush=True)
 return dict(page=path.name,width=out.width,height=out.height,frames=clips,ms=[r['ms']for r in rows])
dest.mkdir(parents=True,exist_ok=True)
bank={}
for name,num in [('Idle',28),('Walk',30),('Punch',29),('Hit',27)]:
 rows=[r for r in plan if r['name']==name]
 assert rows and all(r['n']==num for r in rows)
 bank[name]=pack(name,rows)
(dest/'bank.json').write_text(json.dumps(bank,separators=(',',':')))
print('pins',pins,'resident RGBA',sum(b['width']*b['height']*4 for b in bank.values()))
