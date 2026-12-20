"""Single world-space carry track. Swing is phased to the loaded foot."""
from rig import A,rot


balance=.052
def carry(q,i):
 from arms import axis,hold,bore,length,back
 w='huntingRifle'
 pitch=[-14.5,-33.3,-50.8,-44.7,-37.7,-27.7,-19.4,-19.1][i]
 yaw=[0,-6.8,-15.5,-9.4,.2,15.5,34,18.6][i]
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

def handoff(q,i,phase,a,ad,b,bd,pos,F,dst,G):
 """Four 60 ms stops. Catch the fore-end before rolling the right hand."""
 from arms import axis,between,hands,Rot,np,unit,length,bore,back
 w='huntingRifle'
 def mix(u,v,t):return u+(v-u)*t
 # Pitch recovers ahead of yaw to put the fore-end within reach.
 pitch,_,yaw=Rot.from_matrix(F).as_euler('xyz',degrees=True)
 lead=min(1.,max(0.,yaw/31))
 T=axis(mix(pitch,-3,[.24,.45,.73,.90][i]),mix(yaw,71,[.23,.412,.642,.838][i])+lead*[1,11,7,3][i])
 p=mix(pos,dst,[.191,.37,.61,.82][i])
 p[0]+=[.009,.005,.022,.016][i]
 p[1]+=[.017,.027,.012,.005][i]
 p[1]-=lead*[.006,.034,.020,0][i]
 p[2]+=[.020,.037,.039,.020][i]
 sweep=max(0.,-pos[1]-.13)
 p[0]+=sweep*[.20,.4,.19,.055][i]
 p[1]+=sweep*[.13,.22,.205,.12][i]
 # Pre-rotate the clavicles before the support palm receives the stock.
 for j in [4,8]:
  q.d[j]=between(ad[j],bd[j],[.20,.51,.72,.88][i])
  q.chain(j,j+1)
 under=T@rot(-90)@rot(z=-[48,52,58,65][i])
 right=T@rot(-90)@rot(z=-9)
 trigger=T@rot(-17)@rot(z=-32)
 mount=A([0,.403,.095])
 balance=A([0,.052,.105])
 def delta(R,k,s):return R@hands.spec('Vault',s,k)[1]
 left=T@mount-delta(under,'under-',-1)
 if i<2:
  kind='catch'
  r=T@balance-delta(right,kind,1)
 elif i==2:
  right=between(right,trigger,.54)
  r=T@A([.136,-.011,.132])
  kind='transfer'
 else:
  right=trigger
  r=-delta(right,'stock',1)
  kind='stock'
 for _ in range(14):
  for j,offset in [(5,r),(9,left)]:
   if j==9 and i==0:continue
   ray=p+offset-q.p[j]
   p-=unit(ray)*max(0,np.linalg.norm(ray)-sum(q.L[j:j+2])+.008)
 for j,offset,hand,k in [(5,r,right,kind),(9,left,under,'under-')]:
  goal=p+offset
  if j==9 and i==0:
   goal=mix(a[11],goal,.50)+[-.02,-.016,.023]
   goal[1]+=.080*max(0,min(1.,(a[11,1]+.26)/.30))
   goal[0]=min(goal[0],-.317+.038*lead**3+.043*max(0,min(1.,(goal[1]-.13)/.085)))
   free=ad[11]@rot(-90)
   hand=between(free,under,.40);k='open'
  pole=mix(a[j+1],b[j+1],[.19,.40,.66,.87][i])
  if j==5:pole+=A([.13,.014,.064])*[.17,.62,.69,-.18][i]
  if j==9:
   pole[0]-=[.098,.13,.044,0][i]
   pole[1]+=[.016,-.095,-.028,0][i]
  q.limb(j,goal,pole,np.eye(3))
  q.mount(j,hand,k)
  q.sockets[j]=q.p[j+2]+delta(hand,k,1 if j==5 else -1)
 q.prop=(w,p,T)
 q.notes.update(grip=q.sockets[5],muzzle=p+T@A([0,length[w],bore[w]]),butt=p+T@A([0,-back[w],bore[w]]))
 if i>0:q.notes.update(support=q.sockets[9],mount=p+T@mount)
