"""Decoded release plates, no retiming across editions or per-angle fit."""
from r14.study import *
from r14.register import readrows
from fit10 import read
import subprocess,math
from PIL import ImageFont
table=json.load(open(O/'Vault-table.json'))
def banks(root):
 return readrows((root.parent/'engine/frames.js').read_text().split('// R10 run banks')[1])
runs={root:banks(root)[:2] for root in (base,cur)}
hip=np.load(F/'Vault-run.npz')['free_mat'][::2,0,2,3]
def shot(root,key,i,d):
 if key.endswith('/Run'):
  files,tab=runs[root]
  idx,x,y,w,h,l,t=tab['Vault'][key.split('/')[0]][i][d][:7]
  return page(root.parent/files[idx]).crop((x,y,x+w,y+h)),l,t,191.25
 if key.startswith('classic/'):
  bank=key[8:];frame=page(root/(bank+'-Vault.webp'))
  w,h,den,oy={'kick':(384,300,106.25,236.25),'interact':(300,294,127.5,261),'shift':(320,368,179,326)}[bank]
  return frame.crop((i*w,d*h,i*w+w,d*h+h)),w/2,oy,den
 return get(root,before if root==base else table,key,i,d)
def reference(key,i,d,old):
 if key=='free/Run':
  n=i//2;im,u=read()[d,n]
  pivot=u-120*project[d]@np.array([0,.028,hip[n]+.108])-[0,1]
  return im,*pivot,120
 s,j,ppm={'pistol/Idle':('Idle',min(i,8),180),'pistol/Equip':('Equip',i,180),
          'pistol/Walk':('Walk',i,177),'pistol/High':('Shot1',[0,1,2,3,3,3,2,1,0][i] if i<9 else 0,171),
          'pistol/Low':('Shot2',[0,0,0,0,1,1,2][i] if i<7 else 0,179),
          'huntingRifle/Idle':('Rifle_Idle',i,107),'huntingRifle/Walk':('Rifle_Walk',i,170),
          'huntingRifle/Raise':('Rifle_Shot1',i,183),'huntingRifle/Fire':('Rifle_Burst',i,174)}[key]
 if key=='pistol/Idle' and i==0:return ref(s,j,d),*anchors[str(d)],ppm
 return register(ref(s,j,d),ppm,old)
def label(im,xy,title,size,col='#f5e6d0'):
 g=ImageDraw.Draw(im);g.text(xy,title,font=ImageFont.truetype('DejaVuSans.ttf',size),fill=col)
def movie(suit=False):
 height=477 if suit else 407
 size=2*height+62
 out=F/('motion.mp4' if suit else 'comparison.mp4')
 p=subprocess.Popen([os.environ['FFMPEG'],'-loglevel','error','-y','-f','rawvideo','-s','1296x'+str(size),'-pix_fmt','rgb24','-r','30','-i','-','-an','-threads','3','-c:v','libx264','-crf','16','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',str(out)],stdin=subprocess.PIPE)
 plan=[]
 def seq(key,dt,angles,count=None):
  if count is None:count=len(table[key])
  for i in range(count):plan.append((key,i,angles,dt))
 if suit:
  seq('classic/shift',.04,[2,0],17);seq('pistol/Stop3',.06,[1,3])
  seq('huntingRifle/Equip',.08,[1,5]);seq('huntingRifle/Walk',.08,[1,5])
  seq('huntingRifle/Stop7',.06,[1,5]);seq('huntingRifle/Raise',.076,[1,2]);seq('huntingRifle/Fire',.068,[1,2])
  seq('huntingRifle/RaiseHigh',.085,[4,0]);seq('huntingRifle/FireHigh',.068,[4,0])
  seq('classic/kick',.075,[2,4],16);seq('classic/interact',.095,[0,1],9)
  for clip,views in [('Climb',[5,1]),('Forward',[2,1]),('RiseChest',[2,1]),('Back',[3,4]),('RiseBack',[3,4]),('Chest',[0,4]),('Chunk',[1,5])]:
   seq('body/'+clip,.095,views)
 else:
  seq('pistol/Equip',.080,[1,3]);seq('pistol/Idle',.105,[1,2]);seq('pistol/Walk',.080,[4,0])
  seq('free/Run',.03015,[1,5],20);seq('free/Run',.03015,[4,2],20)
  seq('pistol/High',.09,[1,3]);seq('pistol/Low',.09,[4,0])
  seq('huntingRifle/Walk',.080,[1,5]);seq('huntingRifle/Idle',.115,[1,2]);seq('huntingRifle/Raise',.076,[1,3]);seq('huntingRifle/Fire',.068,[1,3])
 for slow in (1,4):
  past=0
  for key,i,views,dt in plan:
   count=round(past+dt*30*slow)-round(past);past+=dt*30*slow
   if not count:continue
   bg=Image.new('RGB',(1296,size),'#202525')
   label(bg,(26,15),key.replace('/','    /    ')+'      •     %02d'%i,21)
   label(bg,(965,18),('Normal cadence' if slow==1 else 'Quarter speed')+'     /     '+('pose study' if suit else 'sheet study'),16,'#f4c885')
   width=648 if suit else 432
   scale=143 if suit else 169
   for row,d in enumerate(views):
    a=shot(base,key,i,d);b=shot(cur,key,i,d)
    entries=[('R13',a),('R14',b)]
    if not suit:entries.insert(0,('Supplied',reference(key,i,d,a)))
    for col,(tag,entry) in enumerate(entries):
     y=54+(height+3)*row;x=width*col
     tile=Image.new('RGBA',(width-3,height),'#514f49')
     floor=339 if suit else 340
     if key=='body/Climb':floor=347
     refx=0 if suit else [.09,.19,.09,-.09,-.19,-.09][d]
     center=(height*.5-floor)/scale
     ImageDraw.Draw(tile).line((0,floor,width,floor),fill='#716e63')
     im=place(entry,width-3,height,scale,refx,center)
     edge=np.asarray(im)[:,:,3]
     if max(edge[0].max(),edge[-1].max(),edge[:,0].max(),edge[:,-1].max())>96:
      print('border',key,d,i,tag,flush=True)
     tile.alpha_composite(im)
     label(tile,(12,12),tag+'    '+dirs[d],16,'#ffcd7b' if tag=='R14' else '#e3ddce')
     bg.paste(tile,(x,y))
   p.stdin.write(bg.tobytes()*count)
 p.stdin.close();assert p.wait()==0
 print('movie',out.name,len(plan),flush=True)
if __name__=='__main__':movie();movie(True)
