"""Compare six camera headings at fixed world scale and foot origin."""
from sources4 import *
from bake import Baker
import sys
reference=180.
order=[2,3,1,0,4,5]
root=Path(os.environ['W7'])/'art/human'
anchors=json.load(open(F/'anchors.json'))
old=json.load(open(O/'prev/Vault-table.json'))
@lru_cache(2)
def prior(name):return Image.open(root/name).convert('RGBA')
def frame(row,previous=False):
 n,x,y,w,h,u,v=row[:7]
 return (prior(n) if previous else page(n)).crop((x,y,x+w,y+h)),u,v,127.5 if previous else 191.25
def neutral(d):return cell('Idle',0,d),*anchors[str(d)],reference
def source(k,i,d):
 im=cell(k,i,d);x,y,a,b=im.getchannel('A').getbbox()
 return im,(x+a)/2,b,reference if k=="Idle" else pistolPPM[k]
def stages(d,current=None):
 return [neutral(d),frame(old['pistol/Idle'][0][d],True),current[d] if current else frame(table['pistol/Idle'][0][d])]
def paint(canvas,x,y,data,ppm):
 im,l,t,size=data
 place(canvas,x-l*ppm/size,y-t*ppm/size,im,ppm/size)
def plate(file,current=None,heading='R8'):
 samples=3 if heading else 2
 w=182;h=592
 im=Image.new('RGBA',(samples*w*3,2*h),'#232423')
 for j,d in enumerate(order):
  for c,entry in enumerate(stages(d,current)[:samples]):
   b=Image.new('RGBA',(w-2,h-2),'#655f59')
   paint(b,w/2,340,entry,reference)
   paint(b,w/2,554,entry,110.3)
   text(ImageDraw.Draw(b),(8,5),names[d]+'   '+['Supplied','R7',heading][c],15)
   im.alpha_composite(b,((j%3*samples+c)*w,(j//3)*h))
 im.convert('RGB').save(F/(file+'.png'))
def details(file,current=None,heading='R8'):
 for tag,regions in [('head',[(d,0,-1.56,62,70) for d in order]),('detail',[(2,0,-1.16,111,135),(0,0,-1.213,111,135),(2,-.31,-.65,84,135),(1,.02,-.70,84,135),(3,.30,-.76,84,135),(2,-.265,-.037,81,135)])]:
  scale=4 if tag=='head' else 3
  b=Image.new('RGBA',(sum(r[3] for r in regions)*scale,3*(regions[0][-1]*scale+24)),'#302e2a')
  pos=0
  for d,x,y,w,h in regions:
   for j,entry in enumerate(stages(d,current)):
    crop=Image.new('RGBA',(w*scale-2,h*scale),'#706960')
    paint(crop,(w*.5-x*reference)*scale,(h*.5-y*reference)*scale,entry,scale*reference)
    off=j*(scale*h+24)
    b.alpha_composite(crop,(pos,24+off))
    text(ImageDraw.Draw(b),(pos+6,off+2),names[d]+'   '+['Supplied','R7',heading][j],14)
   pos+=w*scale
  b.convert('RGB').save(F/(file+'-'+tag+'.png'))
if __name__=='__main__':
 label=sys.argv[1]
 if label=='final':
  plate('neutral');details('neutral')
 else:
  q=Rig('Vault');b=Baker(q)
  weapon(q,'pistol','Idle',0)
  views,m,g=b.render()
  print('pose',q.p[5:12],q.frames,q.prop,q.shapes,g)
  for j in [5,9]:
   print('wrist flexion',j,np.rad2deg(np.arccos(-q.d[j+2][:,2]@unit(q.p[j+2]-q.p[j+1]))))
  current=[(im,l,t,b.ppm) for im,l,t,_ in views]
  plate(label,current,label);details(label,current,label)
