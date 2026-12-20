"""Read the exact encoded atlas cells, without reposing or relighting."""
from fit8 import *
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
  text(dr,(12,9),names[d]+'    '+['SUPPLIED','R7','R8'][j],16,'#f4cd73' if j==2 else '#f5efdc')
  if data:
   im,u,v,r=data
   x0=w*.5
   if k!='Idle':
    x0+=(-34 if d in (1,2) else 24) if k.startswith('Shot') else 0
    # Align visible soles for the secondaries at a fixed scale per set.
    if j and k!='Walk':
     im,u,v,r=align_sole(data);data=im,u,v,r
    if k=='Walk' and not j:
     _,bu,bv,br=align_sole(entries[2])
     u-=(bu-entries[2][1])*r/br;v-=(bv-entries[2][2])*r/br
     data=im,u,v,r
   y0=h-(62 if k=='Idle' else 66)
   if k=='Idle' and not j and index:
    _,bu,bv,br=align_sole(neutral(d))
    data=im,u+(entries[0][3]/br)*(anchors[str(d)][0]-bu),v+(entries[0][3]/br)*(anchors[str(d)][1]-bv),r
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
  text(dr,(26,12),'R8    /    PISTOL    /    '+clip.upper()+'    /    '+phase,23)
  text(dr,(1268,14),info+'     ·     Runtime key '+str(i),21,'#f4cd73')
  w=320 if wide else 213
  for j,d in enumerate([2,1,3,5] if wide else order):
   cols=2 if wide else 3
   panel(b,(j%cols)*w*3,58+j//cols*449,w,449,d,clip,i,k,index,166 if wide else 198)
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
