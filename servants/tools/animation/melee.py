"""Retarget sparse acting cues into metric body, hand and rigid socket tracks."""
from dataclasses import dataclass

import numpy as np
from scipy.spatial.transform import Rotation
import hands
from rig import rot,unit,align
from body_motion import Take
from melee_props import LENGTH,REAR,implement
from score_v1 import library


# Size and reach are always recovered from the actor's own rest frame.
# This layer is deliberately independent of the shared editable motion file.
PROFILES={
    'Vault':dict(elbow=.39,space=.0,reach=0.,roll=0.,chest=1.),
    'Combat':dict(elbow=.57,space=.042,reach=.038,roll=3.,chest=.89),
    'Metal':dict(elbow=.62,space=.048,reach=.042,roll=4.,chest=.84),
    'Leather':dict(elbow=.51,space=.027,reach=.028,roll=2.,chest=.93),
    'Jacket':dict(elbow=.47,space=.019,reach=.014,roll=1.5,chest=.96),
}


def normalized(v):
    return v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))


def dot(a,b):
    return np.sum(a*b,axis=-1)


def retract(q,j,target,reserve=.001):
    dx=target-q.p[j]
    reach=q.L[j]+q.L[j+1]-reserve
    minimum=np.sqrt(q.L[j]**2+q.L[j+1]**2+2*q.L[j]*q.L[j+1]*np.cos(2.53))
    n=np.linalg.norm(dx)
    return (np.clip(n,minimum,reach)-n)*unit(dx)


def raise_girdle(q,j,goal):
    """Revolve the clavicle from the thorax, never lengthen an arm."""
    delta=goal-q.p[j]
    sign=1 if j==5 else -1
    reach=max(0,np.linalg.norm(delta)-.416)
    sweep=sign*np.clip(53*delta[1],-15,32)*min(1,.45+reach*3)
    lift=-sign*np.clip((delta[2]+.34)*31,-6,26)
    q.d[j-1]=rot(0,lift,sweep)@q.d[1]
    q.chain(j-1,j)


def loose(q,j,wrist,profile,shape='rest',up=None):
    sign=1 if j==5 else -1
    raise_girdle(q,j,wrist)
    pole=q.p[j]+np.array([sign*profile['elbow']*.75,-.58,-.74])
    q.d[j-1]=rot(0,sign*profile['roll'],0)@q.d[j-1]
    q.chain(j-1,j)
    if getattr(q,'previous_elbow',None) is not None:
        prev=q.previous_elbow[j+1]
        pole+=.54*unit(prev-q.p[j])
    if j in getattr(q,'elbow_marks',{}):
        direction,gain=q.elbow_marks[j]
        pole=q.p[j]+direction
    q.limb(j,wrist,pole,np.eye(3))
    fore=unit(q.p[j+2]-q.p[j+1])
    lateral=align(unit(np.array([sign*.47,.14,-1.])),fore)@unit(np.array([1.,0,sign*.47]))
    if up is not None:
        lateral=np.cross(fore,up)
    q.mount(j,hands.frame(fore,lateral),shape)


@dataclass
class Target:
    j:int
    offset:np.ndarray
    pole:np.ndarray
    frame:np.ndarray
    shape:str


