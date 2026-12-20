from camera5 import projection
"""Private comparison sheets, motion reel and independent reprojection checks."""
from arms import *
from PIL import Image,ImageDraw,ImageFont
import imageio_ffmpeg as ff,subprocess
from functools import lru_cache
ref=json.load(open(R/'reference_map.json'))['clips']
F=R/'proof';S=F/'comparisons';S.mkdir(exist_ok=True)
mapping=dict(Chest_Burst='body/Chest',Chunk_Death='body/Chunk',Climb_Up='body/Climb',Knockdown_Forwards='body/Forward',Knockdown_Backwards='body/Back',LavStill_On_Chest_Bloodpool='body/Pool',LavStill_On_Back='body/Supine',Stand_Up_On_Back='body/RiseBack',Rifle_Burst='huntingRifle/Fire',Rifle_Walk='huntingRifle/Walk',Rifle_Shot1='huntingRifle/Raise',Rifle_Idle='huntingRifle/Idle',SMG_Walk='smg10/Walk',SMG_Burst='smg10/Fire',Spear_Walk='spear/Walk',Spear_Equip='spear/Equip',Spear_Thrust='spear/Thrust',Spear_Ref='spear/Ready')
mapping['Stand_Up_On-Chest']='body/RiseChest'
# Visual calibration in pixels per metre. One fixed value for the whole sheet.
scale={**ppm,'Rifle_Walk':173,'SMG_Walk':181,'Rifle_Burst':172,'Rifle_Shot1':185,'Spear_Ref':159,'Spear_Equip':98,'Spear_Thrust':92,'Spear_Walk':114,'Rifle_Idle':114,'Knockdown_Forwards':178,'Knockdown_Backwards':119,'LavStill_On_Back':175,'LavStill_On_Chest_Bloodpool':175,'Chest_Burst':88,'Chunk_Death':76,'Stand_Up_On_Back':68,'Stand_Up_On-Chest':86}
single=dict(Knockdown_Forwards=5,Knockdown_Backwards=5,Chest_Burst=5,Chunk_Death=5)
names=['NE','E','SE','SW','W','NW']
table=json.load(open(O/'Vault-table.json'));motion=json.load(open(O/'Vault-motion.json'))
@lru_cache(3)
def page(name):return Image.open(Path('art/human')/name).convert('RGBA')
def tile(data):
 name,x,y,w,h=data[:5]
 return page(name).crop((x,y,x+w,y+h))
def stats(v):
 a=list(v)
 return dict(n=len(a),median=round(float(np.median(a)),3),p90=round(float(np.percentile(a,90)),3),max=round(float(max(a)),3)) if a else {}
def coord(k,i,d):
 p={name:projection(motion[mapping[k]][i])[d]@A(v)*scale[k] for name,v in motion[mapping[k]][i]['points'].items()}
 p['frontBoot']=p['rearBoot']=p['bootA'];p['leadBoot']=p['bootB'];p['rearHand']=p['handB']
 if 'grip' not in p:p['grip']=p['handA']
 return p
def register(k,i,d,f):
 # A/B are approximate visible contacts, not always anatomical sides.
 # Resolve pair identity once per image using relative order, not error magnitude.
 p=coord(k,i,d)
 for name in ('boot','hand','knee'):
  a,b=name+'A',name+'B'
  if b in f and a in f and (A(f[b])-f[a])@(p[b]-p[a])<0:p[a],p[b]=p[b],p[a]
  elif a in f and b not in f and name=='boot' and k.startswith('Stand'):p[a]=min([p[a],p[b]],key=lambda pt:pt[0])
 boots=[name for name in f if 'boot' in name.lower()]
 anchor=max(boots,key=lambda name:f[name][1]) if boots else 'belt' if 'belt' in f else 'head'
 if k.startswith('Knockdown') and i>1:anchor='belt'
 if k=='Spear_Thrust' and i in (3,4):anchor=max(boots,key=lambda name:f[name][0])
 if k=='Climb_Up':anchor='handA' if i<4 else 'handB'
 offset=A(f[anchor])-p[anchor]
 score={name:round(float(np.linalg.norm(v-p[name]-offset)/(1.72*scale[k])*100),3) for name,v in f.items() if name!=anchor and name in p}
 return dict(anchor=anchor,offset=offset.tolist(),percentHeight=score)
