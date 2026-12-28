"""Transfer by anatomical role, with the original bind pre-transform on
each actor. The six standard rigs agree below 4 microns, so their common
keys need no rotational re-solving. Physical dimensions are in metres.
"""
from controls22 import *
def master(q):
    from library22 import stage,track
    path=stage('Vault')/'library.npz'
    source=np.load(path)
    assert source['names'].tolist()==NAMES and np.array_equal(source['parents'],PARENT)
    if not q.power:
        assert abs(q.zero-source['rest']).max()<4.e-6
        assert abs(q.bind-source['bind']).max()<4.e-6
    from live22 import FILL
    b={k:t for k,t in track(path).items() if k not in FILL}
    # Numeric hit-one/other, down and dodge. Packed offsets are preserved.
    for k,index in [('classic/punch',range(1,9)),('classic/react',[0,1,6,7,20,*range(12,20)])]:
        b[k]=[b[k][i]for i in index]
        for j,x in enumerate(b[k]):x.i=j
    if q.power or q.name=='Peasant':
        t=b['classic/shift']
        b['classic/shift']=[t[0]]+t[1::2]
        b['free/Stride']=t[2::2]
        for k in ['classic/shift','free/Stride']:
            for i,x in enumerate(b[k]):x.k=k;x.i=i
    return b
def fit(q,parent):
    b=master(q)
    for k,t in parent.items():assert k in b and len(b[k])==len(t),(k,len(b.get(k,[])),len(t))
    from ground22 import fit_feet
    if q.name=='Metal':
        import landing22
        landing22.metal(q,metal(q,b))
    if q.name=='Jacket':
        from jacket22 import poses
        from plant22 import clearance
        poses(q,clearance(q,b))
    if q.name=='Leather':
        from leather22 import poses
        poses(q,b)
    if q.name in ('Metal','Leather'):
        backstroke(q,b)
    fit_feet(q,b)
    if q.name=='Metal':landing22.greaves(q,b)
    from live22 import add
    return add(q,b,True)
def backstroke(q,b):
    # As the staff comes back past the rib cage, open the elbow behind
    # the seam of the guard. Keep both the fist and the shaft on the
    # same path. Share this correction only on exposed upper arms.
    for clip,degrees in [('Thrust',29.),('Low',23.),('Near',10.)]:
        for i,w in [(4,.29),(5,1.),(6,.25)]:
            swivel(q,b['spear/'+clip][i],5,-degrees*w)
def widen(q,x,push,knee,space=None):
    """Adjust stance with both knees and the ankle target in the same solve."""
    for j,s in [(12,1),(16,-1)]:
        wide=np.array([s,0.,0.]) if space is None else space*s
        ankle=x.p[j+2].copy()
        ray=x.p[j+1]-x.p[j]
        update(q,x,j,ankle+wide*push,ray+wide*knee)
        x.p[j+3]=x.p[j+2]+x.d[j+2]@(q.home[j+3]-q.home[j+2])
def gait(q,x,width):
    w=x.weapon;k=x.clip;i=x.i
    if k in ('Walk','Stride') or (x.k=='classic/shift' and i):
        widen(q,x,width,width*.79)
    elif k=='Run':
        m=1. if i<20 else [.56,.12,.56,.12][i-20]
        widen(q,x,width*m,width*.72*m)
    elif k.startswith(('Stop','Catch')):
        a=[.68,.36,.10,0] if k.startswith('Stop') else [.84,.52,.23,.05]
        widen(q,x,width*a[i],width*a[i]*.79)
    elif k=='Chunk' and i>=14:
        m=[.13,.31,.6,1.,.85,.62,.62,.62][i-14]
        widen(q,x,width*m,width*.72*m)
def offset_arm(q,x,j,motion,elbow=None,spin=0,steer=0):
    old=unit(x.p[j+2]-x.p[j+1])
    pole=x.p[j+1]-x.p[j]+np.asarray(elbow if elbow is not None else motion)
    r=update(q,x,j,x.p[j+2]+motion,pole,spin=spin)
    if steer:
        new=unit(x.p[j+2]-x.p[j+1])
        x.d[j+2]=turn(np.eye(3),align(old,new),steer)@x.d[j+2]
    return r
