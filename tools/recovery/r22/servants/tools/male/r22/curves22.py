"""Rigid interpolation for authored in-betweens. Playback still addresses discrete frames.
Quarter frames are evaluated in the source, never by moving sprite pixels.
"""
from motion22 import *
from controls22 import update,frame,swivel,clampWrist
from balance22 import phase,about,up
from joints22 import clips,stats

def rotations(A,B,t):
    step=Rot.from_matrix(B@T(A)).as_rotvec()*t
    return Rot.from_rotvec(step).as_matrix()@A
def path(a,b,d):
    return d.T@b
def local(q,x,j):
    p,D=frame(x)
    return D.T@(x.p[j+2]-p),D.T@x.palm(q.name,j)
def handoff(q,x,y,j):
    if x.prop is None or y.prop is None:return False
    valid=lambda a:a.kinds[int(j==9)] not in ('rest','open','wipe','loose','brace','spread')
    return valid(x) and valid(y)
def pole(a,b,c,j,t):
    def along(x):return unit(x.p[j+2]-x.p[j])
    def ray(x):return hands.plane(up(x,j),along(x))
    u=along(c)
    F=align(along(a),u)@ray(a)
    G=align(along(b),u)@ray(b)
    return about(u,t*phase(F,G,u))@F
def arm(q,a,b,x,j,wrist,frame_,t):
    old=x.p[j+2].copy();x.p[j+2]=wrist
    hint=pole(a,b,x,j,t)
    x.p[j+2]=old
    return update(q,x,j,wrist,hint,frame_,slack=.000005)
def root(q,x):
    for j,p in enumerate(PARENT):
        if p>=0:x.p[j]=x.p[p]+x.d[p]@(q.home[j]-q.home[p])
def interp(q,a,b,t):
    x=(a if t<.5 else b).copy()
    x.p[0]=mix(a.p[0],b.p[0],t)
    x.elev=mix(a.elev,b.elev,t)
    x.d=rotations(a.d,b.d,t)
    root(q,x)
    x.points={}
    if a.prop is not None and b.prop is not None:
        y,F=frame(a);z,G=frame(b)
        x.prop=np.r_[mix(y,z,t),turn(F,G,t).ravel()]
        p,D=frame(x)
        reach=[]
        for j in (5,9):
            if not handoff(q,a,b,j):continue
            r,H=local(q,a,j);s,J=local(q,b,j)
            side=int(j==9);kind=x.kinds[side]
            # A shared local axis tracks the weapon. Solve the wrist from
            # the socket, even when a planted arm is nearly straight.
            A=D@turn(H,J,t)
            v=mix(r,s,t)
            if x.weapon=='huntingRifle' and a.kinds[side]!=b.kinds[side]:
                # The palm's angle to the metacarpals is part of the
                # grasp. Changing that angle at t=.5 was putting a 26°
                # jump in the anatomical wrist during the catch.
                grips={a.kinds[side],b.kinds[side]}
                if grips in ({'over+','catch'},{'under-','under'}):
                    hand=1 if j==5 else -1
                    left=hands.spec(q.name,hand,a.kinds[side])[2]
                    right=hands.spec(q.name,hand,b.kinds[side])[2]
                    mode='over' if j==5 else 'under'
                    kind=x.kinds[side]=f'{mode}:{mix(left,right,t):.8f}'
            if x.weapon=='spear' and j==5 and a.kinds[side]!=b.kinds[side]:
                # Roll the knuckle row around the shaft without popping
                # across the two grasp presets. Preserve the sliding choke.
                delta=mix(hands.spec(q.name,1,a.kinds[0])[2],hands.spec(q.name,1,b.kinds[0])[2],t)
                kind=x.kinds[0]=f'choke:{delta:.7f}'
            if a.kinds[side]==b.kinds[side] or kind.startswith('choke:'):
                socket=mix((a.socket(q.name,j)-y)@F,(b.socket(q.name,j)-z)@G,t)
                v=socket-D.T@A@hands.spec(q.name,1 if j==5 else -1,kind)[1]
            reach.append((j,D@v,A))
        for step in range(4):
            for j,v,A in reach:
                offset=p+v-x.p[j]
                excess=mag(offset)-sum(q.L[j:j+2])+.00001
                if excess>0:p-=unit(offset)*excess
        for j,v,A in reach:
            error=arm(q,a,b,x,j,p+v,A,t)
            if j==9:x.points['mount']=x.socket(q.name,j)
            if error>.00001:x.points['slip'+str(j)]=float(error)
        x.points['muzzle' if x.weapon!='spear' else 'tip']=p+D@[0,length[x.weapon],bore[x.weapon]]
    # Preserve fixed endpoints during pressure on the floor or a prop.
    for j in [5,9,12,16]:
        if j in (5,9) and handoff(q,a,b,j):continue
        if mag(a.p[j+2]-b.p[j+2])<.065:
            r=mix(a.p[j+2],b.p[j+2],t)
            arm(q,a,b,x,j,r,None,t)
            if j>=12:x.p[j+3]=x.p[j+2]+x.d[j+2]@(q.home[j+3]-q.home[j+2])
    detour(q,x,a,b,t)
    if hasattr(q,'garment'):
        if a.weapon=='spear':
            from plant22 import inbetween
            inbetween(q,a,b,x,t)
        from ground22 import clear
        clear(q,x)
        if x.weapon=='spear' and x.prop is not None:
            # Check both ends of the shaft against the floor, including
            # the circular path of a lowered butt during recovery.
            from weapons22 import model
            from registration22 import remount
            p,F=frame(x)
            lower=(model(x.weapon)[0]@F[2]).min()+p[2]
            arc=.035*np.sin(np.pi*t) if a.clip in ('Thrust','Near','Low') and a.i==7 else 0.
            lift=max(0.,arc,.0025-lower)
            if lift:remount(q,x,[0.,0.,lift],both=False)
    return x

