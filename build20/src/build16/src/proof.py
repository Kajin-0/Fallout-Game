import os,sys,json,math,subprocess,csv
import numpy as np
from PIL import Image,ImageFont,ImageDraw
import imageio_ffmpeg
from functools import lru_cache
from math import sin,cos,radians
dirs=['NE','E','SE','SW','W','NW']
skins=['T51b','Vault','Leather','Jacket','Combat']
target=Image.open('refs/Male_T51b_Kick.webp').convert('RGB')
dodge=Image.open('refs/Male_T51b_dodge.webp').convert('RGB')
raw=Image.open('refs/Male_original_sheet.png').convert('RGB')
bones={k:json.load(open('proof/'+k+'-bones.json')) for k in skins}
@lru_cache(maxsize=16)
def atlas(k,kind):
 return Image.open('art/'+kind+'-'+k+'.webp').convert('RGBA')
def cell(src,r,i,n):
 return src.crop((round(src.width*i/n),round(src.height*r/6),round(src.width*(i+1)/n),round(src.height*(r+1)/6)))
def low(r,i):
 return raw.crop((round(i*14.8),100+r*18,round((i+1)*14.8),118+r*18))
def ref(kind,r,i):
 if kind=='kick':return cell(target,r,i,16)
 bands=[0,355,698,1036,1377,1719,2048]
 return dodge.crop((round(i*dodge.width/8),bands[r],round((i+1)*dodge.width/8),bands[r+1]))
def game(k,kind,r,i):
 return cell(atlas(k,'kick' if kind=='kick' else 'react'),r,i if kind=='kick' else i+5,16 if kind=='kick' else 13)
def mask(im):
 a=np.asarray(im)
 if a.shape[2]==4:return a[:,:,3]>68
 if im.width<20:return a.min(2)>47
 return a.max(2)>78
def bounds(im):
 yy,xx=np.where(mask(im))
 return [int(x) for x in (xx.min(),yy.min(),xx.max(),yy.max())]
def height(im):
 b=bounds(im);return b[3]-b[1]+1
def project(k,r,i,j,kind='kick',ground=False):
 x,y,z=bones[k][kind+str(i)][j];a=radians([150,90,30,-30,-90,-150][r]);e=radians(22.5)
 if ground:z=0
 f=(164 if k=='T51b' else 170)/1.6
 return np.array([160+f*(y*sin(a)-x*cos(a)),378/1.6-f*(z*cos(e)-(x*sin(a)+y*cos(a))*sin(e))])
# Boot location estimates in reference crops. The dark cast shadow is excluded.
# Use the planted ankle's visible column for separated feet, otherwise the lowest boot.
def sole(im,r,i):
 m=mask(im);b=bounds(im)
 if r in (1,4) and 3<=i<=10 and im.width>100:
  xs=[40,51,47,47,50,64,62,57] if r==1 else [79,82,82,84,84,79,63,71]
  x=xs[i-3];y=int(np.where(m[:,x-10:x+11])[0].max())
  return np.array([x,y])
 yy,xx=np.where(m)
 xx=xx[yy>=b[3]-max(1,int(im.height*.055))]
 return np.array([float(np.median(xx)),b[3]])
def game_sole(im,ref_xy=None):
 m=mask(im);yy,xx=np.where(m)
 if ref_xy is not None:
  near=(np.abs(xx-ref_xy[0])<26)&(np.abs(yy-ref_xy[1])<26)
  if near.any():yy,xx=yy[near],xx[near]
 b_bot=int(yy.max())
 xx=xx[yy>=b_bot-4]
 return np.array([float(np.median(xx)),float(b_bot)])
def toe(im,r):
 y,x=np.where(mask(im))
 select=x>x.max()-height(im)*.093 if r==1 else x<x.min()+height(im)*.093
 return float(np.median(y[select]))
def norm(im,foot,H):
 x,y=foot;a,b,c,d=bounds(im)
 return np.round((np.array([a-x,y-b,c-x,y-d])*100/H),2).tolist()