def wipe(q,b,room):
    from live22 import take
    for z,x in enumerate(take(b,'pistol/Idle')):
        # Space for the bracer in front of the temple while the cuff
        # skims above the brow. Release following the hand.
        strength=np.interp(z,[0,3,5,7,9,11,13,15,17,21,24],[0,.13,.64,1.,1.,.72,.44,.19,.05,0,0])
        if strength:
            offset_arm(q,x,9,np.asarray(room)*strength,[0,.023*strength,0])
def metal(q,b):
    for x in ordered(b):gait(q,x,.044)
    return metal_poses(q,b)
def orbit(q,x,j,yaw):
    from balance22 import about
    x.d[j-1]=about(x.d[1,:,2],yaw)@x.d[j-1]
    before=x.p[j+1]-x.p[j]
    x.p[j]=x.p[j-1]+x.d[j-1]@(q.home[j]-q.home[j-1])
    x.d[j]=align(before,x.p[j+1]-x.p[j])@x.d[j]
def brush(q,b,sweep,glide):
    from live22 import take
    # Clavicle slides along the rib cage before bringing the bracer up.
    for i,x in enumerate(take(b,'pistol/Idle')):
        shape=np.interp(i,[0,3,5,7,9,11,13,15,17,20,24],sweep)
        if not shape:continue
        yaw,front,drop,heave=glide
        wrist=x.p[11].copy();elbow=x.p[10].copy()
        orbit(q,x,9,yaw*shape)
        motion=shape*.001
        update(q,x,9,wrist+motion*np.array([0,front,heave]),
               elbow-x.p[9]+motion*np.array([0,.5*front,-drop]))
def remount(q,x,delta,poles=(0,0),both=True):
    # One rigid translation of the tool, with each attached wrist solved
    # separately. Reduce travel at full extension before attempting IK.
    delta=np.array(delta,dtype=float)
    for _ in range(3):
        for j in ([5,9] if both else [5]):
            p=x.p[j+2]+delta-x.p[j]
            delta-=unit(p)*max(0.,mag(p)-sum(q.L[j:j+2])+.000011)
    for j in ([5,9] if both else [5]):
        i=int(j==9)
        err=offset_arm(q,x,j,delta,spin=poles[i])
        assert err<.00008,(x.label,err)
    x.prop[:3]+=delta
    for name in ['butt','muzzle','grip','mount','support','tip']:
        if name in x.points:x.points[name]+=delta
def high_guard(q,b):
    # Work around the leading edge of an oversized shell. Preserve
    # forearm rotation, wrist shape and full-length rigid arm segments.
    for x in ordered(b):
        for j in (5,9):
            if x.k not in ('spear/Throw','body/Chunk','body/Forward','body/Back','body/Pool','body/Prone','body/RiseChest'):continue
            if x.weapon=='spear' and j!=5:continue
            local=x.d[1].T@(x.p[j+1]-x.p[j])
            f=local/q.L[j]
            if f[2]<.24:continue
            slim=f[2]-.24
            high=.24+.105*np.tanh(slim/.105)
            target=x.d[1]@np.r_[unit(f[:2])*np.sqrt(1.-high*high),high]*q.L[j]
            if j==9 and x.clip in ('Forward','Pool','Prone','RiseChest'):
                reach=np.sqrt(max(0.,1.-high*high-f[1]**2))
                target=x.d[1]@np.array([-reach,f[1],high])*q.L[j]
            delta=target-(x.p[j+1]-x.p[j])
            x.d[j]=align(x.p[j+1]-x.p[j],target)@x.d[j]
            x.p[j+1:j+3]+=delta
            if x.weapon=='spear' and x.prop is not None:
                x.prop[:3]+=delta
                for k,v in x.points.items():x.points[k]=v+delta