def shaft(q,j,base,axis,profile,previous,flip=False,avoid=False):
    """Choose roll, finger opposition and elbow branch on a cylinder.

    All candidates have the exact same shaft and handle radius. A hand can
    reorient about it, with wrist extension and forearm turn scored against
    the same actor's anatomy and previous key. No mesh enters this search.
    """
    sign=1 if j==5 else -1
    root=q.p[j]
    f=hands.frame(-axis[:,2],axis[:,0])
    if flip:f=f@rot(180)
    angles=np.radians(np.arange(-180,180,10))
    frames=f@Rotation.from_euler('z',angles[:,None]).as_matrix()
    shapes=['reverse','lift','wrap','fore','haft']
    spec=[hands.spec(q.name,sign,k) for k in shapes]
    bias=np.array([s[2] for s in spec])[:,None,None]
    offsets=np.einsum('rij,sj->sri',frames,[s[1] for s in spec])
    wrist=base-offsets
    delta=wrist-root
    a,b=q.L[j:j+2]
    n=np.linalg.norm(delta,axis=-1)
    dist=np.clip(n,np.sqrt(a*a+b*b+2*a*b*np.cos(2.51)),a+b-.002)
    u=normalized(delta)
    x=(a*a-b*b+dist*dist)/(2*dist)
    y=np.sqrt(np.maximum(0,a*a-x*x))
    d=np.array([sign*profile['elbow'],-.49,-.69])
    h=normalized(d-u*dot(u,d)[...,None])
    sweep=np.arange(-144,145,12) if avoid else np.arange(-72,73,18)
    tilt=np.radians(sweep)[:,None,None,None]
    tangent=np.cos(tilt)*h+np.sin(tilt)*np.cross(u,h)
    elbow=root+x[...,None]*u+y[...,None]*tangent
    fore=normalized((dist-x)[...,None]*u-y[...,None]*tangent)
    hand_dir=frames[:,:,1]*np.cos(bias)+frames[:,:,2]*np.sin(bias)
    bend=1-dot(fore,hand_dir)
    score=6.2*bend+264*np.maximum(0,bend-.116)**2+340*(n-dist)**2
    score+=.175*tilt[...,0]**2+.055*bias[...,0]**2
    score+=10*np.maximum(0,-sign*(elbow[...,0]-root[0])-.042)**2
    score+=1.6*np.maximum(0,elbow[...,2]-root[2])**2
    score+=14*np.maximum(0,sign*dot(fore,frames[:,:,0])-.21)**2
    if avoid:
        from torso_guard import penalty
        score+=penalty(q,elbow,wrist)
    if 'elbow_target' in profile:
        mark,gain=profile['elbow_target']
        score+=gain*np.sum((elbow-mark)**2,axis=-1)
    if 'cuff' in profile:
        # Keep the cylinder outside the tapered cuff. Test in world space,
        # then verify on the actual registered triangles after skinning.
        guide,limits=profile['cuff']
        for depth,radius in zip((0.,.04,.10,.17,.24),limits,strict=True):
            a=wrist-depth*fore-base
            normal=a-dot(a,axis[:,1])[...,None]*axis[:,1]
            distance=np.linalg.norm(normal,axis=-1)
            score+=6000*np.maximum(0.,radius-distance)**2
        score+=1.9*(3.-np.einsum('rij,ij->r',frames,guide))
        score+=50000.*(n-dist)**2
    if 'bounds' in profile:
        # Test the finite handle and the off-hand. A pole on the other
        # side of the shaft can bend the wrist correctly but cut a cuff.
        left,right,grip=profile['bounds']
        for depth,radius in zip((0.,.046,.112,.188,.264),(.076,.093,.104,.109,.11)):
            point=wrist-depth*fore
            a=point-base
            nearest=np.clip(dot(a,axis[:,1]),left,right)
            normal=a-nearest[...,None]*axis[:,1]
            distance=np.linalg.norm(normal,axis=-1)
            score+=9200*np.maximum(0.,radius-distance)**2
            if grip is not None:
                other=np.linalg.norm(point-grip,axis=-1)
                score+=2240*np.maximum(0.,radius+.051-other)**2
        from torso_guard import penalty
        gap={'Jacket':.052,'Combat':.036,'Leather':.02,'Vault':.018,'Metal':.016,'Peasant':.021,'T51b':.033}
        score+=penalty(q,elbow,wrist,extra=gap[q.name])
        # Stay on the carrying side of the elbow plane during extension.
        # Limit a sudden jump over the wrist when a loaded shaft rises.
        high=elbow[...,2]-.48*root[2]-.52*wrist[...,2]
        score+=58*np.maximum(0.,high-.016)**2
        if previous is not None:
            score+=11*np.sum((elbow-previous[j+1])**2,axis=-1)
        score+=6*np.maximum(0.,-sign*(elbow[...,0]-root[0])+.021)**2
    # Near neutral hanging, the radial side of the wrist points forward.
    score+=.29*(1-frames[:,0,0])+.12*(1-frames[:,1,2])
    if previous is not None:
        prev=previous[j+2]
        turns=frames[None]@Rotation.from_euler('x',np.pi/2+bias.reshape(-1,1)).as_matrix()[:,None]
        change=3-np.einsum('srij,ij->sr',turns,prev)
        score+=.4*change+1.42*np.maximum(0,change-1.31)**2
        score+=.5*np.sum((elbow-previous[j+1])**2,axis=-1)
    if profile.get('solutions'):
        # Return a diverse shortlist to the mesh contact and time solver.
        # The best projected wrist may still put the sleeve through a pack.
        seen=[]
        for index in score.ravel().argsort(kind='stable'):
            k,s,r=np.unravel_index(index,score.shape)
            if abs(n[s,r]-dist[s,r])>1.e-8:
                continue
            if any(c.shape==shapes[s] and abs(c.frame-frames[r]).max()<.09
                   and np.linalg.norm(c.pole-elbow[k,s,r])<.025 for c in seen):
                continue
            seen.append(Target(j,offsets[s,r],elbow[k,s,r],frames[r],shapes[s]))
            if len(seen)>=profile['solutions']:break
        return seen
    k,s,r=np.unravel_index(score.argmin(),score.shape)
    return Target(j,offsets[s,r],elbow[k,s,r],frames[r],shapes[s])


