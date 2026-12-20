"""Reproduce the frame order of the first reel. Three concurrent sources."""
import review as rv
from review import *
import csv
B=Path(os.environ['B'])
oldGround=json.load(open(Path(os.environ['R5'])/'proof/ground.json'))
oldlayers=json.load(open(O/'prev/Vault-layers.json'))
old=json.load(open(O/'prev/Vault-table.json'))
oldmotion=json.load(open(O/'prev/Vault-motion.json'))
@lru_cache(3)
def prior(name):return Image.open(Path(os.environ['W5'])/'art/human'/name).convert('RGBA')
def previous(k,i,d,w,h):
 name,x,y,c,r,dx,dy,*_=old[mapping[k]][i][d]
 a=prior(name).crop((x,y,x+c,y+r))
 s=min(w/3.4,(h-16)/2.72);v=s/127.5
 out=Image.new('RGBA',(w,h),'#494744')
 ox=w/2-(.26*s*np.sin(angles[d]) if 'Thrust' in k else 0)
 pool=oldGround.get(mapping[k]+':'+str(i))
 if pool:
  u,t,w0,h0,ox0,oy0=pool[d]
  place(out,ox-ox0*v,h*.81-oy0*v,prior('ground.webp').crop((u,t,u+w0,t+h0)),v)
 for layer in ('shadows','plate','lights'):
  if layer=='plate':place(out,ox-dx*v,h*.81-dy*v,a,v);continue
  group=oldlayers[layer].get(mapping[k]+':'+str(i))
  if group:
   file,u,t,w0,h0,ox0,oy0,f=group[d]
   place(out,ox-ox0*v*f,h*.81-oy0*v*f,prior(file).crop((u,t,u+w0,t+h0)),v*f)
 return out
def scene(k,im,i,d):
 w,h=508,484
 new=pair(k,im,d,i,w,h)
 tiles=[new.crop((0,0,w,h)),previous(k,i,d,w,h),new.crop((w,0,2*w,h))]
 out=Image.new('RGB',(3*w,820),'#1e211f');draw=ImageDraw.Draw(out)
 terminal=k in ('Chunk_Death','Chest_Burst')
 point='grip' if k.startswith(('SMG','Rifle','Spear')) else 'handA'
 b=ref[k];u=min(w/3.4,(h-16)/2.72)
 for col,(art,title) in enumerate(zip(tiles,['SUPPLIED','R5    /    6e6ec6c','R6    /    shared motion'])):
  text(draw,(col*w+12,12),title,19)
  out.paste(art,(col*w,46))
  if col:
   p=(oldmotion if col==1 else motion)[mapping[k]][i]['points']
   focus=(A(p['belt'])*.48+A(p['head'])*.52) if terminal else A(p.get(point,p['handA']))
   pt=projection((oldmotion if col==1 else motion)[mapping[k]][i])[d]@focus
   x=w/2+u*(pt[0]-(.26*np.sin(angles[d]) if 'Thrust' in k else 0))
   y=h*.81+pt[1]*u
  else:
   f=marks[k]['frames'][d if b['facingAxis']=='column' else i]
   if d==single.get(k,1) or b['facingAxis']=='column':
    x,y=f.get(point,f.get('handB',f.get('head',[0,0])))
    if terminal:
     x,y=A(f['belt'])*.48+A(f.get('head',[f['belt'][0]-10,f['belt'][1]-14]))*.52
    x=w/2+(x-b['width']/b['cols']/2)*u/scale[k]
    y0=b['height']/b['rows']*(.91 if k=='Climb_Up' else .95 if k=='Spear_Equip' else .94)
    if k.startswith('LavStill'):y0=b['height']*.46
    if k in ('Chest_Burst','Chunk_Death'):y0=190 if k=='Chest_Burst' else 204
    y=h*.81+(y-y0)*u/scale[k]
   else:
    p=motion[mapping[k]][i]['points']
    pt=projection(motion[mapping[k]][i])[d]@A(p.get(point,p['handA']))
    x=w/2+pt[0]*u;y=h*.81+pt[1]*u
  x=round(np.clip(x,127,w-127));y=round(np.clip(y,58,h-58))
  a=art.crop((x-127,y-58,x+127,y+58)).resize((w,232),Image.Resampling.LANCZOS)
  out.paste(a,(col*w,538))
  draw.line([col*w,0,col*w,770],fill='#161814',width=3)
 return out
def film():
 index=[];seeks=[2,5,6,*range(21,27),*range(44,53),96,97,98,99,126,149,150,155,248,288,289,315,318,322,357,368,371,387,389,392,414,416,418,421,434,454]
 proc=subprocess.Popen([ff.get_ffmpeg_exe(),'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1524x820','-r','11','-i','-','-vcodec','libx264','-threads','3','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(F/'compare.mp4')],stdin=subprocess.PIPE)
 for k in marks:
  b=ref[k];im=Image.open(R/'source'/b['file']).convert('RGBA')
  n=b['framesPerDirection'];dirs=[single[k]] if k in single else range(6)
  for d in ([1,0] if b['facingAxis']=='row' and n>1 else dirs):
   for i in range(n):
    out=scene(k,im,i,d)
    for rep in range(4 if n==1 else 3 if i in [0,n-1] else 1):
     a=out.copy();j=len(index)
     index.append([j,round(j/11,4),round(j*4/11,4),k,mapping[k],i,names[d],d])
     text(ImageDraw.Draw(a),(14,782),'n%03d     %.2f s     /    %s    ·    %s    ·    key %d      /      2× detail'%(j,j/11,k,names[d],i),21)
     if j in seeks:a.save(F/('n%03d.jpg'%j),quality=96)
     proc.stdin.write(a.tobytes())
 assert len(index)==473
 proc.stdin.close();assert proc.wait()==0
 with open(F/'frames.csv','w') as out:
  csv.writer(out).writerows([['frame','seconds','quarter_speed_seconds','sheet','clip','key','heading','camera']]+index)
 subprocess.run([ff.get_ffmpeg_exe(),'-y','-loglevel','error','-itsscale','4','-i',str(F/'compare.mp4'),'-c','copy','-movflags','+faststart',str(F/'quarter.mp4')],check=True)
 # Both neighbours in all six cameras, even where the supplied sheet has only NW.
 for j in seeks:
  panel=Image.new('RGB',(6*380,3*2*325+40),'#211e1b')
  for m in [-1,0,1]:
   _,_,_,k,key,i,_,_=index[j+m]
   for d in range(6):
    w,h=380,325
    tiles=[previous(k,i,d,w,h)]
    r=table[key][i][d];new=Image.new('RGBA',(w,h),'#58534b')
    s=min(w/3.4,(h-16)/2.72);v=s/127.5
    ox=w/2-(.26*s*np.sin(angles[d]) if 'Thrust' in k else 0)
    stain(new,key,i,d,ox,h*.81,v)
    layer(new,'shadows',key,i,d,ox,h*.81,v)
    place(new,ox-r[5]*v,h*.81-r[6]*v,tile(r),v)
    layer(new,'lights',key,i,d,ox,h*.81,v)
    for l,a in enumerate(tiles+[new]):
     text(ImageDraw.Draw(a),(8,8),'n%d   %s    %s   %s   %d'%(j+m,names[d],['R5','R6'][l],key,i),14)
     panel.paste(a,(w*d,40+((m+1)*2+l)*h))
  text(ImageDraw.Draw(panel),(8,8),'Adjacent frames    /    R5 above R6    /    all six cameras',18)
  panel.save(F/('n%03d-six.jpg'%j),quality=94)
if __name__=='__main__':film()