def support(q,a,b,x,t):
    bow=.031 if q.name=='Leather' and a.clip in ('Stop5','Stop6') else 0.
    weight=np.sin(np.pi*t)*q.scale
    desired=mix(a.p[11],b.p[11],t)+weight*np.array([-.018-bow,.022+.52*bow,-.016])
    arm(q,a,b,x,9,desired,None,t)
    clampWrist(x,9,38)

def detour(q,x,a,b,t):
    # These arcs are lifted in true world space, with a zero offset at
    # each authored endpoint. Follow the outside of the bent knee.
    weight=np.sin(np.pi*t)*q.scale
    def go(j,delta,spin=0):
        v=up(x,j+1);p=x.p[j+2].copy()
        update(q,x,j,p+weight*np.array(delta),x.p[j+1]-x.p[j],spin=spin*weight)
        x.d[j+2]=align(v,up(x,j+1))@x.d[j+2]
    if a.weapon=='huntingRifle' and a.i==1 and (a.clip.startswith('Stop') or a.clip.startswith('Raise')):
        turn=a.clip.startswith('Stop')
        x.kinds[0]=('turn@' if turn else 'ready@')+str(round(t,6))
        p,D=frame(x)
        # Hand presets have different grasp axes. Interpolate the anatomical
        # wrist in the rifle frame before switching articulation presets.
        ra=frame(a)[1].T@a.d[7];rb=frame(b)[1].T@b.d[7]
        x.d[7]=D@rotations(ra[None],rb[None],t)[0]
        u=up(x,6)
        # Slide the palm around the action while the left hand supports it.
        offset=D@([.015,.003,.007] if turn else [.034,-.006,.007])
        update(q,x,5,x.p[7]+weight*offset,x.p[6]-x.p[5])
        x.d[7]=align(u,up(x,6))@x.d[7]
    if a.k=='classic/interact' and a.i<8:
        x.interactionTime=a.i+t
        for j in (5,9):
            shift=([-.044,.041,.011] if a.i in (1,6) and j==9 else [.0,.061,.011] if a.i in (2,5) and j==5 else [.024,.022,.0] if a.i==6 and j==5 else [0,0,0])
            wrist=mix(a.p[j+2],b.p[j+2],t)+weight*np.array(shift)
            arm(q,a,b,x,j,wrist,None,t)
            clampWrist(x,j,31)

    if a.k=='body/RiseChest' and a.i<=4:
        # Keep hands at ground level as the elbows fold into the press.
        # FK alone takes a shortcut through the ground here.
        for j in (5,9):
            z=mix(a.p[j+2,2],b.p[j+2,2],t)
            if x.p[j+2,2]<z+.004*weight:
                wrist=x.p[j+2].copy();wrist[2]=z+.005*weight
                arm(q,a,b,x,j,wrist,None,t)
    if a.k=='body/Chunk' and a.i==16:
        # Roll across the kneecap. The airborne right foot sweeps
        # rearwards on the descent instead of forcing the knee down.
        ankle=x.p[14]+np.array([0,-.092,.017])*weight
        update(q,x,12,ankle,x.p[13]-x.p[12],spin=(10.-6.*t)*weight)
        x.p[15]=x.p[14]+x.d[14]@(q.home[15]-q.home[14])
    if a.k=='body/RiseChest' and a.i==5:
        from ankle22 import gather
        gather(q,x,t)
    if a.k=='body/RiseChest' and a.i==6:
        go(9,[-.152,.061,.044],12)
        lead=26.*np.sin(2*np.pi*t)*np.sin(np.pi*t)**.6 if t!=.5 else 0.
        swivel(q,x,9,75.*weight*(1.-t)**.25+lead)
        if t<.5:
            from registration22 import offset_arm
            offset_arm(q,x,9,np.array([0,.019,.005])*np.sin(2*np.pi*t)**2,steer=.72)
    if a.k=='body/RiseBack' and a.i==8 and t<.5:
        from registration22 import offset_arm
        offset_arm(q,x,9,np.array([-.066,.032,0])*np.sin(2*np.pi*t)*np.exp(-4*t),steer=.72)
    if a.weapon=='huntingRifle' and a.clip.startswith('Stop') and a.i==0:
        # Bring the larger glove around the leading thigh before reaching
        # forward under the fore-end. Keep the two authored poses exact.
        support(q,a,b,x,t)
    if a.weapon=='spear' and a.i in (1,2) and x.prop is not None:
        if a.k=='spear/Throw' and a.i==1 or a.clip in ('Thrust','Near','Low') and a.i==2:
            toss=a.clip=='Throw'
            # The shaft clears the outside shoulder on the draw.
            # On the thrust it tracks forward clear of the elbow.
            v=(.129,-.095,-.021) if toss else (.073,.009,-.023)
            delta=weight*np.array(v)
            F=x.palm(q.name,5)
            wrist=x.p[7]+delta
            arm(q,a,b,x,5,wrist,F,t)
            x.prop[:3]+=delta+x.p[7]-wrist
            x.points['tip']+=delta+x.p[7]-wrist
            swivel(q,x,5,(-4. if toss else 16.)*weight)
    if q.name=='Metal':
        from registration22 import widen,remount
        if a.clip=='Walk' and a.i==3:widen(q,x,.008*weight,.005*weight)
        if a.k=='classic/interact' and a.i==2:
            from registration22 import offset_arm
            offset_arm(q,x,5,np.array([0.,.036,.018])*weight,steer=.5)
        if a.k=='spear/Thrust' and a.i==2:swivel(q,x,5,12.*t*weight)
        if a.weapon=='spear' and a.clip.startswith('Stop') and a.i==3:
            remount(q,x,[.028*weight,0.,0.],both=False)
    if a.prop is None:
        # The item only appears on its authored draw key.
        x.prop=None
    if a.k=='spear/Throw' and a.i==4:
        # The launch point is the last mounted key. Keep it through the
        # hold. The runtime starts its separate trajectory on release.
        for j in range(4,8):x.p[j]=a.p[j].copy();x.d[j]=a.d[j].copy()
        # Keep the clavicle origin on its parent and carry the entire chain.
        d=x.p[1]+x.d[1]@(q.home[4]-q.home[1])-x.p[4]
        x.p[4:8]+=d
        x.kinds[0]=a.kinds[0]
        x.prop=a.prop.copy();x.prop[:3]+=d

