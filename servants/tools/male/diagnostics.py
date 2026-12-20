"""Alternate cameras, contact annotations and an equipment turntable. Proof only."""
from flight import *
from review import F,text,tile,table,place
from arms import weapon,weapons
from body import play
from PIL import ImageDraw
B=Path(os.environ['B']);Aroot=Path(os.environ['A'])
def center(canvas,im,x,y,w,h,scale=1):
 a=min(w/im.width,h/im.height,scale)
 place(canvas,x+(w-a*im.width)/2,y+(h-a*im.height)/2,im,a)
def board():
 old=np.load(B/'work/Vault-keys.npz')
 refs={'pistol':Aroot/'lastdraw-18/refs/10mm_Pistol.webp'}
 for w,file in zip(weapons[1:],['223_Pistol','Plasma_Pistol','Hunting_Rifle','Combat_Shotgun','Laser_Rifle','10mm_SMG','Spear']):
  refs[w]=Path('art/items')/(file+'.webp')
 out=Image.new('RGBA',(2304,8*264+68),'#26251f');draw=ImageDraw.Draw(out)
 for x,t in [(12,'Supplied'),(349,'R1'),(638,'R2    ·    orthographic'),(1030,'NE             E               SE              SW             W               NW')]:text(draw,(x,17),t,22)
 gun=Image.open('art/gun-Vault.webp').convert('RGBA')
 for j,w in enumerate(weapons):
  y=60+j*264
  draw.rectangle((0,y,out.width,y+260),fill='#63594c' if j%2==0 else '#514c43')
  text(draw,(8,y+4),w,19)
  center(out,Image.open(refs[w]).convert('RGBA'),4,y+35,327,216,2)
  if w+'0' in old:
   mesh=tuple(old[w+str(i)] for i in range(3))
   a=list(render_prop(mesh,ppm=251))[1][0]
  else:
   a=gun.crop((28*300,294,29*300,588))
   a=a.crop(a.getbbox())
   text(draw,(350,y+11),'Shared shot plate',14)
  center(out,a,340,y+19,275,226,2.2)
  views=[v[0] for v in render_prop(model(w),ppm=260)]
  center(out,views[1],628,y+20,371,222,2.3)
  for d,v in enumerate(views):
   center(out,v,1012+d*215,y+12,210,237,min(1.45,206/views[1].width))
 out.convert('RGB').save(F/'weapons.jpg',quality=97)
def diagnostics(name):
 q=Rig(name);b=Baker(q);b.ppm=183
 views=A([[1,0,.02],[-1,0,.02],[0,1,.04],[0,-1,.04],[0,.02,1],[1,-1,.61]],'f')
 old=cams.copy();cams[:]=views
 keys=[('huntingRifle','Raise',3),('huntingRifle','Idle',4),('smg10','Fire',5),('smg10','Walk',2),('spear','Thrust',4),('spear','Equip',5),('spear','Ready',0),('spear','Throw',4),('Climb',1),('Climb',2),('Climb',7),('Back',4),('RiseBack',3),('RiseBack',6),('RiseBack',10),('RiseChest',6),('RiseChest',7),('Forward',3),('laserRifle','Idle',3),('combatShotgun','Walk',3)]
 for part in [0,1]:
  sheet=Image.new('RGBA',(6*485,10*446+75),'#25221e');draw=ImageDraw.Draw(sheet)
  text(draw,(10,7),name+'     /     cyan palm normals     ·     red thumb     ·     gold knuckles 1 to 4     ·     green elbow and knee poles     ·     white toe',22)
  for d,t in enumerate(['R','L','Front','Back','Overhead','Oblique']):text(draw,(d*485+7,40),t,18)
  for row,take in enumerate(keys[part*10:(part+1)*10]):
   if len(take)==3:weapon(q,*take)
   else:play(q,*take)
   plates,_,floor=b.render()
   for d,(im,x,y,_) in enumerate(plates):
    a=Image.new('RGBA',(483,444),'#514d46');g=ImageDraw.Draw(a)
    factor=min(1,469/im.width,407/im.height)
    x0=(a.width-im.width*factor)*.5;y0=(a.height-im.height*factor)*.5+8
    place(a,x0,y0,im,factor)
    z=unit(views[d]);u=unit(A([-z[1],z[0],0.]));v=np.cross(u,z)
    def screen(p):return tuple((A([x0,y0])+factor*(A([x,y])+b.ppm*(A([u,v])@(p-[0,0,floor])))).tolist())
    def dot(p,r,c):
     a,b=screen(p);g.ellipse([a-r,b-r,a+r,b+r],fill=c)
    for j,side in [(5,1),(9,-1)]:
     h,_,_,groups=hands.posed(q,j)
     start=h[groups==0].mean(0)
     end=start-side*.113*q.frames[j][:,0]
     g.line([screen(start),screen(end)],fill='#48fbff',width=3)
     dot(end,3,'#48fbff')
     thumb=h[groups==5][-10:].mean(0);dot(thumb,4,'#ff6347')
     for digit in range(1,5):dot(h[groups==digit][:9].mean(0),4.2-.49*digit,'#ffdd58')
     text(g,screen(start+[0,0,.076]),'R' if j==5 else 'L',12)
    for j in [5,9,12,16]:
     x1,p,x2=q.p[j:j+3];dir=hands.plane(p-x1,unit(x2-x1))
     g.line((screen(p),screen(p+dir*.12)),fill='#9af293',width=2);dot(p,2,'#9af293')
    for j in [14,18]:g.line((screen(q.p[j]),screen(q.p[j]+q.d[j][:,1]*.138)),fill='#fff6e4',width=2)
    text(g,(5,3),'  '.join(map(str,take)),15)
    sheet.paste(a,(d*485,75+row*446))
  sheet.convert('RGB').save(F/('axes-'+name+str(part)+'.jpg'),quality=95)
 cams[:]=old
def close():
 q=Rig('Vault');b=Baker(q);b.ppm=247
 keys=[('pistol','High',3),('pistol223','Low',2),('plasmaPistol','High',3),('huntingRifle','Raise',3),('huntingRifle','Idle',4),('laserRifle','FireHigh',2),('combatShotgun','Fire',0),('smg10','Fire',5),('spear','Thrust',4),('spear','Throw',4),('Climb',1),('RiseBack',3)]
 board=Image.new('RGBA',(6*354,len(keys)*241),'#5b544c')
 for row,take in enumerate(keys):
  if len(take)==3:weapon(q,*take)
  else:play(q,*take)
  for d,(im,x,y,p) in enumerate(b.render()[0]):
   a=Image.new('RGBA',(352,239),'#574e44');pt=p.get('grip',p['handA'])
   place(a,176-2*(x+pt[0]),119-2*(y+pt[1]),im,2)
   text(ImageDraw.Draw(a),(4,5),'  '.join(map(str,take)),14)
   board.paste(a,(d*354,row*241))
 board.convert('RGB').save(F/'close.jpg',quality=97)
if __name__=='__main__':
 board();close()
 for k in ('Vault','T51b'):diagnostics(k)
