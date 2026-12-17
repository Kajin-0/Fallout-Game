from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,numpy as np,base64,hashlib,io
from scipy.ndimage import median_filter,binary_erosion
directory=Path('proof')
def load(k):
 p='../lastdraw-16/Last_Draw_16.html' if k==0 else 'Last_Draw_18.html'
 with open(p) as file:
  for line in file:
   if line.startswith('<script>const lastDrawFrames='):return json.loads(line.split('=',1)[1].strip()[:-1])
def art(src,key):
 return Image.open(io.BytesIO(base64.b64decode(src[key+'-T51b.webp'].split(',')[1]))).convert('RGBA')
def stats(im):
 rgb=np.asarray(im).astype('float32')
 a=binary_erosion(rgb[:,:,3]>237,iterations=2)
 r,g,b=[rgb[:,:,i] for i in range(3)]
 y=.299*r+.587*g+.114*b
 vals=[np.mean((g-b)[a]),np.mean(np.abs(y-median_filter(y,size=3))[a]),100*np.mean(((g>b+11)&(g>r-4))[a]),100*np.mean(((r>g+11)&(r>b+13))[a])]
 return dict(zip(['green_minus_blue','luma_median_residual','olive_percent','rust_percent'],[round(float(x),2) for x in vals]))
def font(n):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
def board(w,h,title):
 im=Image.new('RGB',(w,h),'#211e1b');g=ImageDraw.Draw(im)
 g.text((19,14),title,font=font(20),fill='#f7deb0')
 return im,g
def label(g,x,y,text):g.text((x,y),text,fill='#dbceb7',font=font(16))
poses=[('Idle','shift',[0]),('Walk','shift',list(range(1,9))),('Punch','punch',list(range(8))),('Kick','kick',list(range(16))),('Dodge','react',list(range(5,13))),('Hit','react',list(range(4))),('Down','react',[4])]
grid,g=board(1460,559,'T-51b   /   Same view and exposure across builds')
allstats={}
for k in (0,1):
 data=load(k);result={};allstats[16+k*2]=result
 cache={key:art(data,key) for key in ['shift','punch','kick','react']}
 for i,(name,key,seq) in enumerate(poses):
  sheet=cache[key];w=280 if key=='shift' else 320;h=sheet.height//6
  sample=sheet.crop((seq[0]*w,0,(seq[-1]+1)*w,h*6))
  result[name]=stats(sample)
  col=[0,3,3,6,6,2,4][i]
  row=2 if i!=3 else 1
  im=sheet.crop((col*w,row*h,(col+1)*w,row*h+h));im=im.crop(im.getbbox());im.thumbnail((185,193),Image.Resampling.LANCZOS)
  x=75+i*197;y=83+k*234
  label(g,x+62,49,name)
  grid.paste(im,(x+(195-im.width)//2,y+(202-im.height)//2),im)
  label(g,19,y+95,str(16+k*2))
grid.save(directory/'t51b-actions.png')
a,g=board(1162,521,'T-51b   /   Offline Chromium   ·   1280 × 864')
for i,(key,title,box) in enumerate([('yard','Yard',(333,292,546,526)),('yard','Action panel',(530,721,767,854)),('pack','Portrait',(488,45,636,251)),('pack','Worn armor',(458,318,639,445))]):
 x=[74,339,632,894][i];label(g,x+37,53,title)
 for k in range(2):
  src=Image.open(directory/(('before-' if not k else '')+key+'.png')).crop(box)
  src.thumbnail((234,201))
  y=78+k*216
  a.paste(src,(x+(226-src.width)//2,y+(203-src.height)//2));label(g,16,y+90,str(16+2*k))
a.save(directory/'t51b-live.png')
with open(directory/'color.json','w') as f:json.dump(allstats,f,indent=2)
print(allstats)
