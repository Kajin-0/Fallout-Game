"""Fixed-scale plates of the released and developed poses."""
from fit9 import *
from functools import lru_cache
@lru_cache(None)
def supplied(d,i):
 def foot(im):
  y,x=np.where(A(im)[:,:,3]>140);edge=x[y>y.max()-35]
  return A([(edge.min()+edge.max())/2,y.max()])
 im=cell('Idle',i,d)
 return im,*(A(anchors[str(d)])+foot(im)-foot(cell('Idle',0,d))),180
@lru_cache(2)
def saved(n):return Image.open(Path(os.environ['W8'])/'art/human'/n).convert('RGBA')
def r8(d,i):
 n,x,y,w,h,u,v=old['pistol/Idle'][i][d][:7]
 return saved(n).crop((x,y,x+w,y+h)),u,v,191.25
def draw(data,ppm=180,w=204,h=199):
 b=Image.new('RGBA',(w,h),'#655f59')
 paint(b,w*.5,322*ppm/180,data,ppm)
 return b
def grid(label,method,keys=range(9),tick=False):
 w=204;h=199;out=Image.new('RGB',(w*len(keys),h*6))
 for d in range(6):
  for j,i in enumerate(keys):
   im=draw(method(d,i));dr=ImageDraw.Draw(im)
   text(dr,(3,1),names[d]+' '+str(i),13)
   if tick:
    for x in range(2,w,20):
     for y in range(2,h,20):
      dr.point((x,y),'yellow')
   dr.line((0,0,0,h),'#222324');dr.line((0,0,w,0),'#222324')
   out.paste(im,(w*j,h*d))
 out.save(F/(label+'.png'))
def trial(kind):
 q=Rig('Vault');b=Baker(q);vs={}
 for i in range(11):
  weapon(q,'pistol','Idle',i)
  for d,(im,l,t,_) in enumerate(b.render()[0]):vs[d,i]=im,l,t,b.ppm
 grid(kind,lambda d,i:vs[d,i],range(11))
if __name__=='__main__':
 if len(sys.argv)==1:
  grid('master',supplied);grid('before',r8,range(11))
 else:trial(sys.argv[1])


def full_iou(data,truth):
 def mask(data):
  im,u,v,r=data
  b=Image.new('RGBA',(330,380))
  y,x=np.where(A(im)[:,:,3]>140)
  edge=x[y>y.max()-.197*r]
  paint(b,165,356,(im,(edge.min()+edge.max())*.5,y.max(),r),180)
  return A(b)[:,:,3]>140
 a=mask(data);b=mask(truth)
 return (a&b).sum()/(a|b).sum()
def scores():
 q=Rig('Vault');b=Baker(q)
 x=[]
 for i in range(9):
  weapon(q,'pistol','Idle',i)
  x.append([[full_iou(k,supplied(d,i)) for k in [r8(d,i),(im,l,t,b.ppm)]] for d,(im,l,t,_) in enumerate(b.render()[0])])
 x=A(x)
 print('prev',x[3:7].mean(axis=(0,1)),x.mean(axis=(0,1)))
 print(np.round(x[:,:,1],3))
 print('diff',np.round(x[:,:,1]-x[:,:,0],3))
