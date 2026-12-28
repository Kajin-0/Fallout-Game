"""Register the right-arm shield and the gloved, long left sleeve."""
from registration22 import *
from landing22 import pitch,floor_arms,flex
from seat22 import rise,splay
from ground22 import clear,Soles

def poses(q,b):
    brush(q,b,[0.,.097,.40,.69,.50,.51,.06,0.,0.,0.,0.],[-11.,32.,53.,0.])
    feet=Soles(q)
    for x in ordered(b):
        i=x.i;k=x.clip
        gait(q,x,.016)
        if k=='Run' and i<20:
            for j in (12,16):flex(q,x,j,110.,.365,.69,.54)
        if k=='Chest' and i<3:
            # Start with the sleeve just outside the left side seam.
            # Rotate the limb together, preserving its elbow and wrist.
            a=rot(0,(7.5,2.7,.5)[i])
            x.d[9:12]=a@x.d[9:12]
            x.p[10:12]=x.p[9]+(x.p[10:12]-x.p[9])@a.T
        if k=='Chest' and 10<=i<=12:
            w=[.36,1.,.43][i-10]
            rise(q,x,0,0,10*w)
            widen(q,x,.014*w,.032*w,x.d[0,:,0])
        if k=='Back' and 2<=i<=4:
            pitch(x,[2.2,4.6,5.1][i-2],[1.7,4.,5.][i-2])
        if (k=='Back' and i>=5) or k=='Supine' or (k=='RiseBack' and i==0):
            pitch(x,5.05,19.)
            floor_arms(q,x,[([0,0,-6],[0,0,-4],0),([0,0,3],[0,0,-1],0)])
        if k=='Chest' and i>=11:
            pitch(x,[2.,7.55,5.35,6.2,6.35,6.3,6.3,6.3][i-11],[2.,9.,12.,15.,16.,16.,16.,16.][i-11])
            if i==13:
                p=x.p[14]
                update(q,x,12,p+[0.,0.,.005],x.p[13]-x.p[12])
                x.p[15]=x.p[14]+x.d[14]@(q.home[15]-q.home[14])
            if i>=15:offset_arm(q,x,5,[0.,0.,.005],[0.,0.,.007],steer=.52)
        if x.k=='classic/react' and i==4:pitch(x,7.,12.)
        if k=='Forward' and 1<=i<=3:
            # The elbow reinforcement passes the short sleeve seam as
            # the arm uncoils. Rotate around the actual humeral axis.
            from balance22 import axial
            axial(x,9,[-3.,-9.,-4.][i-1])
        if k=='Forward' and i==5 or k in ('Prone','Pool') or k=='RiseChest' and i==0:
            pitch(x,.71)
        if k=='RiseChest':
            if i==1:floor_arms(q,x,[([0,0,1],[0,0,26],0),([0,0,5],[0,0,44],0)])
            if i in (6,7,8):
                a=(.80,1.,.40)[i-6]
                offset_arm(q,x,9,np.array([-.031,.019,.021])*a,np.array([-.074,.006,.046])*a,steer=.5)
        if k=='RiseBack':
            if 5<=i<=10:
                a=[.13,.65,1.,.69,.32,.09][i-5]
                offset_arm(q,x,9,np.array([-.078,.015,.045])*a,np.array([-.091,.016,.045])*a,steer=.59)
            if 8<=i<=11:
                rise(q,x,*[(13,0,0),(16,-3,-6),(19,-8,-3),(8,-4,-1)][i-8])
                splay(q,x,*[(8,-5),(11,-11),(6,-12),(0,-4)][i-8])
        if k=='Chunk' and 15<=i<=18:
            a=[.14,.56,1.,.44][i-15]
            widen(q,x,.018*a,.042*a,x.d[0,:,0])
            offset_arm(q,x,9,np.array([-.063,.051,.027])*a,np.array([-.072,.03,.031])*a,steer=.64)
        if k=='Chunk' and i>=18:
            a=.41 if i==18 else 1.
            offset_arm(q,x,9,np.array([-.066,.032,.014])*a,np.array([-.028,.022,.054])*a,steer=.7)
        if x.k=='classic/interact' and i in [1,2,3,4,5,6]:
            from landing22 import close
            close(q,x,feet,*[(2,1,-1,0,0,0,1),(18,8,-6,-2,2,-1,7),
                  (44,23,-16,-6,7,-4,14),(58,33,-18,-7,6,-5,20),
                  (31,14,-9,-4,3,-2,11),(6,2,-1,-1,1,-1,3)][i-1])
            w=[.66,.82,1.,.8,.45,.24][i-1]
            offset_arm(q,x,9,np.array([-.026,.009,.003])*w,np.array([-.043,.018,.009])*w,steer=.5)
    return b
