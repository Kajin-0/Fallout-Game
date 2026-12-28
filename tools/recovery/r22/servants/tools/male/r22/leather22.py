"""Shoulder caps, breast sections and high belt on the leather cuirass."""
from weave22 import *
from gear22 import flexguard
from scipy.sparse.csgraph import dijkstra

def belt(q,drop=.023):
    # Slide the complete belt, including sewn-on pouches. Distribute the
    # transition into vest fabric and the seat above the leg division.
    q.prebelt=q.v
    v=q.v.astype('d')
    x,y,z=v.T
    region=ramp(abs(x),.249,.207)*ramp(z,.817,1.033)*ramp(z,1.308,1.174)
    v[:,2]-=region*drop
    q.v=v.astype(q.v.dtype)
    q.drop=drop
def weights(q,w,g):
    q.pigment=colour(q)
    w=rails(q,w,g)
    x,y,z=q.prebelt.astype('d').T
    a=abs(x)
    r,t,b=q.pigment
    yoke=(a>.161)&(z>1.339)
    bare=ramp(r-t,12.,29.)*ramp(r-b,25.,54.)
    plate=ramp(z,1.353,1.382)*ramp(a,.148,.189)
    plate*=1.-bare*ramp(z,1.47,1.416)
    rim=smooth_field(g,plate,yoke,25.+176.*plate)
    core=(rim>.885)&(a>.199)
    for j,s in [(5,1),(9,-1)]:
        up=x*s
        assign(w,(up>.115)&(z>1.303),j-1,ramp(rim,.12,.94))
        assign(w,core&(up>0),j-1,1.)
    # Let the straps lift with the arm while the breast rivets
    # remain supported by the chest wall.
    anchor=ramp(y,.081,.142)*ramp(z,1.263,1.349)*ramp(z,1.549,1.469)
    anchor*=ramp(a,.192,.124)
    assign(w,anchor>0,1,anchor*.45)
    lining=ramp(y,-.020,.049)*ramp(z,1.349,1.433)*ramp(z,1.540,1.492)*ramp(a,.172,.095)
    assign(w,lining>0,1,lining*.68)
    chest=(a<.074)&(z>1.351)&(z<1.427)&(y>.085)
    assign(w,chest,1,1.)
    # Rigid double-stitched boot panel over a flexing ankle.
    boot=(z>.227)&(z<.403)
    for j,s in [(13,1),(17,-1)]:
        # Taper the toe lever above the welt, retaining the original sole
        # contacts. Isolated shin influences used to crease the tongue.
        p=np.linalg.inv(q.bind[j+1:j+3])[:,:3,3]
        f=(q.v-p[1])@unit((p[1]-p[0])*[1,1,0])
        toe=ramp(f,-.086,.084)
        shin=ramp(z,.116,.192)
        alpha=ramp(z,.029,.074)*ramp(z,.187,.145)*(s*x>0)
        target=np.column_stack([shin,(1.-shin)*(1.-toe),(1.-shin)*toe])
        w[:,j:j+3]=mix(w[:,j:j+3],target,alpha[:,None])
        force=ramp(z,.506,.400)*ramp(z,.148,.222)
        assign(w,(s*x>0)&(force>0),j,force)
        assign(w,boot&(s*x>0),j,1.)
    yoke=ramp(a,.225,.180)*ramp(z,.868,1.009)*ramp(z,1.301,1.190)
    band=ramp(z,1.005,1.172)
    t=np.zeros_like(w)
    t[:,0]=1.-band;t[:,1]=band
    w=mix(w,t,yoke[:,None])
    pocket=(z>1.108)&(z<1.154)&(a<.127)&(a>.109)&(y>.144)
    q.buckle=((z>1.096)&(z<1.134)&(a<.024)&(y>.132))|pocket
    pressure=np.array([.41,.59]+[0.]*18)
    blend=ramp(a,.222,.179)*ramp(z,1.016,1.082)*ramp(z,1.203,1.147)
    w=mix(w,pressure,blend[:,None])
    q.fixed=boot|core|chest|q.buckle
    q.plate_frames='leather'
    w=finish(q,w,g)
    w[q.buckle]=pressure
    return w
