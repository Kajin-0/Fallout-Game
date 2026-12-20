"""Pre-bake light and movement checks on supplied frames."""
from fit8 import *
from io import BytesIO
def webp(im,quality):
 dst=BytesIO()
 im.save(dst,format='WEBP',quality=quality,method=4)
 return Image.open(dst).convert('RGBA'),dst.tell()
q=Rig('Vault');b=Baker(q)
for k in ['Walk','Shot1','Shot2','Equip','Idle']:
 cols=shots[k]
 out=Image.new('RGBA',(cols*215,880),'#645d55')
 for i in range(cols):
  clip,index=lookup(k,i);weapon(q,'pistol',clip.split('/')[1],index)
  ims,_,_=b.render()
  for j,d in enumerate([1,2]):
   im,l,t,_=ims[d]
   if not i and k=='Idle':
    for quality in [87,93,96,100]:
     a,n=webp(im,quality)
     delta=abs(A(a,float)-A(im,float))[A(im)[:,:,3]>210,:3]
     print(d,quality,n,round(delta.mean(),2),np.percentile(delta,95))
   for r,frame in enumerate([source(k,i,d),(webp(im,94)[0],l,t,b.ppm)]):
    im=frame[0];x,y,u,v=im.getchannel('A').getbbox()
    bg=Image.new('RGBA',(213,219),'#645d55')
    ppm=107.
    place(bg,106-(x+u)/2*ppm/frame[3],211-v*ppm/frame[3],im,ppm/frame[3])
    text(ImageDraw.Draw(bg),(3,4),names[d]+' '+str(index),13)
    out.alpha_composite(bg,(i*215,j*440+r*220))
 out.convert('RGB').save(F/('check-'+k+'.jpg'),quality=95)