def metrics():
 records=[];summary={}
 for k in skins:
  poses=bones[k]
  drift=[];sole_drift=[];idle=[];flex=[]
  for r in range(6):
   H=height(game(k,'kick',r,0))
   s0=game_sole(game(k,'kick',r,0),project(k,r,0,'foot.L',ground=True))
   for i in range(16):
    f=project(k,r,i,'foot.L');drift.append(np.linalg.norm(f-project(k,r,0,'foot.L'))*100/H)
    if 3<=i<=10:
     si=game_sole(game(k,'kick',r,i),project(k,r,i,'foot.L',ground=True));sole_drift.append(np.linalg.norm(si-s0)*100/H)
    if not r:
     b=poses['kick'+str(i)]
     for side in 'RL':
      u,v,w=[np.array(b[t+'.'+side]) for t in ['thigh','shin','foot']]
      flex.append(math.degrees(math.acos(np.clip(np.dot(v-u,w-v)/np.linalg.norm(v-u)/np.linalg.norm(w-v),-1,1))))
   base=Image.open('art/shift-Leather.webp' if k=='Leather' else 'proof/base-'+k+'.webp')
   idle.append(abs(H/(height(cell(base,r,0,9 if k=='T51b' else 17))*230/(base.height/6))-1)*100)
  summary[k]={'drift_100px':round(float(max(drift)),6),'sole_band_drift_100px':round(float(max(sole_drift)),2),'max_endpoint_height_delta_pct':round(max(idle),2),'knee_flex_degrees':[round(min(flex),2),round(max(flex),2)]}
  for r in [1,4]:
   im=game(k,'kick',r,6);H=height(game(k,'kick',r,0))
   summary[k][dirs[r]+'_boot_pct']=round(100*(project(k,r,6,'foot.L',ground=True)[1]-toe(im,r))/H,1)
 for r in range(6):
  h0=height(low(r,0));h1=height(ref('kick',r,0));h2=height(game('T51b','kick',r,0))
  for i in range(16):
   src=low(r,i);t=ref('kick',r,i);now=game('T51b','kick',r,i)
   row=[dirs[r],i+1,i/16]
   for im,H,foot in [(src,h0,sole(src,r,i)),(t,h1,sole(t,r,i)),(now,h2,project('T51b',r,i,'foot.L',ground=True))]:
    row.extend([*bounds(im),*np.round(foot,3),*norm(im,foot,H)])
   records.append(row)
  if r in [1,4]:
   for im,H,label in [(low(r,6),h0,'sheet'),(ref('kick',r,6),h1,'reference')]:
    summary.setdefault(label,{})[dirs[r]+'_boot_pct']=round(100*(sole(im,r,6)[1]-toe(im,r))/H,1)
 with open('proof/kick-96.csv','w') as out:
  w=csv.writer(out);w.writerow(['direction','exposure','seconds']+[src+'_'+label for src in ['sheet','reference','game'] for label in ['left','top','right','bottom','support_x','support_y','left100','top100','right100','bottom100']]);w.writerows(records)
 summary['impact_s']=6.5/16
 print(json.dumps(summary,indent=1),flush=True);json.dump(summary,open('proof/motion.json','w'),indent=2)
bg=(28,31,33);tile=(47,49,50);ink='#e8ddc6';gold='#e3ab53';green='#a8ce88'
@lru_cache(None)
def font(h):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',h)
def text(im,x,y,t,h=15,c=ink):
 ImageDraw.Draw(im).text((x,y),t,font=font(h),fill=c)
def place(out,im,center,H,scale,anchor=None):
 # One uniform scale per row, never pose-by-pose bounding-box fitting.
 ratio=scale/H
 if anchor is None:anchor=(im.width/2,im.height*.90)
 p=tuple(int(round(v-x*ratio)) for v,x in zip(center,anchor))
 a=im.resize((round(im.width*ratio),round(im.height*ratio)),Image.Resampling.NEAREST if im.width<20 else Image.Resampling.LANCZOS)
 out.paste(a,p,a if a.mode=='RGBA' else None)