def guard(q,t):
    R=t[1,:3,:3]
    rest=np.linalg.inv(q.bind)[:,:3,3]
    for j,s in [(5,1),(9,-1)]:
        f=R.T@(q.p[j+1]-q.p[j])/q.L[j]
        shift=R.T@(q.p[j]-t[1,:3,3])-rest[j]
        rise=ramp(f[2],-.94,-.10)
        more=ramp(f[2],.036,.78)
        side=ramp(s*f[0],.24,.93)
        front=f[1]+.225
        pitch=front*(.28+.28*rise)
        roll=.21*(s*f[0]-.35)+.22*rise+.34*side
        high=ramp(f[2],-.25,.48)
        roll+=.60*high*ramp(s*f[0],.13,.63)
        pitch+=1.24*more*ramp(f[1],-.28,.24)
        close=ramp(f[2],.24,.53)*ramp(f[1],.35,.66)
        close*=.42*ramp(s*f[0],.115,.595)
        pitch-=close*.82
        roll-=close*.38
        guard=ramp(f[2],-.98,-.79)*ramp(f[2],-.28,-.58)
        pitch+=guard*(.14*ramp(f[1],.25,.52)-.18*ramp(f[1],-.19,-.5))
        across=ramp(f[2],.10,.52)*ramp(f[1],.26,.55)*ramp(s*f[0],.85,.59)
        pitch-=.27*across
        roll+=.135*across
        C=Rot.from_rotvec([pitch,-s*roll,s*.13*front]).as_matrix()
        pivot=np.array([.206*s,-.056,1.455])
        move=np.array([.012*s*rise,.004*front-.022*more,.096*rise+.012*high+.015*more])+.76*shift
        move+=guard*np.array([.005*s,.001,.019])
        move+=across*np.array([-.012*s,-.020,-.019])
        # The rear edge passes outside the triceps when reaching back.
        extended=ramp(-f[1],.45,.71)*ramp(f[2],-.47,-.14)
        move+=extended*np.array([-.005*s,-.005,.009])
        move+=close*np.array([.061*s,-.064,-.026])
        t[j-1,:3,:3]=R@C
        t[j-1,:3,3]=t[1,:3,3]+R@(pivot-C@pivot+move)
        # When the upper arm reaches over the ear the rear strap opens.
        # Rotate the entire guard about the moving shoulder joint.
        over=ramp(f[2],.23,.541)*ramp(f[1],.66,.29)
        if over>0.:
            steep=ramp(f[2],.67,.93)
            tip=-15.*ramp(f[2],.57,.685)*(1.-steep)
            lift=Rot.from_rotvec(np.radians([tip,-s*20*steep,0])*over).as_matrix()
            P=q.p[j]
            L=R@lift@R.T
            t[j-1,:3,3]=P+L@(t[j-1,:3,3]-P)+R@np.array([0.,-.038,.03*steep])*over
            t[j-1,:3,:3]=L@t[j-1,:3,:3]
        # Turn with the reaching humerus. A high lateral reach opens
        # the back of the armhole, a full forward sweep rolls the strap
        # over the acromion. Recover before the arm reaches the floor.
        span=ramp(f[2],.18,.58)*ramp(f[2],.90,.69)*ramp(f[1],-.045,.18)
        span*=ramp(s*f[0],.34,.70)*ramp(f[2],.36,.62)*ramp(f[1],.511,.27)
        reach=ramp(f[1],.81,.981)*ramp(f[2],.05,-.14)*ramp(shift[2],.013,.028)
        rear=extended*ramp(f[2],.27,-.05)
        if span+reach+rear>0.:
            tilt=np.array([-16.,-s*8.,0.])*span+np.array([-13.,-s*6.,0.])*reach+np.array([8.,s*7.,0.])*rear
            slide=np.array([0.,-.012*ramp(s*f[0],.29,.68),0.])*span
            slide+=np.array([-.007*s,.012,0.])*reach-.009*rear*np.array([s,0.,0.])
            P=q.p[j]
            L=R@Rot.from_rotvec(np.radians(tilt)).as_matrix()@R.T
            t[j-1,:3,3]=P+L@(t[j-1,:3,3]-P)+R@slide
            t[j-1,:3,:3]=L@t[j-1,:3,:3]
        # Raise the cap around the acromion with a side reach.
        # The front of the armhole folds when the arm is above the ear.
        catching=ramp(f[2],.58,.758)*ramp(f[2],.966,.805)*ramp(s*f[0],.265,.517)
        catching*=ramp(f[1],.202,.305)*ramp(f[1],.575,.384)
        if catching:
            P=q.p[j]
            L=R@Rot.from_rotvec(np.radians([-19.,0.,0.])*catching).as_matrix()@R.T
            t[j-1,:3,3]=P+L@(t[j-1,:3,3]-P)+R@np.array([-17.*s,-20.,-12.])*(.001*catching)
            t[j-1,:3,:3]=L@t[j-1,:3,:3]
    for j in (12,16):flexguard(q,t,j,.365,.214,70.,141.)
    return t