def text(draw,xy,t,size=17,col='#efe6cd'):
 draw.text(xy,t,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',size),fill=col)
def place(im,x,y,tile,ratio):
 v=tile.resize(tuple(max(1,round(a*ratio)) for a in tile.size),Image.Resampling.LANCZOS)
 im.alpha_composite(v,(round(x),round(y)))
@lru_cache(None)
def ground():return json.load(open(O/'ground.json'))
def stain(out,key,i,d,x,y,v):
 row=ground().get(key+':'+str(i))
 if row:
  u,t,w,h,dx,dy=row[d]
  place(out,x-dx*v,y-dy*v,page('ground.webp').crop((u,t,u+w,t+h)),v)
@lru_cache(None)
def layers():return json.loads((O/'Vault-layers.json').read_text())
def layer(out,mode,key,i,d,x,y,v):
 cells=layers()[mode].get(key+':'+str(i))
 if cells:
  r=cells[d];u=v*r[7]
  place(out,x-r[5]*u,y-r[6]*u,tile(r),u)
def pair(k,im,d,i,w,h):
 b=ref[k];src=i if b['facingAxis']!='column' else d
 row=d if b['facingAxis']=='row' else 0
 a=im.crop((b['x'][src],b['y'][row],b['x'][src+1],b['y'][row+1]))
 r=table[mapping[k]][i][d];art=tile(r)
 out=Image.new('RGBA',(2*w,h),'#564f47');draw=ImageDraw.Draw(out)
 draw.rectangle((w,0,w*2,h),fill='#474845')
 # Display both at a fixed magnification. Reference alone retains supplied padding.
 s=min(w/3.4,(h-16)/2.72)
 u=s/scale[k];v=s/127.5
 cx=w*.5;cy=h*.81
 ox=cx
 if 'Thrust' in k:ox-=.26*s*np.sin(angles[d])
 dx=ox+w;dy=cy
 left=cx-u*b['width']/b['cols']/2
 top=cy-u*b['height']/b['rows']*.94
 if k.startswith('LavStill'):top=cy-u*b['height']*.46
 if k=='Climb_Up':top=cy-u*b['height']/b['rows']*.91
 if k=='Spear_Equip':top=cy-u*b['height']/b['rows']*.95
 if k in ('Chest_Burst','Chunk_Death'):top=cy-u*(190 if k=='Chest_Burst' else 204)
 draw.line([w,cy,w*2,cy],fill='#696659')
 stain(out,mapping[k],i,d,dx,dy,v)
 layer(out,'shadows',mapping[k],i,d,dx,dy,v)
 place(out,left,top,a,u)
 place(out,dx-r[5]*v,dy-r[6]*v,art,v)
 layer(out,'lights',mapping[k],i,d,dx,dy,v)
 text(draw,(9,h-21),names[d]+'    %02d'%i,13)
 return out
def run():
 results={};total=0;seams={};series={};count=0
 proc=subprocess.Popen([ff.get_ffmpeg_exe(),'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1120x548','-r','11','-i','-','-vcodec','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(F/'motion.mp4')],stdin=subprocess.PIPE)
 for k in marks:
  b=ref[k];im=Image.open(R/'source'/b['file']).convert('RGBA')
  alpha=np.array(im)[:,:,3]>96
  seams[k]=dict(vertical=sum(int((alpha[:,x-1]&alpha[:,x]).sum()) for x in b['x'][1:-1]),horizontal=sum(int((alpha[y-1]&alpha[y]).sum()) for y in b['y'][1:-1]))
  n=b['framesPerDirection'];dirs=[single[k]] if k in single else range(6)
  tests=[];lens=[]
  for i,f in enumerate(marks[k]['frames']):
   d=single.get(k,i if b['facingAxis']=='column' else 1)
   reg=register(k,0 if b['facingAxis']=='column' else i,d,f)
   total+=len(f);tests.append(reg);lens.extend(reg['percentHeight'].values())
   for key,x in reg['percentHeight'].items():series.setdefault(key,[]).append(x)
  results[k]=dict(measured=stats(lens),frames=tests,scale=scale[k])
  poses=[(d,i) for d in dirs for i in range(n)]
  count+=len(poses)
  cols=4 if len(poses)>6 else 3
  grid=Image.new('RGB',(cols*568,54+((len(poses)+cols-1)//cols)*246),'#1d211f')
  text(ImageDraw.Draw(grid),(15,13),k.replace('_',' ')+'      /      Reference    ·    Vault 13      /      '+str(len(poses))+' views',21)
  for j,(d,i) in enumerate(poses):grid.paste(pair(k,im,d,i,282,242),(j%cols*568,54+j//cols*246))
  grid.save(S/(k+'.jpg'),quality=94)
  order=[(d,i) for d in ([1,0] if b['facingAxis']=='row' and n>1 else dirs) for i in range(n)]
  for j,(d,i) in enumerate(order):
   canvas=Image.new('RGB',(1120,548),'#20231f')
   dr=ImageDraw.Draw(canvas)
   text(dr,(18,12),'Supplied   /   '+k.replace('_',' '),22)
   text(dr,(580,12),'Vault 13    ·    '+names[d]+'    /    '+str(i+1)+' of '+str(n),22)
   canvas.paste(pair(k,im,d,i,560,492),(0,56))
   for repeat in range(4 if n==1 else 3 if i in [0,n-1] else 1):proc.stdin.write(canvas.tobytes())
  print(k,stats(lens),flush=True)
 proc.stdin.close();assert proc.wait()==0
 assert count==771 and total==750
 info=dict(sourceCells=count,annotations=total,errorsPercentHeight=stats([v for values in series.values() for v in values]),byPoint={key:stats(values) for key,values in series.items()},seamCrossingPixels=seams,sheets=results)
 (F/'landmarks.json').write_text(json.dumps(info,indent=2))
if __name__=='__main__':run()
