"""Observed pistol sheet keys in supplied order. Same scale and pivot per take."""
from sources4 import *
from compare2 import prior,old
from overlays import center
def pistol():
 frames=[];w,h=368,400
 proc=subprocess.Popen([ff.get_ffmpeg_exe(),'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1104x488','-r','11','-i','-','-vcodec','libx264','-threads','2','-crf','16','-pix_fmt','yuv420p',str(F/'pistol.mp4')],stdin=subprocess.PIPE)
 for k in ['Shot1','Shot2','Idle','Equip','Walk']:
  u=153/pistolPPM[k];p=153/127.5
  for d in [1,0,2,3,4,5]:
   plates=[];calibration=[]
   for i in range(shots[k]):
    take,key=lookup(k,i)
    src=cell(k,i,d)
    row=[]
    for atlas,reader in [(old,prior),(table,page)]:
     name,x,y,a,b,dx,dy,*_=atlas[take][key][d]
     im=reader(name).crop((x,y,x+a,y+b))
     calibration.append(center(src)*u-(center(im)-[dx,dy])*p)
     row.append((im,dx*p,dy*p,p))
    plates.append((take,key,src,row))
   ox,oy=np.median(calibration,axis=0)
   for i,(take,key,src,row) in enumerate(plates):
    a=Image.new('RGBA',(3*w,h+88),'#202320');draw=ImageDraw.Draw(a)
    for j,(im,x,y,s) in enumerate([(src,ox,oy,u),*row]):
     draw.rectangle((w*j,44,w*j+w-3,h+44),fill='#53504b')
     text(draw,(j*w+12,12),['SUPPLIED','R3    /    d30f341','R4    /    pistol'][j],17)
     place(a,w*j+w*.43-x,380-y,im,s)
    text(draw,(12,454),f'{len(frames):03d}     {names[d]}      {k}   {i}        /       {take}   {key}      •     observed column',18)
    proc.stdin.write(a.convert('RGB').tobytes())
    frames.append([len(frames),k,i,names[d],take,key])
    if d==1:a.convert('RGB').save(F/f'pistol-{k}-{i}.jpg',quality=96)
 proc.stdin.close();assert proc.wait()==0 and len(frames)==180
 (F/'pistol.json').write_text(json.dumps(frames))
 subprocess.run([ff.get_ffmpeg_exe(),'-y','-loglevel','error','-itsscale','4','-i',str(F/'pistol.mp4'),'-c','copy',str(F/'pistol-slow.mp4')],check=True)
if __name__=='__main__':pistol()
