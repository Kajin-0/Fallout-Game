import sys
from arms import *
from bake import Baker,Image
def study(q,takes,f):
 b=Baker(q)
 canvas=Image.new('RGBA',(6*276,len(takes)*260),(83,75,68,255))
 for j,t in enumerate(takes):
  if len(t)==3:weapon(q,*t)
  else:
   from body import play
   play(q,*t)
  views,marks,ground=b.render()
  print(t,round(ground,3),round(np.linalg.norm(marks.get('mount',0)-marks.get('support',0)),3))
  for d,(im,x,y,p) in enumerate(views):
   im.thumbnail((600,600))
   dx=138+(60 if t[1]=='Thrust' and d==4 else -60 if t[1]=='Thrust' and d==1 else 0)
   canvas.alpha_composite(im,(d*276+dx-x,j*260+221-y))
 canvas.convert('RGB').save(O/(f+q.name+'.jpg'),quality=94)
if __name__=='__main__':
 for skin in sys.argv[1:]:
  study(Rig(skin),[('huntingRifle','Idle',0),('huntingRifle','Fire',0),('huntingRifle','FireHigh',1),('smg10','Fire',1),('spear','Thrust',3),('spear','Ready',0)],'arms')
