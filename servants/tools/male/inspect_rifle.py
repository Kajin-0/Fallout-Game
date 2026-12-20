"""Inspection between the two registered carry keys. Coordinates in metres."""
from arms import *
# Yaw, tip elevation, pivot forward, height, head dip, shoulder yaw,
# palm centre on the stock in the gun's local frame and hand articulation.
samples=[
 (60,14,.315,.994,7,-28,(.145,-.147,.116),'rest'),
 (49,29,.321,1.03,17,-29,(.095,-.191,.148),'rest'),
 (44,17,.343,.952,26,-28,(.114,-.197,.17),'rest'),
 (48,16,.353,.957,29,-29,(.118,-.152,.188),'rest'),
 (49,17,.348,.977,32,-30,(.070,-.045,.18),'rest'),
 (49,17,.352,.98,33,-30,(.028,.101,.181),'rest'),
 (49,17,.351,.98,32,-30,(.032,-.069,.183),'rest'),
 (49,17,.351,.98,32,-30,(.032,-.069,.183),'rest'),
 (49,17,.352,.98,32,-30,(.028,.115,.185),'rest'),
 (48,17,.35,.97,28,-30,(.116,-.096,.137),'rest'),
 (47,18,.317,.954,23,-30,(.124,-.297,.07),'rest'),
 (52,17,.307,.964,18,-29,(.116,-.243,.108),'open'),
 (62,9,.304,.995,9,-28,(.145,-.153,.119),'rest')]
def idle(q,w,i):
 yaw,pitch,y,z,nod,twist,palm,kind=samples[i-1]
 s=q.scale
 q.body(0,0,.031,4+nod*.116,twist+2,-1,-nod,-9)
 q.foot(12,.257,-.098);q.foot(16,-.247,.095)
 heavy=q.power
 F=axis(pitch,yaw)
 x=.229 if i not in (1,13) else .212
 if i in (1,13):y+=.031
 if 3<=i<=11:y-=.032
 if heavy:x+=.065;y+=.066;z+=.024
 pivot=A([x,y,z])*s
 # Cup an invariant grip just forward of the receiver. Bind the barrel
 # to the actual support socket, independently of the working hand.
 mount=F@A([0,.408,.104 if not heavy else .114])
 fore=F@A([[0,1,0],[0,0,1],[1,0,0]])
 q.d[4]=rot(z=-7 if not heavy else 0)@q.d[4];q.chain(4,5)
 q.d[8]=rot(z=-8 if heavy else 6)@q.d[8];q.chain(8,9)
 left=hold(q,9,pivot+mount,fore,'under',q.p[9]+([-.18,.17,-.43] if i not in [2,3] else [-.19,.38,-.41]))
 pivot=left-mount
 q.notes.update(support=left,mount=pivot+mount)
 # The right glove comes clear of the grip, crosses the receiver,
 # works the action, drops clear of the stock and returns.
 target=pivot+F@A(palm)
 if heavy:target+=F@A([.012,0,.009] if 5<=i<=9 else [.055,0,.035])
 effort=[.25,.44,.52,.67,.82,1,.88,.88,1,.72,.41,.38,.23][i-1]
 normal=F@unit(A([1-effort*.86,0.,effort]))
 pole=q.p[5]+[.58 if heavy else -.035,-.79,-1.06]
 ray=unit(target-q.p[5]+[0,.24,.245])
 for _ in range(4):
  f=hands.frame(ray,normal)
  q.limb(5,target-f[:,1]*.072*hands.size(q.name),pole,np.eye(3))
  ray=unit(q.p[7]-q.p[6]+F@A([-.044,.032,.018]))
 q.mount(5,f,kind)
 q.prop=(w,pivot,F)
 q.notes.update(grip=target,butt=pivot+F@A([0,-back[w],bore[w]]),muzzle=pivot+F@A([0,length[w],bore[w]]))
