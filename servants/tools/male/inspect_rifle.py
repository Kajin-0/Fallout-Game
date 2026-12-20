"""Inspection between the two registered carry keys. Coordinates in metres."""
from arms import *
# Yaw, tip elevation, pivot forward, height, head dip, shoulder yaw.
samples=[
 (60,14,.315,.994,7,-28),
 (49,29,.321,1.03,17,-29),
 (44,17,.343,.952,26,-28),
 (48,16,.353,.957,29,-29),
 (49,17,.348,.977,32,-30),
 (49,17,.352,.98,33,-30),
 (49,17,.351,.98,32,-30),
 (49,17,.351,.98,32,-30),
 (49,17,.352,.98,32,-30),
 (48,17,.35,.97,28,-30),
 (47,18,.317,.954,23,-30),
 (52,17,.307,.964,18,-29),
 (62,9,.304,.995,9,-28)]
# Wrist pad path in the rigid weapon basis. XYZ millimetres and roll
# in degrees, retargeted for bare hand, glove and shell finger thickness.
cycle='part comb comb lifted slide action action slide action lifted returning returning part'.split()
travel={
 1.0:[[85.2, -87.8, 134.5, 63.1],
       [5.0, -114.3, 163.8, 88.5],
       [4.3, -115.2, 157.0, 86.3],
       [6.2, -88.0, 178.7, 92.1],
       [0.5, -3.8, 191.9, 88.9],
       [9.1, 54.2, 184.9, 89.5],
       [7.2, -54.3, 180.2, 90.7],
       [4.2, -6.0, 183.9, 87.6],
       [10.3, 116.2, 186.5, 96.6],
       [0.5, -83.7, 174.4, 83.1],
       [85.6, -295.9, 76.4, 42.8],
       [81.4, -237.0, 90.7, 57.7],
       [79.4, -83.0, 138.7, 53.1]],
 1.05:[[70.6, -99.9, 141.4, 62.5],
       [3.8, -123.8, 159.1, 85.5],
       [2.9, -119.7, 161.8, 84.9],
       [2.8, -83.9, 179.4, 89.6],
       [2.2, -4.9, 184.7, 89.1],
       [9.2, 97.1, 186.1, 85.7],
       [8.0, -36.1, 184.9, 90.3],
       [3.8, -11.2, 182.9, 85.5],
       [9.2, 111.1, 186.2, 91.9],
       [0.0, -81.6, 175.5, 80.7],
       [85.4, -292.4, 72.6, 49.7],
       [81.6, -237.6, 90.7, 61.3],
       [91.6, -75.3, 130.6, 52.3]],
 1.28:[[76.6, -112.0, 158.9, 63.7],
       [13.0, -143.1, 150.3, 94.1],
       [1.7, -119.7, 167.0, 87.6],
       [0.1, -81.2, 171.1, 88.7],
       [14.5, -2.6, 180.4, 87.4],
       [13.9, 83.3, 183.5, 95.3],
       [7.6, -9.0, 193.8, 95.8],
       [12.4, -16.4, 179.6, 87.2],
       [14.5, 102.6, 182.9, 87.5],
       [14.6, -94.5, 172.4, 89.0],
       [102.8, -309.9, 80.3, 39.8],
       [109.6, -266.2, 97.0, 48.2],
       [92.8, -58.4, 159.5, 53.8]]}

def idle(q,w,i):
 yaw,pitch,y,z,nod,twist=samples[i-1]
 s=q.scale;heavy=q.power
 q.body(0,0,.031,4+nod*.116,twist+(23 if heavy else 2),-1,-nod,-9)
 q.foot(12,.257,-.098);q.foot(16,-.247,.095)
 F=axis(pitch,yaw)
 x=.139 if i not in (1,13) else .186
 z-=[.016,.054,.036,.045,.06,.065,.076,.076,.065,.059,.045,.046,.034][i-1]
 y+=.044
 if i in (1,13):y-=.012
 if 3<=i<=11:y-=.032
 if heavy:
  x+=.073;y+=.046 if i in (1,13) else -.028;z+=.059
 pivot=A([x,y,z])*s
 # Cup an invariant grip just forward of the receiver. Bind the barrel
 # to the actual support socket, independently of the working hand.
 mount=F@A([0,.408,.095 if q.name=='Vault' else .104 if not heavy else .114])
 fore=F@A([[0,1,0],[0,0,1],[1,0,0]])
 q.d[4]=rot(z=-7 if not heavy else 0)@q.d[4];q.chain(4,5)
 q.d[8]=rot(z=-8 if heavy else 6)@q.d[8];q.chain(8,9)
 left=hold(q,9,pivot+mount,fore,'under',q.p[9]+([-.18,.17,-.43] if i not in [2,3] else [-.19,.38,-.41]))
 pivot=left-mount
 q.notes.update(support=left,mount=pivot+mount)
 # Lateral offset, distance along the stock, height and forearm roll.
 sf=hands.size(q.name)
 dx,along,up,roll=travel[sf][i-1]
 dx,along,up=A([dx,along,up])*.001
 kind=cycle[i-1]
 normal=rot(y=-roll)[:,0]
 if 2<=i<=10:dx-=.008;up-=.005
 # Follow the chamfered comb and the bolt with the pads. Release
 # intervals on either side of each sweep remain clear of the stock.
 if q.name=='Vault':
  travel_mm={2:(-8,-9),3:(-4,-5),5:(-6,-7),7:(-6,-7),8:(4,-4)}
  dx0,dz0=travel_mm.get(i,(0,0))
  dx+=.001*dx0;up+=.001*dz0
 target=pivot+F@A([dx,along,up+.026*(sf-1)])
 pole=q.p[5]+[.41 if heavy else -.02,-.83,-1.06]
 if i in (1,13) and sf>1:pole[0]+=1.8
 ray=unit(target-q.p[5]+[0,.32,.22])
 for _ in range(5):
  a=.773 if heavy else .84
  aim=unit(a*F[:,0]+(1-a)*ray) if roll>=80 else ray
  f=hands.frame(aim,F@normal)
  q.limb(5,target-f[:,1]*.073*sf,pole,np.eye(3))
  ray=unit(q.p[7]-q.p[6]+F@A([-.058,.03,.028]))
 # Let the elbow trail the working wrist. Rotate its pole around the
 # shoulder-wrist axis without moving the solved contact or its fingers.
 if not heavy:
  swivel=[-11,-28,-22,-22,-23,-21,-22,-22,-16,-22,-3,-2,-8][i-1]
  spin=Rot.from_rotvec(radians(swivel)*unit(q.p[7]-q.p[5]))
  q.limb(5,q.p[7],q.p[5]+spin.apply(q.p[6]-q.p[5]),np.eye(3))
 q.mount(5,f,kind)
 q.prop=(w,pivot,F)
 q.notes.update(grip=q.p[7]+f[:,1]*.073*sf,butt=pivot+F@A([0,-back[w],bore[w]]),muzzle=pivot+F@A([0,length[w],bore[w]]))