def from_r16(q,x,y,t,raw,c):
    m=raw[x.k][x.i,int(t*4)-1]
    z=(x if t<.5 else y).copy()
    z.p=m[:,:3,3].copy()
    z.d=orth(m[:,:3,:3])@T(orth(q.zero[:,:3,:3]))
    if x.prop is not None and y.prop is not None:
        mat=c[x.k][x.i,int(t*4)-1]
        R=mat[:3,:3]
        if np.linalg.det(R)>.001:z.prop=np.r_[mat[:3,3],orth(R).ravel()]
    return z

def metrics(q,x,a,b,u):
    row={}
    ii=np.arange(1,20)
    pred=x.p[PARENT[ii]]+(x.d[PARENT[ii]]@(q.home[ii]-q.home[PARENT[ii]])[:,:,None])[:,:,0]
    row['attachment']=float(1000*mag(pred-x.p[ii]).max())
    dd=abs(mag(x.p[ii]-x.p[PARENT[ii]])-mag(q.home[ii]-q.home[PARENT[ii]]))
    row['length']=float(1000*dd.max())
    row['motion']=float(1000*mag(x.p-mix(a.p,b.p,u)).max())
    for j in (5,9):
        label='right' if j==5 else 'left'
        if not handoff(q,a,b,j) or x.prop is None:continue
        kind=a.kinds[int(j==9)]
        if kind!=b.kinds[int(j==9)]:continue
        p,D=frame(x);y,F=frame(a);z,G=frame(b)
        A=(a.socket(q.name,j)-y)@F;B=(b.socket(q.name,j)-z)@G
        if mag(A-B)>.013:continue
        point=(x.socket(q.name,j)-p)@D
        row[label]=float(1000*mag(point-mix(A,B,u)))
        row[label+'Angle']=float(degrees(D.T@x.palm(q.name,j)@turn(F.T@a.palm(q.name,j),G.T@b.palm(q.name,j),u).T))
    return row
