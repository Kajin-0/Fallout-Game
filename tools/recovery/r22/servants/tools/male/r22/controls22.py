"""Kinematic corrections in actor space. A mounted hand is solved on the
two-bone elbow circle without stretching either segment or the weapon.
"""
from motion22 import *
from math import radians
def update(q,x,j,wrist,pole,hand=None,kind=None,spin=0,slack=.00001):
    a,b=q.L[j:j+2]
    start=x.p[j]
    u=unit(wrist-start)
    r=np.clip(mag(wrist-start),abs(a-b)+slack,a+b-slack)
    along=(a*a-b*b+r*r)/(2*r)
    side=hands.plane(np.array(pole,dtype=float),u)
    if spin:side=Rot.from_rotvec(u*radians(spin)).apply(side)
    v=along*u+np.sqrt(max(0,a*a-along*along))*side
    before=x.p[j:j+3].copy()
    x.p[j+1]=start+v;x.p[j+2]=start+u*r
    for i in (0,1):
        x.d[j+i]=align(before[i+1]-before[i],x.p[j+i+1]-x.p[j+i])@x.d[j+i]
    if hand is not None:x.mount(q.name,j,hand,kind)
    return float(mag(x.p[j+2]-wrist))
def swivel(q,x,j,angle):
    return update(q,x,j,x.p[j+2].copy(),x.p[j+1]-x.p[j],spin=angle)
def frame(x):
    return x.prop[:3],x.prop[3:].reshape(3,3)
def grasp(q,x,j,point,D,kind,pole,spin=0):
    rel=hands.spec(q.name,1 if j==5 else -1,kind)[1]
    return update(q,x,j,point-D@rel,pole,D,kind,spin)
def clampWrist(x,j,limit):
    fore=unit(x.p[j+2]-x.p[j+1]);aim=-x.d[j+2,:,2];bend=angle(aim,fore)
    if bend>limit:
        x.d[j+2]=Rot.from_rotvec(unit(np.cross(aim,fore))*radians(bend-limit)).as_matrix()@x.d[j+2]
def transferArm(q,x,j,other):
    for k in range(j-1,j+3):
        x.d[k]=other.d[k]
        if k>j-1:x.p[k]=x.p[k-1]+x.d[k-1]@(q.home[k]-q.home[k-1])
    x.kinds[int(j==9)]=other.kinds[int(j==9)]


RPOLE=[.66,-.65,-.88]
LPOLE=[-.66,-.65,-.88]
def trigger(q,x,yaw,spin,kind='stock'):
    p,D=frame(x)
    return grasp(q,x,5,p,D@rot(-17)@rot(z=yaw),kind,RPOLE,spin)
def support(q,x,reach,swivel,spin,kind='under-',height=.095):
    p,D=frame(x)
    point=p+D@[0.,reach,height]
    x.points['mount']=point
    return grasp(q,x,9,point,D@rot(-90)@rot(z=-swivel),kind,LPOLE,spin)
def shouldered(q,b):
    # A locked grasp for the whole burst. The original per-key closest
    # solution jumped around the stock, from below to above and back.
    for high in ['', 'High']:
        for act in ['Raise','Fire']:
            for i,x in enumerate(b['huntingRifle/'+act+high]):
                if act=='Raise':
                    if i==0:continue
                    yaw=[0,23,27,28,29][i]
                    spin=([0,-71,-59,-50,-44] if high else [0,-63,-58,-53,-47])[i]
                else:
                    yaw=29
                    spin=(-46 if i<6 else -58) if high else -45
                trigger(q,x,yaw,spin,'stock-')
                if high and act=='Fire':
                    # The support hand stays planted on the wood through recoil.
                    p,D=frame(x)
                    under=D@rot(-90)@rot(z=-110)
                    point=p+D@[0,.403,.095]
                    grasp(q,x,9,point,under,'under',x.p[10]-x.p[9])
                    x.points['mount']=point
    for k,i in (('Idle',0),('Idle',14),('Raise',0),('RaiseHigh',0),('Equip',5)):
        trigger(q,b['huntingRifle/'+k][i],-43,2)
    for x in b['huntingRifle/Idle'][1:-1]:
        # Keep the working palm on the comb while opening room for the
        # forearm as it passes the ribs during the three inspection strokes.
        j=x.i
        if 2<=j<=10:
            t=[0,0,.62,.77,.80,.93,1.,.93,1.,1.,.82][j]
            old=x.p[5].copy()
            x.d[4]=rot(z=20*t)@x.d[4]
            x.p[5]=x.p[4]+x.d[4]@(q.home[5]-q.home[4])
            x.d[5]=align(x.p[6]-old,x.p[6]-x.p[5])@x.d[5]
            hand=x.palm(q.name,5)
            anchor=x.p[7]+hand[:,1]*.078
            aim=mix(hand[:,1],[-.14,.985,-.068],.68*t)
            F=hands.frame(aim,hand[:,0])
            update(q,x,5,anchor-.078*F[:,1],RPOLE,F,spin=4)
    for x in b['huntingRifle/Equip'][2:5]:
        p,D=frame(x)
        grasp(q,x,5,p,D@rot(-17)@rot(z=-48),'stock',x.p[6]-x.p[5])
    for i,amount in [(5,-3),(6,-7),(7,-2),(8,-5),(9,-23)]:swivel(q,b['huntingRifle/Idle'][i],5,amount)