def poses(q,b):
    from socket22 import seat
    from plant22 import clearance
    from registration22 import gait
    clearance(q,seat(q,b))
    from registration22 import brush
    brush(q,b,[0.,.015,.11,.267,.127,.097,.18,0.,0.,0.,0.],[-11.,32.,53.,0.])
    for x in ordered(b):
        gait(q,x,.019)
        adjust(q,x)
        crouch(q,x)
        gaze(q,x)
        rest(q,x)
    from curves22 import support
    # Refit the held midpoint from the new support path too.
    for i in (5,6):
        a,c=b[f'huntingRifle/Stop{i}'][:2]
        support(q,a,c,b[f'huntingRifle/Catch{i}'][1],.5)
    return b

def relax(q,v):
    import fold22
    if not hasattr(q,'soft'):
        q.soft=[fold22.Pad(q,j)for j in (5,9)]
    for pad in q.soft:pad.apply(q,v,.072,.022,1.18,55,113,.018,.729)
    if not hasattr(q,'flare'):
        from seam22 import Patch
        q.flare=[]
        for s in [1,-1]:
            for c,r in [([.159,.054,1.114],[.095,.135,.145]),([.098,.113,1.093],[.160,.082,.145]),
                        ([.096,-.115,1.109],[.167,.097,.150]),([.219,-.058,1.285],[.084,.141,.119])]:
                q.flare.append(Patch(q,s,c,r,1.09,.49,amount=.68,minimum=.65))
    for p in q.flare:p.apply(v,1.)
    # Let the upper edge of the collar compress against the side of
    # the jaw. Keep the motion local to the flexible throat insert.
    if not hasattr(q,'lining'):
        x,y,z=q.v.T
        soft=ramp(z,1.465,1.527)*ramp(z,1.606,1.565)
        soft*=ramp(abs(x),.042,.081)*ramp(abs(x),.156,.111)*ramp(y,-.142,-.081)
        soft[q.fixed]=0
        ids=np.flatnonzero(soft>0)
        q.lining=ids,soft[ids]
    ids,soft=q.lining
    t=q.matrices()[3]@q.bind[3]
    u=(v[ids]-t[:3,3])@t[:3,:3]
    side=ramp(abs(u[:,0]),.116,.079)*ramp(u[:,1],-.127,-.061)
    crush=ramp(u[:,2],1.509,1.561)*np.clip(u[:,2]-1.536,0.,.040)
    v[ids]-=t[:3,2]*(soft*side*crush*.46)[:,None]

def adjust(q,x):
    from registration22 import offset_arm,remount
    k,i=x.clip,x.i
    if x.weapon=='huntingRifle':
        if k in ('Walk','Stride'):
            from controls22 import frame,update
            p,D=frame(x);old=x.p[7].copy()
            dest=old+D@np.array([.002,0.,-.003])
            error=update(q,x,5,dest,x.p[6]-x.p[5])
            if error>1.e-7:p[:]+=x.p[7]-dest
        if k=='Idle' and 4<=i<=11:
            amt=[.1,.6,1.,.62,.70,1.,.54,.1][i-4]
            remount(q,x,[.076*amt,.073*amt,.003*amt],[13*amt,0])
    if x.weapon=='spear' and x.prop is not None:
        # Guide the shaft around the *outside* of the flared right cap
        # while rolling from carry to the upright guard.
        if k.startswith('Stop'):a=[0.,.19,.61,1.][i]
        elif k=='Equip' and i>=6:a=[.12,.42,.88,1.][i-6]
        elif k=='Ready':a=1.
        elif k in ('Throw','Thrust','Near','Low'):
            a=1. if i==0 or i==8 else .35 if i==1 or i==7 else 0.
        else:a=0.
        if a:remount(q,x,[.027*a,0.,0.],both=False)
    if x.weapon in ('smg10','pistol','spear') and k in ('Stop2','Stop3'):
        amt=[.1,1.,.66,.18][i]*(.68 if k=='Stop3' else 1.)
        offset_arm(q,x,9,amt*np.array([-.049,.005,.0]),steer=.78)
    if k=='RiseBack' and 5<=i<=10:
        a=[.35,1.,.75,.75,.35,.10][i-5]
        offset_arm(q,x,9,a*np.array([-.082,.016,.046]),a*np.array([-.091,.017,.041]),steer=.56)
    if x.k=='classic/react' and i>=5:
        a=[.72,.3,.19,.45,1.,.91,.73,.31][i-5]
        offset_arm(q,x,5,a*np.array([.059,.046,.003]),a*np.array([.109,.077,.032]),steer=.7)
    if x.k=='classic/interact':
        if i in [1,2,3,4,5,6]:
            a=[.72,1.,.87,.62,.40,.19][i-1]
            offset_arm(q,x,9,a*np.array([-.041,.013,.012]),steer=.45)
        if i in (5,6,7):
            a=[.28,1.,.42][i-5]
            offset_arm(q,x,5,a*np.array([.024,.017,.008]),steer=.47)
        if i in (8,9,10):
            a=[.3,1.,.41][i-8]
            offset_arm(q,x,9,a*np.array([-.027,.021,.005]),steer=.45)
        if i>=16:
            a=[.37,.72,1.,.23][i-16]
            offset_arm(q,x,5,a*np.array([.033,.011,0]),steer=.51)