def summaries(table):
    return {k:dict(stats([r[k] for r in table.values() if k in r],[tag for tag,r in table.items() if k in r]),n=sum(k in r for r in table.values()))for k in sorted(set().union(*(r.keys()for r in table.values())))}
def comparison(q,b,parent=False):
    if parent:
        raw=dict(np.load(O/'quarters16.npz'));socks=dict(np.load(O/'sockets16.npz'))
    detail={}
    from live22 import plain
    for k,seq in clips(plain(b)):
        if '/Stride' in k:continue
        for a,c in zip(seq,seq[1:]):
            if parent and (a.k!=c.k or c.i!=a.i+1 or a.k not in raw or a.i>=len(raw[a.k]) or (a.clip=='Run' and c.i>19)):continue
            for t in (.25,.50,.75):
                v=from_r16(q,a,c,t,raw,socks) if parent else interp(q,a,c,t)
                tag=a.label+'>'+c.label+'@'+str(t)
                detail[tag]=metrics(q,v,a,c,t)
    report=summaries(detail)
    import gzip
    name='source16' if parent else q.name
    save(Q/'logs'/('quarters-'+name+'.json'),report)
    with gzip.open(Q/'logs'/('quarters-'+name+'.json.gz'),'wt') as stream:json.dump(detail,stream)
    for k,r in report.items():print(name,k,r['n'],r['p95'],r['max'],r['at'],flush=True)
if __name__=='__main__':
    from cloth22 import install
    from controls22 import correct
    for n in sys.argv[1:]:
        q=actor(n);b=original(q)
        if n=='Vault':comparison(q,b,True)
        install(q);b=correct(q,unique(b))
        comparison(q,b)