def catch(q,b):
    for phase in range(8):
        a=b['huntingRifle/Walk'][phase]
        pos,F=frame(a)
        pitch,_,yaw=Rot.from_matrix(F).as_euler('xyz',degrees=True)
        side=np.clip((-pos[1]-.09)/.335,0,1)
        lead=np.clip((pos[1]+.01)/.13,0,1)
        for i,x in enumerate(b['huntingRifle/Stop'+str(phase)]):
            p,D=frame(x)
            # Drive the nose through a wide arc beside the body. Clear the
            # left flank before the palm catches, then seat the right hand.
            if i==0:
                p[1]+=.055*side
                p[0]+=.036*side
                D[:]=rot(.73*pitch-.8,0,mix(yaw,71,.25)+1*side)
                grasp(q,x,5,p+D@[0,.052,.105],D@rot(-90)@rot(z=6),'catch',RPOLE,-26)
            elif i in (1,2):
                if i==1:
                    D[:]=rot(-11-4*side,0,45+14*lead-4*side)
                    p[:]=[.287+.022*side,.083-.044*side+.06*lead,.969+.035*side-.03*lead]
                else:
                    D[:]=rot(-7-4*side,0,53+12*lead-4*side)
                    p[:]=[.288+.016*side,.136-.027*side+.034*lead,.987+.011*side-.02*lead]
                # Both shoulders are constrained by each particular stride.
                under=D@rot(-90)@rot(z=-(58 if i==1 else 63))
                local=D@[0,.403,.095]-under@hands.spec(q.name,-1,'under-')[1]
                ray=p+local-x.p[9]
                p-=unit(ray)*max(0,mag(ray)-sum(q.L[9:11])+.014)
                support(q,x,.403,58 if i==1 else 63,39 if i==1 else 19)
                if i==1:
                    grasp(q,x,5,p+D@[0,.052,.105],D@rot(-90)@rot(z=19),'catch',RPOLE,-59)
                else:
                    over=D@rot(-90)@rot(z=12)
                    guard=D@rot(-17)@rot(z=-39)
                    update(q,x,5,p+D@[.122,-.013,.112],RPOLE,turn(over,guard,.54),'transfer',-38)
            else:
                trigger(q,x,-42,5)
def correct(q,b):
    if q.name!='Vault':
        from registration22 import fit
        return fit(q,b)
    shouldered(q,b)
    catch(q,b)
    comb(q,b)
    from receiver22 import carry,reach
    carry(q,b)
    reach(q,b)
    shaft(q,b)
    for x in b['smg10/Walk']:
        if x.i==5:
            p,D=frame(x)
            grasp(q,x,5,p,D@rot(-17)@rot(z=-14),'trigger',x.p[6]-x.p[5])
    hold(q,b)
    from draw22 import thrust
    thrust(q,b)
    from balance22 import balance
    balance(q,b)
    from arcs22 import adjust
    adjust(q,b)
    from coil22 import coil
    coil(q,b)
    from feet22 import add_stride
    add_stride(q,b)
    from live22 import add
    from ground22 import correct_master
    from seat22 import roll
    from collect22 import collect
    from ankle22 import lift
    b=correct_master(q,add(q,lift(q,collect(q,roll(q,b)))))
    import impact22,staff22,plant22
    impact22.follow(q,impact22.shape(q,b))
    staff22.expose(q,b)
    from response22 import followthrough
    return add(q,followthrough(q,plant22.plant(q,b)),True)