def pose_legs(q,row,i,profile,walk):
    if row.get('gait'):
        index=2*i if len(walk)==16 else i
        q.restore('free/Walk',index,*walk[index])
        q.stored=None
        q.done=False
        q.frames.clear()
        return
    x,y,drop,lean,turn,roll,look,pelvis=row['body'][i]
    q.body(x,y,drop,lean,turn*profile['chest'],roll,look,pelvis)
    q.d[3]=rot(look-lean*.44,roll*.4,turn*.22)
    legs=[]
    for j,(x,y,z,pitch,yaw) in zip((12,16),np.reshape(row['ankles'][i],(2,5))):
        turn=rot(pitch,0,yaw)
        xyz=np.array([x,q.home[j+2,1]+y,q.home[j+2,2]+z])
        # Keep a loaded toe from passing the floor during heel roll.
        depth=-float((q.support[j]@turn[2]).min())
        xyz[2]=max(depth,xyz[2])
        legs.append((j,xyz,turn))
    offset=0.
    for j,goal,_ in legs:
        delta=q.p[j]-goal
        limit=np.sqrt(max(.01,(q.L[j]+q.L[j+1]-.001)**2-delta[:2]@delta[:2]))
        offset=min(offset,limit-delta[2])
    q.p[:,2]+=offset
    for j,goal,f in legs:
        side=1 if j==12 else -1
        q.limb(j,goal,q.p[j]+[.29*side,1.,.01],f)


