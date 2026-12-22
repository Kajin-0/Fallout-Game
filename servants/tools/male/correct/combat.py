"""Combat-only constraints in metres. No offsets to bind vertices or bone lengths."""
import numpy as np
from rig import unit,rot,align,A,Rot,hands,blend
from arms import between,bore,length,back
import render as src

from shell_weights import weights

def plates(q):
    assert q.name=='Combat'
    q.w=weights(q.v,q.w.copy())
    q.shared=np.triu(q.w.T@q.w>0,1)

def bend(q,j,dst,pole):
    q.limb(j,A(dst),q.p[j]+A(pole),np.eye(3))
    q.frames.pop(j,None)

def feet(q,goals=None):
    for j,s in [(12,1),(16,-1)]:
        pos=q.home[j+2] if goals is None else goals[j]
        q.limb(j,pos,q.p[j]+[.19*s,.97,.05],np.eye(3))

def free(q,s,u=0):
    j=5 if s==1 else 9
    bend(q,j,[.349*s,.014-.165*u,.931+.045*u],[s*.37,-.68,-.83])

def cap(q):
    # Lift the pauldron with the humerus without twisting its entire rim.
    # The long axis passes through the clavicle ends, keeping both anchors fixed.
    for j in (5,9):
        axis=unit(q.p[j]-q.p[j-1])
        along=q.d[j-1]
        amt=np.clip(.49*(q.p[j+1,1]-q.p[j,1]+.04),-.092,.157)
        q.d[j-1]=Rot.from_rotvec(axis*amt*(1 if j==5 else -1)).as_matrix()@along

def punch(q,i):
    # Contact key 3. Dip under the shoulder, advance the right clavicle
    # and turn back on the planted foot, without dropping the fist to the belt.
    u=[0,.08,.53,1,.95,.61,.22,.04][i]
    s=[.32,.84,1,1,1,.96,.68,.26][i]
    q.body(-.029*u,.084*u,.045*u,10*u,31*u-8*(s-u),-2*u,6*u,12*u)
    feet(q)
    q.d[4]=rot(z=11*u)@q.d[4];q.chain(4,5)
    target=[[.34,.076,1.00],[.347,.186,1.167],[.268,.486,1.275],[.126,.898,1.318],
            [.115,.794,1.266],[.225,.527,1.247],[.319,.29,1.161],[.346,.107,1.017]][i]
    bend(q,5,target,[.36,-.55,-1.02])
    bend(q,9,blend([-.345,.025,.93],[-.298,.229-.136*u,1.224],s),[-.45,-.7,-.8])
    q.shapes={5:'wrap',9:'wrap'}

def kick(q,i):
    # Load the standing hip, chamber the left knee, extend, and fold it
    # before transferring weight back. Hold the support boot in world space.
    u=[0,.12,.42,.71,.86,.97,1,1,.94,.83,.68,.51,.32,.16,.06,0][i]
    q.body(.213*u,.032*u,.062*u,-14*u,-24*u,-4*u,-9*u,-14*u)
    feet(q)
    target=A([[-.288,-.031,.089],[-.274,-.023,.09],[-.23,.025,.133],[-.146,.142,.294],
              [-.081,.301,.555],[-.05,.592,.85],[-.033,.926,1.05],[-.042,.895,1.074],
              [-.069,.653,.987],[-.09,.399,.731],[-.145,.247,.518],[-.21,.112,.278],
              [-.262,.024,.141],[-.28,-.013,.097],[-.288,-.031,.089],[-.288,-.031,.089]])[i]
    if i in (1,13,14):target[2]+=.011
    q.limb(16,target,q.p[16]+[-.15,1,.82],rot(55*u))
    bend(q,5,q.p[5]+[.153,-.11*u,-.547+.157*u],[.39,-.51,-.76])
    bend(q,9,q.p[9]+[-.128,.027+.275*u,-.543+.278*u],[-.41,-.51,-.83])

def reaction(q,i):
    if i==4:return
    sign=1 if i<2 else -1
    if i<4:
        u=.46 if i%2==0 else 1.
        q.body(.028*sign*u,-.061*u,.055*u,-12*u,14*u*sign,7*sign*u,8*u,-3*sign*u)
    else:
        u=[.13,.46,.82,1,.9,.57,.24,.06][i-5]
        q.body(-.085*u,-.037*u,.112*u,12*u,-15*u,-8*u,-3*u,-4*u)
    feet(q)
    for s,j in [(1,5),(-1,9)]:
        bend(q,j,q.p[j]+[s*(.116+.064*u),.061+.23*u,-.543+.257*u],[s*.34,-.48,-.93])