def shaft(q,b):
    # Bring the wrist outside the shaft. Retain the registered tip, choke,
    # physical length, vector and travel of each individual spear.
    for k,take in b.items():
        if not k.startswith('spear/'):continue
        for x in take:
            h=x.kinds[0]
            if x.prop is None or h not in ('haft','reverse'):continue
            kind='long' if h=='haft' else 'trail'
            contact=x.socket(q.name,5)
            P=x.palm(q.name,5)
            p,D=frame(x)
            if x.clip in ['Thrust','Near','Low'] and x.i in (2,3,4):
                # Advance through the grip instead of burying the shaft in the wrist.
                # Hold the rear toe and front sole. Keep both reference landmarks.
                delta=np.array({2:[.038,-.011,-.056],3:[.014,.122,.052],4:[.019,.028,-.018]}[x.i])
                if x.clip!='Thrust':delta[1]*=.40
                if x.i==2:delta[0]+=.026
                p+=delta;contact+=delta
            error=grasp(q,x,5,contact,P,kind,x.p[6]-x.p[5])
            if error>.00001:p+=x.socket(q.name,5)-contact
            if x.i==2 and x.clip in ('Low','Near','Thrust'):
                swivel(q,x,5,-8)

def hold(q,b):
    for x in ordered(b):
        if x.prop is None or x.weapon not in ('pistol','smg10'):continue
        # A grip has one local axis throughout its arc, including recoil.
        # Move the attachment a few millimetres if the elbow reaches its limit.
        p,D=frame(x)
        yaw,kind=(-14,'sidearm22') if x.weapon=='pistol' else (-16,'trigger')
        slack=grasp(q,x,5,p,D@rot(-17)@rot(z=yaw),kind,x.p[6]-x.p[5])
        if slack>.000001:
            p[:]=x.socket(q.name,5)
            x.points['muzzle']=p+D@[0,length[x.weapon],bore[x.weapon]]
    for x,shift in zip(b['free/Run'][20:22],[.035,.014]):
        A=x.p[11]-x.p[10]
        update(q,x,9,x.p[11]+[-shift,.007,0],x.p[10]-x.p[9]+[-shift*.61,0,0])
        x.d[11]=align(A,x.p[11]-x.p[10])@x.d[11]

def topgrip(q,x,angle_,place,pole,spin,kind='saddle',pitch=-20):
    p,D=frame(x)
    direction=(rot(z=angle_)@rot(y=-pitch))[:,0]
    F=hands.frame(direction,np.array([.46,0.,1.]))
    point=p+D@place
    update(q,x,5,point,pole,D@F,kind,spin)
def comb(q,b):
    # Carry across the flats of the stock, then slide to the trigger.
    for clip,i in [('Idle',0),('Idle',14),('Raise',0),('RaiseHigh',0),('Equip',5)]:
        x=b['huntingRifle/'+clip][i]
        topgrip(q,x,37,[-.046,-.071,.165],RPOLE,-4)
    for i in [2,3,4]:
        x=b['huntingRifle/Equip'][i]
        topgrip(q,x,44,[-.041,-.069,.162],RPOLE,7 if i==2 else 0)
    for phase_ in range(8):
        a=b['huntingRifle/Stop'+str(phase_)]
        topgrip(q,a[2],68,[.039,-.042,.184],RPOLE,-29,pitch=-32)
        topgrip(q,a[3],41,[-.038,-.070,.168],RPOLE,-7)
        a[2].d[7]=turn(a[1].d[7],a[3].d[7],.52)
        clampWrist(a[2],5,39)
    for tag in ['Raise','RaiseHigh']:
        x=b['huntingRifle/'+tag][1]
        topgrip(q,x,69,[.067,-.061,.153],RPOLE,-44,pitch=-49)
        a=b['huntingRifle/'+tag]
        x.d[7]=turn(a[0].d[7],a[2].d[7],.58)
        clampWrist(x,5,32)
