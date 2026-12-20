"""Single world-space carry track. Swing is phased to the loaded foot."""
from rig import A,rot


balance=.052
def carry(q,i):
 from arms import axis,hold,bore,length,back
 w='huntingRifle'
 pitch=[-14.5,-34,-52,-45,-38,-29,-17,-20][i]
 yaw=[0,-6,-14,-9,0,16,32,18][i]
 hand=A([[.295,.062,.875],[.286,-.125,.810],[.270,-.315,.801],
         [.277,-.212,.846],[.294,-.117,.846],[.279,.05,.833],
         [.266,.194,.828],[.281,.113,.858]][i])
 # Allow the shoulder to trail the hip and swing into protraction.
 q.d[4]=q.d[4]@rot(z=[1,-4,-8,-6,-3,3,8,5][i])
 q.chain(4,5)
 F=axis(pitch,yaw)
 grip=hold(q,5,hand,F@rot(-90),'over',q.p[5]+[.30,-.50,-.78])
 pivot=grip-F@A([0,balance,.105])
 q.prop=(w,pivot,F)
 q.notes.update(grip=grip,muzzle=pivot+F@A([0,length[w],bore[w]]),butt=pivot+F@A([0,-back[w],bore[w]]))