def wipe(q,i):
    # Start and finish below the chest. The palm follows the front of the
    # helmet instead of crossing the visor at full speed on key one.
    u=[0,.20,.58,.92,1,1,.97,.83,.51,.16,0][i]
    target=[[-.349,.014,.931],[-.334,.209,1.078],[-.231,.344,1.34],[-.093,.302,1.57],
            [.044,.256,1.642],[.012,.255,1.653],[-.067,.258,1.653],[-.169,.294,1.565],
            [-.265,.336,1.344],[-.324,.207,1.078],[-.349,.014,.931]][i]
    bend(q,9,target,[-.58,.31,-.94+.62*u])
    q.shapes[9]='wipe' if 2<=i<=8 else 'rest'
    fore=unit(q.p[11]-q.p[10])
    palm=hands.frame(fore,unit(A([1.,-.29,-.43])))
    # Tilt fingertips in towards the brim, with no reversed thumb roll.
    q.mount(9,between(palm,rot(7,-9,6)@hands.frame([.82,.01,.51],[.28,-.95,0]),u*.56),q.shapes[9])

def hold(q,goal,F,w):
    grip=q.grasp(5,goal,F@rot(-17)@rot(z=-12),'trigger',q.p[5]+[.42,-.51,-.93])
    q.prop=w,grip,F
    q.notes.update(grip=grip,muzzle=grip+F@[0,length[w],bore[w]],butt=grip+F@[0,-back[w],bore[w]])

def sidearm(q,a,i):
    idle=a=='Idle'
    high=a=='High'
    seq=[0,.32,.69,1,1,1,.69,.32,0] if high else [0,.44,1,1,1,.52,0]
    u=0 if idle else seq[i]
    r=int(not idle and i==(4 if high else 3))
    e=[0,.14,.48,.85,1,1,.94,.78,.44,.13,0][i] if idle else 0
    q.body(0,-.033*u-.008*r,.04*u,3*u-4*r+4*e,30*u-3*r-4*e,-2*u,3*u-8*e,9*u)
    feet(q)
    q.d[4]=rot(z=10*u)@q.d[4];q.chain(4,5)
    if idle and 0<i<10:wipe(q,i)
    else:free(q,-1,u)
    goal=blend([.369,-.012,.848],[.185,.707,1.346] if high else [.228,.625,1.097],u)
    goal+=A([.011,-.043,.042])*r+A([.032,.047,.023])*e
    pitch=-61+(62 if high else 35)*u+8*r+7*e
    hold(q,goal,rot(pitch,0,2*u),'pistol')

