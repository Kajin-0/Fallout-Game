from study5 import *
from body import play,clips
from anatomy import dif,parent,angle,skins
from camera5 import flight,elevation
import sys
def posecheck(name):
 q=Rig(name)
 for k in ['Back','Forward','Chest','Chunk','RiseBack','RiseChest']:
  prev=None
  for i in range(clips[k]):
   play(q,k,i);q.settle();loc=q.d[parent].transpose(0,2,1)@q.d
   if prev is not None:
    u=dif(loc,prev)
    if u.max()>109:print(name,k,i,'local',[(int(j),round(u[j])) for j in np.where(u>109)[0]])
   prev=loc.copy()
   for j in (5,9,12,16):
    u,v=np.diff(q.p[j:j+3],axis=0)
    if j<12:
     a=angle(v,-q.d[j+2,:,2])
     if a>(85 if q.shapes[j]=='brace' else 55):print(name,k,i,'wrist',j,round(a))
    else:
     a=angle(-np.cross(np.cross(u,v),u),q.d[j,:,1])
     if a>=90:print(name,k,i,'knee',j,round(a))
def preview(name,k):
 q=Rig(name);b=Baker(q)
 if k=='floor':
  out=Image.new('RGBA',(3*356,4*256),'#696463')
  for j,key in enumerate(obs):
   play(q,mapping[key][5:],0)
   views,p,f=b.render()
   m=joints(q,p)
   print(key,'floor',round(f,4),'hands',*[round(hands.posed(q,arm)[0][:,2].min()-f,3) for arm in [5,9]])
   data=[]
   for d,(im,x,y,_) in enumerate(views):
    src,cur=masks(key,d,im,x,y)
    data.append(errors(src,cur))
    xx=d%3*356;yy=(j*2+d//3)*256
    place(out,*(A([xx,yy])+fixed(key,d)*1.75-A([x,y])*175/127.5),im,175/127.5)
    a=np.array(out.crop((xx,yy,xx+src.shape[1],yy+256)));a[src^nd.binary_erosion(src)]=[255,173,59,255]
    out.paste(Image.fromarray(a),(xx,yy))
   print(A(data).round(2),A(data).mean(0))
 else:
  n=clips[k];w,h=355,295
  out=Image.new('RGBA',(w*4,h*((n+3)//4)),'#6c6764')
  for i in range(n):
   play(q,k,i);views,p,f=b.render()
   im,x,y,_=views[5]
   xx=i%4*w;yy=i//4*h
   place(out,xx+w*.46-x,yy+235-y,im,1)
   text(ImageDraw.Draw(out),(xx+2,yy+8),str(i)+'  '+str(round(q.p[0,2]-f,2)))
 out.save(O/(name+'-'+k+'.png'))
if __name__=='__main__':
 for arg in sys.argv[1:]:
  if arg=='check':
   for s in skins[:2]+skins[-1:]:posecheck(s)
  else:preview('Vault',arg)
