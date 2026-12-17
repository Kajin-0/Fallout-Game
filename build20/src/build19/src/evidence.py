from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,base64,io
from pathlib import Path
from scipy.ndimage import label,find_objects
from functools import lru_cache
proof=Path('proof')
def face(n):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
def title(w,h,t):
 a=Image.new('RGB',(w,h),'#292622')
 g=ImageDraw.Draw(a);g.text((20,12),t,fill='#f6d394',font=face(22))
 return a,g
def note(g,x,y,t):g.text((x,y),t,fill='#f1e5cf',font=face(16))
def stamp(img,cell,x,y,w,h):
 a=cell.crop(cell.getbbox());a.thumbnail((w,h),Image.Resampling.LANCZOS);img.paste(a,(x+(w-a.width)//2,y+(h-a.height)//2),a)
@lru_cache(None)
def read(v):
 src=Path('Last_Draw_19.html' if v==19 else f'../lastdraw-{v}/Last_Draw_{v}.html')
 with src.open() as f:
  for line in f:
   if line.startswith('<script>const lastDrawFrames='):return json.loads(line.split('=',1)[1].strip()[:-1])
@lru_cache(None)
def atlas(v,key):
 name=key+'.webp';data=base64.b64decode(read(v)[name].split(',')[1])
 return Image.open(io.BytesIO(data)).convert('RGBA')
def cell(v,key,n,i,d):
 a=atlas(v,key);w=a.width//n;h=a.height//6;return a.crop((i*w,d*h,(i+1)*w,(d+1)*h))
def silver():
 layout=[('Yard','yard',(347,300,525,520)),('HUD','slot',(540,724,715,852)),('Portrait','slot',(492,50,629,246)),('Armor slot','slot',(458,315,642,449)),('Pack','bag',(265,509,397,608))]
 a,g=title(1148,761,'T-51b   /   Worn sprites and item art in offline Chromium')
 for i,(name,suffix,box) in enumerate(layout):
  x=97+i*209;note(g,x+44,58,name)
  for j,v in enumerate((16,18,19)):
   y=84+j*224
   if not i:note(g,15,y+83,'Build '+str(v))
   im=Image.open(proof/f'power{v}-{suffix}.png').crop((265,326,397,425) if v==16 and suffix=='bag' else box)
   a.paste(im,(x+(207-im.width)//2,y+(220-im.height)//2))
 a.save(proof/'silver-ui.png')
 acts=[('Idle','shift',9,0),('Walk','shift',9,3),('Punch','punch',8,3),('Kick','kick',16,6),('Dodge','react',13,7),('Hit','react',13,2),('Down','react',13,4),('High','gun',22,17),('Low','gun',22,19)]
 a,g=title(1690,710,'T-51b   /   Build 16 source, Build 18 recolor and Build 19 restoration')
 info={}
 for j,v in enumerate((16,18,19)):
  info[v]={};y=92+j*202;note(g,20,y+78,str(v))
  for i,(n,act,num,ix) in enumerate(acts):
   x=70+i*179
   if not j:note(g,x+47,53,n)
   if v==16 and act=='gun':note(g,x+32,y+78,'No pistol');continue
   key=act+'-T51b'
   stamp(a,cell(v,key,num,ix,2 if i in [0,5,6] else 1),x,y,173,185)
   if key in info[v]:continue
   rgba=np.array(atlas(v,key));m=rgba[:,:,3]>242
   px=rgba[:,:,:3][m].astype('f')
   info[v][key]={'sha256':hashlib.sha256(base64.b64decode(read(v)[key+'.webp'].split(',')[1])).hexdigest(),'greenMinusBlue':round(float((px[:,1]-px[:,2]).mean()),2)}
 for key in info[16]:assert info[16][key]==info[19][key]
 (proof/'silver.json').write_text(json.dumps(info,indent=2))
 a.save(proof/'silver-actions.png')
def movement():
 ref=Image.open('refs/Male_Human_Peasant1_Walk(1).webp').convert('RGBA')
 boxes=[(x.start,y.start,x.stop,y.stop) for y,x in find_objects(label(np.array(ref.getchannel('A'))>100)[0]) if (x.stop-x.start)*(y.stop-y.start)>4200]
 assert len(boxes)==48
 a,g=title(1470,1780,'Male Peasant 1   /   Supplied guide above each rendered row   ·   80 ms per key')
 frames=[];rows=['NE','E','SE','SW','W','NW']
 for i in range(8):
  b,h=title(1120,476,'Male Peasant 1   /   Supplied guide and final sprites   ·   12.5 fps')
  for d,view in enumerate(rows):
   box=sorted(boxes[d*8:d*8+8])[i];x1,y1,x2,y2=box
   guide=ref.crop((x1-1,y1-1,x2+1,y2+1))
   pose=cell(19,'shift-Peasant',9,i+1,d)
   x=92+i*171;y=64+d*285
   if not i:note(g,20,y+48,view);note(g,20,y+193,'19')
   if not d:note(g,x+73,42,str(i+1))
   stamp(a,guide,x,y,162,132)
   scaled=pose.resize((144,166),Image.Resampling.LANCZOS)
   a.paste(scaled,(x+9,y+124),scaled)
   note(h,78+d*185,58,view)
   stamp(b,guide,d*185,82,182,166)
   tile=pose.resize((176,202),Image.Resampling.LANCZOS)
   b.paste(tile,(d*185+4,250),tile)
  frames.append(b)
 a.save(proof/'walk-48.png')
 frames[0].save(proof/'walk.webp',save_all=True,append_images=frames[1:],duration=80,loop=0,quality=93,method=4)
 assert Image.open(proof/'walk.webp').n_frames==8
 layout=[('Idle','shift',17,0),('Walk','shift',17,5),('Punch','punch',8,3),('Kick','kick',16,6),('Dodge','react',13,7),('Hit','react',13,1),('Down','react',13,4),('Draw','gun',22,3),('Armed','gun',22,6),('Stride','gun',22,9),('High','gun',22,17),('Low','gun',22,19)]
 a,g=title(1830,1070,'Metal Armor   /   In-game animation keys, all six directions')
 for i,(name,act,n,ix) in enumerate(layout):
  x=63+i*147;note(g,x+40,58,name)
  for d,view in enumerate(rows):
   y=87+d*162
   if i==0:note(g,12,y+67,view)
   stamp(a,cell(19,act+'-Metal',n,ix,d),x,y,143,154)
 a.save(proof/'metal-motion.png')
silver();movement()