def stabilize(q,w,a,i):
    if a=='Run':
        # Original contact phases and arm sockets. Dampen the chest while
        # transporting the free arm as a unit about the spine.
        R=Rot.from_matrix(q.d[1]).as_rotvec()
        delta=Rot.from_rotvec(-R*[.19,.23,.20]).as_matrix()
        group=[1,2,3,8,9,10,11]
        if w=='free':group.extend([4,5,6,7])
        q.p[group]=(q.p[group]-q.p[1])@delta.T+q.p[1];q.d[group]=delta@q.d[group]
        for j in ([5,9] if w=='free' else [9]):
            q.frames[j]=delta@q.frames[j]
        if w!='free':
            # Keep the firing hand and arm at their recorded position.
            q.p[4]=q.p[2]
            q.d[4]=align(q.d[4]@(q.home[5]-q.home[4]),q.p[5]-q.p[4])@q.d[4]
            q.chain(4,5)
            q.limb(5,q.p[7].copy(),q.p[6].copy(),q.d[7].copy())
        return
    if w=='pistol' and a in ('Idle','High','Low'):
        q.rest();q.tag='combat';sidearm(q,a,i)
        return
    if a=='Equip' and i==0:
        q.rest();q.tag='combat';feet(q);free(q,1);free(q,-1)
        return
    if w=='huntingRifle' and a=='Equip' and i==5:
        # The scoop ends before this frame. Seat the supporting palm at idle.
        src.transfer.apply(q,w,'Idle',0)
        return
    if w=='spear':
        if a=='Equip' and i in (1,2):
            bend(q,5,([.402,.178,1.174] if i==1 else [.441,.051,1.482]),[.67,-.22,-.71])
        if a in ('Thrust','Near','Low') and i<8:
            u=[0,.18,.55,1,.89,.58,.31,.13][i]
            q.p[0]=q.home[0]
            q.body(0,[-.025,-.047,.099,.307,.278,.147,.047,0][i],.047+.169*u,
                   6+22*u,[-19,-28,-4,27,22,1,-19,-20][i],-4*u,11*u,-6+14*u)
            from body import surface
            heel=rot(-24*u,0,-8*u)
            q.limb(12,[.211,-.068-.216*u,surface(q,12,heel)],q.p[12]+[.22,.96,.035],heel)
            q.foot(16,-.21,[.07,.193,.37,.512,.512,.387,.228,.12][i],[0,.072,.063,0,0,.042,.072,.029][i])
            bend(q,9,q.p[9]+[-.146,.181-.42*u,-.466+.091*u],[-.35,-.51,-.92])
            _,p,F=q.prop
            goal=q.notes['grip'].copy()
            goal[1]=[-.276,-.16,.339,.983,.795,.364,-.04,-.234][i]-(.099*u if a=='Near' else 0)
            grip=q.grasp(5,goal,q.frames[5],q.shapes[5],q.p[5]+[.41,-.57,-.58])
            delta=grip-q.notes['grip']
            q.prop=w,p+delta,F
            for name in ['grip','tip','butt']:q.notes[name]+=delta
        return
    if a=='Walk':
        # Keep both ground markers. Open the trailing elbow outside the pack.
        bend(q,9,q.p[11]*[.70,.77,1]+[-.103,.023,.027],[-.34,-.68,-.94])
    if w in ('smg10','pistol') and a=='Equip' and i>=4:
        feet(q)
        if w=='pistol':
            if i==5:sidearm(q,'Idle',0)
            else:hold(q,[.397,-.054,.855],rot(-58),'pistol')
    if w=='huntingRifle' and a.startswith(('Fire','Raise')):
        # A consistent elbow plane and trigger wrap prevent the high recoil
        # solve from hopping between two possible grips on successive frames.
        _,p,F=q.prop
        for j,pt in [(5,p),(9,q.notes['mount'])]:
            pole=q.p[j]+([.60,-.39,-1.] if j==5 else [-.48,.1,-1.])
            frame=F@rot(-17)@rot(z=-8) if j==5 else q.frames[9]
            kind='trigger' if j==5 else q.shapes[9]
            off=frame@hands.spec(q.name,1 if j==5 else -1,kind)[1]
            if np.linalg.norm(pt-off-q.p[j])>sum(q.L[j:j+2])-.002:
                frame,kind=q.frames[j],q.shapes[j]
            q.grasp(j,pt,frame,kind,pole)
    if w=='smg10' and a.startswith('Fire'):
        # Keep the shoulder behind the sight through all three recoil peaks.
        recoil=[0,1,.23,1,.21,.94,.17,.08,0][i]
        high=a.endswith('High')
        q.p[0]=q.home[0]
        q.body(0,-.021-.009*recoil,.059+.015*recoil,4-5*recoil,32-6*recoil,-2,3,11)
        feet(q)
        free(q,-1,1.)
        hold(q,[.205,.692-.046*recoil,1.31+.15*high+.035*recoil],rot(2+16*high+4*recoil,0,2),w)
    if w=='smg10' and a.startswith('Raise'):
        feet(q)

def classic(q,k,i):
    q.rest();q.tag='combat'
    if k=='shift':
        if i:
            m=src.poses['classic/shift'][i]
            q.p=m[:,:3,3].copy();q.d=m[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
            # Swing about the shoulder, never through the thigh or shield.
            for j,s in [(5,1),(9,-1)]:
                y=q.p[j+2,1]*.82
                bend(q,j,[s*.33,y+.025,q.p[j+2,2]+.039],[s*.34,-.58,-.83])
        else:
            feet(q);free(q,1);free(q,-1)
    if k=='punch':punch(q,i)
    if k=='kick':kick(q,i)
    if k=='react':reaction(q,i)

def evaluate(k,i):
    q,b=src.q,src.b
    if '/' in k:
        w,a=k.split('/')
        src.solve(k,i)
        stabilize(q,w,a,i)
    else:
        classic(q,k,i);b.lock=0
    cap(q)
    q.done=False;q.tag='combat';q.settle()
    return q,b