def make_frame(q,weapon,row,i,profile,walk,last):
    q.rest()
    q.previous_elbow=last
    pose_legs(q,row,i,profile,walk)
    q.elbow_marks={int(j):(np.array(m[:3]),m[3])
        for j,m in row.get('poles',{}).get(str(i),{}).items()}
    tip=np.array(row['implement'][i],float)
    hammer=weapon=='hammer'
    active=[9,5] if hammer else [5]
    empty=i in row.get('empty',[]) or weapon=='free'
    single=i in row.get('single',[])
    airborne=str(i) in row.get('flight',{})
    direction=rot(tip[3],0,tip[4])@rot(0,tip[5])
    if hammer and single:
        active=[9]
    approach=tip[:3].copy()
    approach[0]+=(-1 if hammer else 1)*profile['space']
    approach[1]+=profile['reach']*np.clip((approach[1]+.11)*2.6,0,1)
    fwd=direction[:,1]
    planted=i in row.get('rest_head',[])
    if planted:
        approach[2]=-float((implement(weapon)[0]@direction[2]).min())
    distance=.401
    if hammer:
        # The top hand slides down the haft on the power stroke.
        distance-=.105*max(0,min(1,(tip[1]-.32)*6))
        distance-=.04*max(0,min(1,(tip[2]-1.15)*5))
        if 'spacing' in row:distance=row['spacing'][i]
    if 'brace' in row and row['brace'][i]:
        distance=row['brace'][i]
        if weapon!='stick' or empty or airborne or not .14<distance<LENGTH[weapon]-.055:
            raise ValueError('Invalid support socket')
        active=[5,9]
    if airborne or empty:
        j=active[0]
        wrist=np.array(row['flight'][str(i)]) if airborne else approach
        kind='open' if airborne or i in (4,5) else 'wrap' if weapon=='free' and i<4 else 'rest'
        loose(q,j,wrist,profile,kind,[-1.,0.,0.] if airborne else None)
        socket=approach
    else:
        socket=approach.copy()
        offsets=[np.zeros(3),distance*fwd]
        for j,v in zip(active,offsets):
            raise_girdle(q,j,socket+v)
        def choose(j,v):
            style=profile
            if row.get('clearance'):
                through=float(v@fwd)
                if 'choke' in row:through+=row['choke'][i]
                other=socket+offsets[1-active.index(j)] if len(active)==2 else None
                limits=(-REAR[weapon]-through,LENGTH[weapon]-through,other)
                style=dict(profile,bounds=limits)
                if j in q.elbow_marks:
                    direction_local,gain=q.elbow_marks[j]
                    style['elbow_target']=(q.p[j]+direction_local,gain)
            return shaft(q,j,socket+v,direction,style,last,hammer and j==5,row.get('avoid',False))
        for _ in range(2):
            choices=[choose(j,v) for j,v in zip(active,offsets)]
            # Project the same rigid handle onto both annular reach volumes.
            for _ in range(14):
                for pose,v in zip(choices,offsets):
                    adjust=retract(q,pose.j,socket+v-pose.offset,.002)
                    if planted:adjust[2]=0
                    socket+=adjust
        for pose,v in zip(choices,offsets):
            got=q.grasp(pose.j,socket+v,pose.frame,pose.shape,pose.pole)
            if pose.j==5:
                q.notes['grip']=socket+v
                if profile.get('report_contact'):q.notes['palm_contact']=got
            else:q.notes.update(mount=socket+v,support=got)
    if len(active)==1:
        j=5 if hammer else 9
        if row.get('gait'):
            wrist=q.p[j+2].copy()
            if row.get('clearance') and q.name=='Jacket':
                wrist[0]+=.06 if j==5 else -.06
        else:
            wrist=np.array(row['other'][i])+[profile['space']*(1 if hammer else -1),0,0]
        loose(q,j,wrist,profile)
    if not empty:
        anchor=socket
        if 'choke' in row:
            if not hammer or row['choke'][i]+distance>.626:raise ValueError('Hand past usable grip')
            anchor=socket-fwd*row['choke'][i]
        q.prop=(weapon,anchor,direction)
        q.notes.update(tip=anchor+fwd*LENGTH[weapon],butt=anchor-fwd*REAR[weapon])
    q.tag=weapon+'-take-'+str(i)
    q.settle()
    # Restore the registered, already grounded walk from the hips down.
    if row.get('gait'):
        frame=walk.pose[2*i if len(walk)==16 else i]
        q.p[12:]=frame[12:,:3,3]
        q.d[12:]=frame[12:,:3,:3]@q.zero[12:,:3,:3].transpose(0,2,1)
    previous={j+2:q.d[j+2].copy() for j in (5,9)}
    previous.update({j+1:q.p[j+1].copy() for j in (5,9)})
    return previous,np.linalg.norm(approach-socket)


def record(q,row,index,correction):
    floor=float(q.skin()[:,2].min())
    # One solve for sole contact. The renderer receives the grounded matrix.
    shift=np.array([0.,0.,-floor])
    pose=q.matrices()
    pose[:,:3,3]+=shift
    points={k:(v+shift).tolist() for k,v in q.notes.items()}
    if q.prop:
        w,p,f=q.prop
        prop=[*(p+shift).tolist(),*f.ravel().tolist()]
    else:
        prop=None
    ev=row['events'].get(index,row['events'].get(str(index)))
    return pose,dict(hands=[q.shapes[5],q.shapes[9]],points=points,prop=prop,
                     elevation=22.5,ms=row['ms'][index],event=ev,
                     sole_lift_m=-floor,ik_adjust_m=float(correction))