def metal_poses(q,b):
    # Keep the mandible above the high rim during the coil. Preserve the
    # original line of sight where it clears the gear, including impact.
    for clip,values in [('punch',[6.,16.,9.]),('kick',[0.,3.,9.,13.,15.,9.,3.,3.,4.,6.,4.,2.])]:
        for x,deg in zip(b['classic/'+clip],values):
            if not deg:continue
            x.d[3]=x.d[3]@rot(deg)
            x.d[2]=x.d[2]@rot(deg*.53)
            x.p[3]=x.p[2]+x.d[2]@(q.home[3]-q.home[2])
    for i,s in [(5,.5),(6,1.),(7,.65)]:
        offset_arm(q,b['classic/kick'][i],9,np.array([.042,-.015,.022])*s,steer=.70)
        swivel(q,b['classic/kick'][i],9,-15.*s)
    brush(q,b,[0,.12,.67,1.,.86,.70,.16,.025,0.,0.,0.],[-13.,49.,52.,0.])
    for i,w in enumerate([0.,0.,.24,.56,.88,1.,1.,1.,1.,1.,.73,.0,0.,0.,0.]):
        if w:remount(q,b['huntingRifle/Idle'][i],[.009*w,.027*w,.006*w],(-2*w,0))
    for i,toss in [(2,1.),(3,3.),(4,5.)]:
        swivel(q,b['spear/Throw'][i],5,toss)
    for i,v in [(7,.006),(8,.015),(9,.034),(10,.014)]:remount(q,b['huntingRifle/Idle'][i],[v,.55*v,0])
    for i in (10,11,12):
        x=b['body/Chest'][i];w=[.62,1.,.37][i-10]
        widen(q,x,.019*w,.043*w,x.d[0,:,0])
    for i in [16,17,18]:
        x=b['body/Chunk'][i];w=(.41,1.,.51)[i-16]
        widen(q,x,.026*w,.061*w,x.d[0,:,0])
        offset_arm(q,x,9,np.array([-.083,.078,.016])*w,steer=.64)
    for i in [6,7,8]:
        x=b['body/RiseChest'][i];w=[1.,.62,.21][i-6]
        offset_arm(q,x,9,np.array([-.110,.058,.091])*w,np.array([-.16,0,.061])*w,steer=.65)
    for i in [8,9,10]:
        x=b['body/RiseBack'][i];w=[.56,1.,.45][i-8]
        swivel(q,x,12,-10*w)
        offset_arm(q,x,5,np.array([.038,0,.031])*w,np.array([.077,0,.057])*w,steer=.65)
    # The re-centred guard rolls clear of the lower breastplate
    # through a dodge. Keep the hand on its original arc.
    for i,d in [(8,-5.),(9,-11.),(10,-5.)]:
        swivel(q,b['classic/react'][i],5,d)
    swivel(q,b['huntingRifle/Idle'][13],5,-6)
    offset_arm(q,b['body/Forward'][1],5,[.058,.047,.026],steer=.65)
    for i in range(1,7):
        w=[.68,.86,1.,.84,.48,.19][i-1]
        offset_arm(q,b['classic/interact'][i],9,np.array([-.035,.012,.008])*w,np.array([-.071,.024,.024])*w,steer=.4)
    for ident,v in [('classic/interact:6',.034),('classic/interact:18',.024),('classic/react:11',.031)]:
        offset_arm(q,key(b,ident),5,[v,.009,0],steer=.43)
    # Keep the weight-bearing ankle and the hand on the floor. When
    # rolling over a raised steel boot the free arm reaches around it.
    from seat22 import splay
    for i,s in [(6,.48),(7,1.),(8,1.),(9,.47),(10,.19)]:
        x=b['body/RiseBack'][i]
        offset_arm(q,x,9,np.array([-.101,.027,.055])*s,np.array([-.102,.011,.050])*s,steer=.6)
    for i,(r,l) in enumerate([(10,-6),(15,-15),(7,-17),(3,-9),(0,-3)],8):
        splay(q,b['body/RiseBack'][i],r,l)
    for i,s in [(6,-3),(7,-9),(8,-4)]:
        swivel(q,b['body/RiseChest'][i],16,s)
    for i,s in [(2,2),(3,6),(4,14),(5,7),(6,2)]:
        swivel(q,b['classic/interact'][i],12,s)
    high_guard(q,b)
    # The raised heel has a taller rear flange. Move only the free leg.
    for x in ordered(b):
        if x.clip=='Run' and x.i in (10,11,12):
            w=[.4,1.,.4][x.i-10]
            update(q,x,12,x.p[14]+np.array([0.,-.011,-.014])*w,x.p[13]-x.p[12])
            x.p[15]=x.p[14]+x.d[14]@(q.home[15]-q.home[14])
    return b