def comparison(kind):
 n=16 if kind=='kick' else 8;size=146 if n==16 else 188
 b=3 if n==16 else 2;row=153 if n==16 else 189
 out=Image.new('RGB',(100+size*n,57+6*b*row),bg)
 text(out,16,12,'LAST DRAW     /     '+kind.upper()+'     /     ONE COLUMN PER EXPOSURE     ·     16 FPS',19,gold)
 for i in range(n):
  text(out,100+i*size+size//2-10,36,'%02d'%(i+1),15,green if i==6 else ink)
 for r,d in enumerate(dirs):
  for j,label in enumerate((['Sheet','Guide','Rig 16'] if n==16 else ['Guide','Rig 16'])):
   y=57+(r*b+j)*row
   text(out,10,y+row//2-27,d,16,gold);text(out,10,y+row//2-2,label,14)
   for i in range(n):
    tileim=Image.new('RGB',(size-2,row-3),tile)
    if label=='Sheet':
     v=low(r,i);H=height(low(r,0));base=(v.width/2,v.height-1)
    elif label=='Guide':
     v=ref(kind,r,i);H=height(ref(kind,r,0 if n==16 else 7));base=(v.width/2,v.height-4)
    else:
     v=game('T51b',kind,r,i);H=height(game('T51b','kick',r,0));base=(160,252)
    place(tileim,v,(size/2,row*.87),H,row*.695,base)
    out.paste(tileim,(100+i*size,y))
  ImageDraw.Draw(out).line((0,y+row-1,out.width,y+row-1),fill='#92734c')
 out.save('proof/'+kind+'-sync.jpg',quality=94)
def fitviews():
 out=Image.new('RGB',(1512,1160),bg)
 text(out,24,18,'REST    /    STRIDE    /    HIGH KICK                                      VAULT    ·    MK I BEFORE    ·    MK I AFTER',20,gold)
 old=Image.open('proof/old-leather.webp');vault=Image.open('proof/base-Vault.webp');after=Image.open('art/shift-Leather.webp')
 for q,(k,im) in enumerate([('Vault',vault),('Mk I  /  15',old),('Mk I  /  16',after)]):
  for s,i in enumerate([0,5]):
   y=55+(s*3+q)*125;text(out,22,y+45,k,15)
   for r in range(6):
    v=cell(im,r,i,17);place(out,v,(260+r*218,y+110),194,105,(100,204))
 for r in range(6):
  x=147+r*226;text(out,x+60,818,dirs[r],16,green)
  place(out,game('Leather','kick',r,6),(x+103,1029),194,170,(160,236))
  place(out,game('Vault','kick',r,6),(x+107,1140),194,92,(160,236))
 out.save('proof/fit.jpg',quality=96)
 out=Image.new('RGB',(1488,1132),bg)
 for q,k in enumerate(skins):
  text(out,20,q*222+86,k,18,gold)
  for r in range(6):
   place(out,game(k,'kick',r,6),(239+r*221,q*222+190),194,158,(160,236))
 out.save('proof/outfits.jpg',quality=95)
def movie():
 W,H=1440,816
 ff=[imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-threads','1','-f','rawvideo','-pix_fmt','rgb24','-s','1440x816','-r','16','-i','-','-an','-vcodec','libx264','-threads','2','-filter_threads','1','-pix_fmt','yuv420p','-crf','16','-preset','fast','-movflags','+faststart','proof/compare.mp4']
 proc=subprocess.Popen(ff,stdin=subprocess.PIPE)
 for r,d in enumerate(dirs):
  for kind,n in [('kick',16),('dodge',8)]:
   for i in range(n+6):
    j=min(i,n-1);out=Image.new('RGB',(W,H),bg)
    text(out,46,30,'LAST DRAW     /     16',25,gold);text(out,530,27,d+'     /     '+kind.upper(),29)
    text(out,1140,32,'16 FPS     ·     %02d / %02d'%(j+1,n),21,green)
    for col,label in enumerate(['Guide','T51b','Vault','Leather','Jacket','Combat']):
     x=30+460*(col%3);y=88+354*(col//3)
     frame=Image.new('RGB',(454,345),tile)
     if col:
      im=game(label,kind,r,j);base=(160,240);h=height(game(label,'kick',r,0))
     else:
      im=ref(kind,r,j);base=(im.width/2,im.height-6);h=height(ref(kind,r,0 if kind=='kick' else 7))
     place(frame,im,(227,286),h,222,base)
     text(frame,17,309,{'Guide':'Supplied reference','Leather':'Leather Mk I','T51b':'T-51b'}.get(label,label),18,gold if not col else ink)
     out.paste(frame,(x,y))
    if kind=='kick' and i==6:ImageDraw.Draw(out).rectangle((30,798,1404,804),fill=green)
    proc.stdin.write(out.tobytes())
 proc.stdin.close();assert proc.wait()==0
metrics()
comparison('kick');comparison('dodge');fitviews();movie()
