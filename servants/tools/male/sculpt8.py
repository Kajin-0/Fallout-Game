"""One reversible displacement in Meshy bind coordinates. Units below are mm."""
import numpy as np

def bump(a):return np.exp(-np.square(a))
def ease(a):
 u=np.clip(a,0,1)
 return u*u*(3-2*u)

def shape(v,faces,bind):
 x,y,z=v.T*1000
 a=abs(x);s=np.sign(x)
 def field(X,Y,Z,w,d,h):return bump((a-X)/w)*bump((y-Y)/d)*bump((z-Z)/h)

 # Leaner mandible, cheek plane and socket shelf below brow.
 dx=-1*field(65,73,1590,41,54,27)+3*field(59,82,1649,32,52,24)
 dy=4*field(42,94,1647,24,30,17)-4*field(35,105,1668,24,30,8)
 dy+=5*field(37,103,1683,28,26,10)+4*field(3,126,1638,12,27,17)
 dy+=3*field(10,105,1580,40,30,15)-3*field(30,112,1605,25,27,9)
 dz=3*field(42,87,1580,41,57,20)-3*field(20,100,1563,33,41,13)
 # Comb the front ridge across the crown. Flatter at the part, full at
 # the opposite temple. Draw out the lock over the right eyebrow.
 crown=ease((z-1700)/45)
 lock=bump((x-36)/12)*field(36,100,1731,22,25,19)
 dx+=crown*(2.5+3*bump((y-58)/48))
 dy+=11*field(22,96,1756,51,32,29)-5*field(27,-88,1724,61,54,47)+5*lock
 dz+=10*field(22,80,1764,56,39,30)-12*lock-2*crown
 dx-=5*field(46,94,1580,43,69,29)
 dx-=2.6*field(72,32,1613,27,43,35)
 dy-=3.5*field(24,116,1590,46,20,34)
 dy-=3.6*field(38,109,1681,33,20,8)
 dz+=4.5*field(26,117,1605,12,13,10)
 dz-=5.7*field(64,41,1754,38,77,27)
 dx-=5*field(73,-5,1552,41,69,42)
 # Deltoid caps, triceps and neck-to-shoulder slope.
 dz-=14*field(226,-13,1520,68,121,64)
 dz+=3*field(109,-29,1543,55,67,34)
 dx+=2*field(289,-61,1425,42,111,118)
 dx-=9*field(261,-63,1270,34,94,84)
 dy+=np.tanh((y+77)/41)*6*field(285,-67,1310,57,138,147)
 dx-=8*field(361,-80,970,28,75,115)
 # Pectorals, rib cage, and abdominal tension carried down to belt.
 dy+=11*field(93,143,1356,68,37,65)-7*field(98,142,1291,88,39,20)
 dy-=6*field(83,132,1183,110,59,81)
 dy-=4*field(0,159,1340,15,44,87)
 dx-=8*field(160,7,1142,54,195,82)
 dx-=6*field(178,9,987,44,177,141)
 # Lower the belt on the abdomen, push the back panel into the spine.
 dz-=22*bump((z-1100)/144)*ease((258-a)/73)
 dy+=7*field(0,-156,1289,37,37,154)
 dy-=6*field(98,-158,1325,67,42,81)
 dx-=5*field(185,20,1390,66,164,88)
 # Taper the forearms below the elbow.
 dx-=.055*(a-322)*field(323,-96,1074,75,121,102)
 dy-=.073*(y+103)*field(323,-96,1074,75,121,102)
 # More clearance at inner thighs, less cylindrical calf and ankle.
 centre=np.interp(z,[0,150,500,810,1010],[302,286,210,125,94])
 leg=ease((1000-z)/160)*ease((z-135)/88)
 dx-=leg*((a-centre)*(.031+.019*bump((z-421)/147))-5*bump((z-720)/121))
 dx+=leg*4*bump((z-395)/220)
 dy-=leg*(y-15)*(.031+.039*bump((z-390)/178))
 # Build up the leather toe box, keep tread and contact patch.
 toe=field(341,149,51,75,62,32)*ease((z-18)/23)
 dz+=10*toe
 dx-=.075*(a-300-.215*y)*ease((170-z)/54)*ease((z-18)/36)
 # Further define the boot heel and pressed folds above the waistband.
 dy+=(3*bump((z-1180+.16*a)/10)-4*bump((z-1164+.16*a)/9))*ease(y/82)*ease((180-a)/71)
 dx+=3*bump((z-527+.23*y)/12)*ease((a-201)/42)
 u=np.ascontiguousarray(v+.001*np.stack([s*dx,dy,dz],1),'f')
 # Soften ridges of the Meshy comb. Even the cuffs against a plane
 # normal to the forearm and bring them just over the wrist.
 i,j=faces.ravel(),np.roll(faces,1,1).ravel()
 m=ease((z-1710)/45)*.48
 for k in range(3):
  mid=np.stack([np.bincount(i,weights=q[j])/np.maximum(1,np.bincount(i)) for q in u.T],1)
  u+=(mid-u)*m[:,None]
 for k in [7,11]:
  wrist=bind[k,:3,3];axis=wrist-bind[k-1,:3,3];axis/=np.linalg.norm(axis)
  d=u-wrist;h=d@axis;radial=d-h[:,None]*axis
  norm=np.linalg.norm(radial,axis=1)
  ring=(h>-.059)&(h<.03)&(norm<.092)
  mix=ease((h+.054)/.044)
  end=wrist-.004*axis+radial*(.040/np.maximum(.002,norm))[:,None]
  u[ring]+=(end-u)[ring]*mix[ring,None]
 return u
