"""Paired reference and decoded game plates on a stationary ground grid."""
from view10 import *
import imageio_ffmpeg as ff
bank=plates('Vault','free')
cycle=10*.255*214*.94*127.5/232.5*.18/84
rate=20/cycle
light='#efc47c';cool='#96d9d3'
def bg(size):
 return Image.new('RGB',size,'#202423')
def band(b,y,w,tag,col):
 g=ImageDraw.Draw(b)
 g.rectangle((0,y,w,y+28),fill='#252c2b')
 text(b,(12,y+4),tag,15,col)
def lane(d,ref,k):
 w,h=556,340
 b=Image.new('RGBA',(w,h),'#585451' if ref else '#4c5050')
 g=ImageDraw.Draw(b)
 x,y=w/2,258
 v=project[d,:,1]
 # Index the floor by the metatarsal contact centres, with one cycle per pass.
 for i in range(-12,23):
  pt=A([x,y])+v*(i-4.5)*.255*ppm
  a=pt+project[d,:,0]*56;t=pt-project[d,:,0]*56
  g.line((*a,*t),fill='#67645f' if ref else '#595e5e')
 g.line((x-375*v[0],y-375*v[1],x+375*v[0],y+375*v[1]),fill='#938773')
 for i in [0,5,10]:
  u=A([x,y])+v*((i-4.5)*.255+.203)*ppm+project[d,:,0]*(.078 if i!=5 else -.078)*ppm
  X,Y=u;g.ellipse((X-5,Y-2,X+5,Y+2),outline=light if ref else cool,width=2)
 i=k//2
 j=i if ref else k*.5
 at=A([x,y])+v*(j-4.5)*.255*ppm
 if ref:
  im,pt=read()[d,i]
  place(b,im,at-pt+ppm*project[d]@A([0,.028,H[i]+.108])+[0,1])
 else:
  im,u,v,r=bank[d,k]
  place(b,im,at-A([u,v])*ppm/r,ppm/r)
 text(b,(12,9),('Supplied' if ref else 'R10')+'   '+('%02d'%i if ref else '%04.1f'%j),15,light if ref else cool)
 return b
def pair(k):
 pic=bg((1680,1472))
 for d in range(6):
  x=560*(d%3);y=44+714*(d//3)
  text(pic,(x+10,y+3),names[d],16)
  for j in range(2):pic.paste(lane(d,not j,k),(x+2,y+29+341*j))
 return pic
def write(name,seq,repeats,exposure,title):
 out=F/(name+'.mp4')
 sink=ff.write_frames(str(out),seq[0].size,fps=rate,codec='libx264',pix_fmt_out='yuv420p',macro_block_size=2,quality=None,output_params=['-threads','3','-crf','16','-movflags','+faststart','-map_metadata','-1'])
 sink.send(None)
 cache=[]
 for i,pic in enumerate(seq):
  pic=pic.copy()
  text(pic,(15,8),title,21,'#f5eadd')
  text(pic,(pic.width-327,12),'POSE   %04.1f    /    10.0     •     VAULT 13'%(i*.5),15,cool)
  if i==6:pic.save(O/(name+'.jpg'),quality=95,subsampling=0)
  cache.append(pic.tobytes())
 for j in range(repeats):
  for z in cache:
   for _ in range(exposure):sink.send(z)
 sink.close()
 print(out.name,out.stat().st_size,flush=True)
def study(k):
 # Keep the stance in world space for each half-cycle. Upper frames travel
 # with the chest so the wrist and cuff remain legible through the crossover.
 p=bg((1600,1040))
 for side,d in enumerate([1,4]):
  for half in range(2):
   x=side*800;y=46+half*495
   for ref in [True,False]:
    col=x+(0 if ref else 400)
    tone=light if ref else cool
    text(p,(col+12,y+2),names[d]+'   /   '+('Support arc' if half else 'Arm swing')+'    •    '+('Supplied' if ref else 'R10'),16,tone)
    forview=canvas(bank[d,k],d,k//2,H[k//2],ref)
    w,h=398,456
    b=Image.new('RGBA',(w,h),'#5b5650' if ref else '#4b5150')
    if half:
     scale=2.04;t=k//2 if ref else k/2
     phase=(t+2)%5-2
     u=(phase-.48)*project[d,0,1]*.255*ppm*scale
     at=A([199+u,367])
     g=ImageDraw.Draw(b)
     for m in range(-9,10):
      pt=199+20*m
      g.line((pt,366,pt,390 if m%3==0 else 378),fill='#b9a185')
     g.line((0,367,w,367),fill='#cbb79a',width=2)
     xx=199+(.203-.48*.255)*project[d,0,1]*ppm*scale
     g.line((xx,285,xx,412),fill=tone,width=2)
     text(b,(15,419),'L' if 3<=t<8 else 'R',16,tone)
    else:scale=2.74;at=A([180 if not side else 218,568])
    place(b,forview,at-origin*scale,scale)
    p.paste(b,(col,y+28))
 return p
def details():
 strip=Image.new('RGB',(1680,4*358),'#313838')
 for j,(d,k,top,tag) in enumerate([(1,9,0,'E   /   stance'),(4,4,0,'W   /   stance'),(1,1,1,'E   /   swing'),(4,6,1,'W   /   swing')]):
  for i in range(5):
   key=(k+i)%10
   for c in range(2):
    im=canvas(bank[d,key*2],d,key,H[key],not c)
    b=Image.new('RGBA',(332,147),'#5a544d' if not c else '#4a504d')
    place(b,im,A([166,76])-A([124,112 if top else 187])*1.47,1.47)
    x=i*336;y=j*358
    strip.paste(b,(x,y+42+c*149))
    text(strip,(x+6,y+9),tag+'    '+str(key),15)
    text(strip,(x+7,y+46+c*149),'R10' if c else 'Ref',13,cool if c else light)
 strip.save(F/'details.jpg',quality=95,subsampling=0)
if __name__=='__main__':
 details()
 seq=[pair(i) for i in range(20)]
 write('speed',seq,10,1,'SIX HEADINGS    /    Game speed    •    0.603 s per pass    •    Floor rings mark predicted contact')
 write('quarter',seq,4,4,'SIX HEADINGS    /    Quarter speed    •    2.41 s per pass    •    Floor rings mark predicted contact')
 del seq
 write('detail',[study(i) for i in range(20)],4,4,'PROFILE STUDY    /    Quarter speed    •    Fixed floor per support    •    Line marks ball of boot')
