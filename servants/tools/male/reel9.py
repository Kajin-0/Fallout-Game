"""Read the exact encoded atlas cells, without reposing or relighting."""
from fit9 import *
from review import layer
from functools import lru_cache
import subprocess
oldLight=json.loads((O/'prev/Vault-layers.json').read_text())['lights']
def align_sole(data):
 im,u,v,ppm=data
 y,x=np.where(A(im)[:,:,3]>140)
 edge=x[y>y.max()-.18*ppm]
 return im,float(edge.min()+edge.max())/2,y.max(),ppm

def panel(b,x,y,w,h,d,clip,i,k,index,ppm):
 key='pistol/'+clip
 inferred=index is None
 if inferred:
  refdata=None
 else:
  refdata=neutral(d) if k=='Idle' and not index else align_sole(source(k,index,d))
 entries=[refdata,frame(old[key][i][d],True),frame(table[key][i][d])]
 for j,data in enumerate(entries):
  bg=Image.new('RGBA',(w-2,h-3),['#635f57','#4f5051','#605e57'][j])
  dr=ImageDraw.Draw(bg)
  text(dr,(12,9),names[d]+'    '+['SUPPLIED','R8','R9'][j],16,'#f4cd73' if j==2 else '#f5efdc')
  if data:
   im,u,v,r=data
   x0=w*.5
   if k!='Idle':
    x0+=(-53 if d==1 else (24 if d==3 else 0)) if k.startswith('Shot') else 0
    # Align visible soles for the secondaries at a fixed scale per set.
    if j and k!='Walk':
     im,u,v,r=align_sole(data);data=im,u,v,r
    if k=='Walk' and not j:
     _,bu,bv,br=align_sole(entries[2])
     u-=(bu-entries[2][1])*r/br;v-=(bv-entries[2][2])*r/br
     data=im,u,v,r
   y0=h-(82 if k=='Idle' else 66)
   if k=='Idle' and not j and index:
    _,bu,bv,br=align_sole(neutral(d))
    data=im,u+(entries[0][3]/br)*(anchors[str(d)][0]-bu),v+(entries[0][3]/br)*(anchors[str(d)][1]-bv),r
   m,n,a,bottom=im.getchannel('A').getbbox()
   assert 0<x0+(m-u)*ppm/r<x0+(a-u)*ppm/r<bg.width and 25<y0+(n-v)*ppm/r<y0+(bottom-v)*ppm/r<bg.height,(k,i,d,j)
   paint(bg,x0,y0,data,ppm)
   if j:
    _,ou,ov,_=entries[j]
    baseX=x0+(ou-u)*ppm/r;baseY=y0+(ov-v)*ppm/r
    if j==2:layer(bg,'lights',key,i,d,baseX,baseY,ppm/127.5)
    elif key+':'+str(i) in oldLight:
     name,s,t,a,c,px,py,ratio=oldLight[key+':'+str(i)][d]
     paint(bg,baseX,baseY,(prior(name).crop((s,t,s+a,t+c)),px,py,127.5/ratio),ppm)
  else:
   text(dr,(16,h//2-10),'No source key',16)
  b.alpha_composite(bg,(x+j*w,y))
def video(name,seq,wide=False):
 width,height=1920,960
 pipe=ff.write_frames(str(F/(name+'.mp4')),(width,height),fps=24,codec='libx264',quality=None,macro_block_size=1,output_params=['-threads','2','-crf','15','-preset','veryfast','-movflags','+faststart'])
 pipe.send(None)
 @lru_cache(16)
 def plate(k,i,phase):
  clip,idx=match[k]
  index=idx.index(i) if i in idx else None
  info=('Supplied key '+str(index)) if index is not None else 'Inferred transition'
  b=Image.new('RGBA',(width,height),'#1b2024')
  dr=ImageDraw.Draw(b)
  text(dr,(26,12),'R9    /    PISTOL    /    '+clip.upper()+'    /    '+phase,23)
  text(dr,(1268,14),info+'     ·     Runtime key '+str(i),21,'#f4cd73')
  w=320 if wide else 213
  for j,d in enumerate([2,1,3,5] if wide else order):
   cols=2 if wide else 3
   panel(b,(j%cols)*w*3,58+j//cols*449,w,449,d,clip,i,k,index,(149 if k.startswith("Shot") else 166) if wide else 155)
  if not i and k=='Idle' and phase=='Hold':b.convert('RGB').save(F/'idle-poster.jpg',quality=93)
  return b.convert('RGB').tobytes()
 total=0
 for k,i,phase,n in seq:
  pixels=plate(k,i,phase)
  for _ in range(n):pipe.send(pixels)
  total+=n
 pipe.close()
 print(name,total,'frames')
if __name__=='__main__':
 idle=[('Idle',0,'Hold',60)]
 idle+=[('Idle',i,'At speed',3 if i%2 else 2) for i in range(11)]
 idle+=[('Idle',0,'Hold',40)]+[('Idle',i,'Study',12) for i in range(11)]+[('Idle',0,'Hold',60)]
 video('idle-six',idle)
 clips=[('Walk',[2,2,1,2,2,2,1,2]*3,8),('Shot1',[3,2,4,2,2,3,3,3,11],9),('Shot2',[3,4,2,3,4,3,12],7)]
 seq=[('Idle',0,'Hold',28)]+[('Equip',i,'Draw',4) for i in range(6)]
 for k,durations,count in clips:
  seq.extend((k,i%count,'At speed',n) for i,n in enumerate(durations))
 for k,_,count in clips:seq.extend((k,i,'Study',8) for i in range(count))
 video('walk-fire',seq,True)
def wipe():
 from study9 import supplied
 pipe=ff.write_frames(str(F/'wipe.mp4'),(1920,1080),fps=24,codec='libx264',quality=None,macro_block_size=1,output_params=['-threads','2','-crf','15','-preset','veryfast','-movflags','+faststart'])
 pipe.send(None)
 total=0
 key='pistol/Idle'
 for pair in [(3,2),(4,1),(5,0)]:
  for rate in [1,4]:
   keys=[(0,18 if rate==1 else 12)]
   keys+=[(i,round((i+1)*24*.105*rate)-round(i*24*.105*rate)) for i in range(11)]
   if rate==4:keys.append((0,20))
   for i,n in keys:
    b=Image.new('RGBA',(1920,1080),'#1b2024')
    text(ImageDraw.Draw(b),(22,15),'R9    /    LEFT ARM     •     '+('Real time' if rate==1 else 'Quarter speed')+'      /      '+names[pair[0]]+'  +  '+names[pair[1]],24)
    text(ImageDraw.Draw(b),(1330,15),'Runtime key  '+str(i)+'     /     '+('Supplied' if i<9 else 'Inferred return'),23,'#f4cd73')
    for row,d in enumerate(pair):
     for j,data in enumerate((supplied(d,i) if i<9 else None,frame(old[key][i][d],True),frame(table[key][i][d]))):
      bg=Image.new('RGBA',(637,507),'#605e59')
      dr=ImageDraw.Draw(bg)
      dr.rectangle((0,0,256,507),fill='#4b4b4b')
      text(dr,(14,11),names[d]+'   /   '+['SUPPLIED','R8','R9'][j],20,'#f4cd73' if j==2 else '#f5efdc')
      if data:
       im,u,v,r=data
       m,t,a,c=im.getchannel('A').getbbox()
       # Fixed framing per direction. All toes through crown also shown alongside.
       bias=[-13,-43,0,22,43,14][d]
       assert 0<128+bias/2+(m-u)*212/r<128+bias/2+(a-u)*212/r<256
       assert 36<451+(t-v)*212/r<451+(c-v)*212/r<506
       assert 257<448+bias+(m-u)*308/r<448+bias+(a-u)*308/r<637
       paint(bg,128+bias/2,451,data,212)
       detail=Image.new('RGBA',(380,507))
       paint(detail,191+bias,572,data,308)
       bg.alpha_composite(detail,(257,0))
      else:text(dr,(290,238),'No supplied key',20)
      b.alpha_composite(bg,(j*640,60+row*510))
    if pair[0]==3 and rate==1 and i==4:b.convert('RGB').save(F/'wipe-poster.jpg',quality=95)
    pixels=b.convert('RGB').tobytes()
    for _ in range(n):pipe.send(pixels)
    total+=n
 pipe.close()
 print('wipe',total,'frames')
if __name__=='__main__':wipe()