def crouch(q,x):
    from seat22 import rise,splay
    from landing22 import close,flex
    from registration22 import offset_arm,widen
    from ground22 import Soles
    if not hasattr(q,'feet'):q.feet=Soles(q)
    k=x.clip;i=x.i
    if k=='RiseBack' and 7<=i<=11:
        rise(q,x,*[(8,-2,-3),(22,-3,-3),(29,-6,-7),(27,-12,-5),(12,-5,-3)][i-7])
        splay(q,x,*[(3,-3),(9,-8),(13,-13),(9,-16),(2,-4)][i-7])
    if x.k=='classic/interact' and 1<=i<=6:
        close(q,x,q.feet,*[(5,2,-1,0,0,-1,2),(24,10,-9,-2,3,-2,11),
              (71,45,-27,-8,12,-5,33,18),(92,74,-34,-11,8,-7,50,17),
              (43,20,-16,-5,6,-3,16),(12,4,-6,-2,2,-1,6)][i-1])
    if k=='Chunk' and 15<=i<=18:
        a=[.18,.57,1.,.51][i-15]
        widen(q,x,.022*a,.056*a,x.d[0,:,0])
        offset_arm(q,x,9,a*np.array([-.078,.057,.044]),a*np.array([-.094,.027,.081]),steer=.61)
    from controls22 import swivel
    if k=='Climb' and i in (3,4,5):swivel(q,x,12,[-1.,-4.,-1.][i-3])
    if k=='RiseChest' and 6<=i<=8:
        swivel(q,x,16,[-7.,-17.,-8.][i-6])
        offset_arm(q,x,9,[.60,1.,.54][i-6]*np.array([-.077,.023,.036]),steer=.61)
    if k=='Chest' and 10<=i<=12:
        a=[.31,1.,.41][i-10]
        rise(q,x,0,0,30*a)
        widen(q,x,.033*a,.053*a,x.d[0,:,0])

def gaze(q,x):
    i=x.i
    if x.k=='huntingRifle/Idle':
        h=(0.,0.,0.,0.,.8,3.8,6.,4.7,5.1,5.9,3.,1.,0.,0.,0.)[i]
    elif x.k=='classic/punch':h=(0.,3.,8.,17.,11.,4.,1.,0.)[i]
    elif x.k=='classic/kick':h=(0.,0.,0.,2.,6.,9.,14.,12.,12.,15.,8.,3.,1.,0.,0.,0.)[i]
    else:return
    if not h:return
    x.d[3]=x.d[3]@rot(h)
    x.d[2]=x.d[2]@rot(h*.56)
    x.p[3]=x.p[2]+x.d[2]@(q.home[3]-q.home[2])

def rest(q,x):
    from landing22 import pitch,floor_arms
    from registration22 import offset_arm
    i=x.i;k=x.clip
    if k=='Back' and i in [2,3,4]:
        pitch(x,[1.5,3.42,4.33][i-2],[0.,3.,5.][i-2])
    if k=='Back' and i>=5 or k=='Supine' or k=='RiseBack' and i==0:
        pitch(x,3.95,15.)
        offset_arm(q,x,9,[0.,0.,.004],[0.,0.,.008],steer=.52)
    if k=='Chest' and i>=11:
        pitch(x,[2.1,6.85,5.6,5.95,5.73,5.4,5.4,5.4][i-11],[3.,10.,11.,13.,14.,14.,14.,14.][i-11])
        if i>=15:
            depth=.44 if i==15 else 1.
            offset_arm(q,x,5,[0.,0.,depth*.004],[0.,0.,depth*.009],steer=.27)
    if x.k=='classic/react' and i==4:pitch(x,4.21,7.)
    if k=='Forward' and i==3:pitch(x,2.84)
    if k=='Forward' and i==5 or k in ('Prone','Pool') or k=='RiseChest' and i==0:
        pitch(x,1.91)
    if k=='Chunk' and i>=16:
        if i<=17:x.offset(np.array([0.,0.,.012]))
        if i>=18:pitch(x,2.73 if i==18 else 2.96)
    if k=='RiseChest' and i==1:
        floor_arms(q,x,[([0,0,9],[0,0,63],0),([0,0,9],[0,0,59],0)])
    if k=='RiseBack' and i==1:
        for j in (5,9):offset_arm(q,x,j,[0.,0.,.003],[0.,0.,.004],steer=.41)
    if k=='RiseBack' and i in (2,3,4):
        a=[.51,1.,.6][i-2]
        offset_arm(q,x,5,a*np.array([0.,0.,.006]),a*np.array([0.,0.,.031]),steer=.3)