def generate(q,tracks,key,row,profile):
    for field in ('implement','ankles','body','other'):
        if len(row[field])!=len(row['ms']):
            raise ValueError(key+' timing does not cover '+field)
    if any(int(i)>=len(row['ms']) for i in row['events']):
        raise ValueError(key+' event outside the take')
    if not hasattr(q,'support'):
        q.rest()
        neutral=q.skin()
        q.support={j:neutral[q.w[:,j+2:j+4].sum(1)>.65]-q.home[j+2] for j in [12,16]}
    samples=[]
    memo=[]
    last=None
    for i in range(len(row['ms'])):
        weapon=key.split('/')[0]
        if i in row.get('arrive',[]):last=None
        last,adjust=make_frame(q,weapon,row,i,profile,tracks['free/Walk'],last)
        pose,info=record(q,row,i,adjust)
        samples.append(pose)
        memo.append(info)
    label='A01 hammer v7' if row.get('avoid') else 'A01 melee v4'
    take=Take(np.stack(samples),memo,'A01 melee v9' if row.get('clearance') else label)
    distribute_twist(q,take)
    if key=='knife/Idle':toss(take)
    return take


def compose(q,tracks,keys=None,score=None,profile=None):
    score=library() if score is None else score
    if profile is None:profile=PROFILES[q.name]
    return {k:generate(q,tracks,k,score[k],profile) for k in (keys or score)}


def distribute_twist(q,take,joints=(5,6,7,9,10,11)):
    """Minimize adjacent axial discontinuities without moving joint centres.

    Discrete exact minimization over each bone strip, with a bounded prior
    and a fixed grip frame. The sleeve can turn around its own bone only.
    """
    p=take.pose
    n=len(p)
    if n<3:
        return
    for j in joints:
        hand=j in (7,11)
        if hand:
            long=p[:,j,:3,3]-p[:,j-1,:3,3]
            key='grip' if j==7 else 'mount'
            locked=np.array([key in r['points'] for r in take.meta])
        else:
            long=p[:,j+1,:3,3]-p[:,j,:3,3]
            locked=np.zeros(n,dtype=bool)
        locked[[0,-1]]=True
        limit=48 if hand else 42 if j in (6,10) else 24
        offsets=np.deg2rad(np.arange(-limit,limit+1,3))
        candidates=Rotation.from_rotvec((normalized(long)[:,None,:]*offsets[None,:,None]).reshape(-1,3)).as_matrix()
        choices=candidates.reshape(n,-1,3,3)@p[:,None,j,:3,:3]
        prior=(.58 if hand else 1.1)*offsets**2
        penalty=np.tile(prior,(n,1))
        penalty[locked[:,None] & (offsets[None,:]!=0)]=np.inf
        cost=penalty[0].copy()
        origin=[]
        for i in range(1,n):
            cos=(np.einsum('rij,sij->rs',choices[i-1],choices[i])-1)*.5
            angle=np.arccos(cos.clip(-1,1))
            edge=angle**2+3.8*np.maximum(0,angle-1.32)**2
            search=cost[:,None]+edge
            cost=search.min(0)+penalty[i]
            origin.append(search.argmin(0))
        idx=int(cost.argmin())
        for i in range(n-1,-1,-1):
            p[i,j,:3,:3]=choices[i,idx]
            if offsets[idx]:
                take.meta[i].setdefault('twist_deg',{})[q.names[j]]=round(np.degrees(offsets[idx]),2)
            if i:
                idx=origin[i-1][idx]


def toss(take):
    """A free rotating solid has ballistic centre-of-mass travel.

    The centre is an authored balance point, 59 mm forward of the socket.
    Start and end are the two held frames. Never correct any actor point.
    """
    left,right=3,7
    start,end=[take.meta[k]['prop'] for k in (left,right)]
    center=np.array([0.,.059,0.])
    a,b=[np.array(p[:3])+np.reshape(p[3:],(3,3))@center for p in (start,end)]
    elapsed=np.cumsum([0]+[r['ms'] for r in take.meta])/1000
    total=elapsed[right]-elapsed[left]
    for i in range(left+1,right):
        t=elapsed[i]-elapsed[left]
        u=t/total
        p=take.meta[i]['prop']
        f=np.reshape(p[3:],(3,3))
        desired=a+(b-a)*u+[0.,0.,4.905*t*(total-t)]
        correction=desired-f@center-p[:3]
        p[:3]=(desired-f@center).tolist()
        for k in ['tip','butt']:
            take.meta[i]['points'][k]=(take.meta[i]['points'][k]+correction).tolist()
