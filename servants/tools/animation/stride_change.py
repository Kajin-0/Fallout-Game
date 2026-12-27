"""Inferred launch, braking and guard transitions.

The endpoint poses are the accepted skeletal controls. All travel is in
the exported keys. The transparent preview contains no gameplay root
motion, AP or step dispatch. Reuse through a separate playback binding.
"""
from argparse import ArgumentParser
from pathlib import Path
from time import monotonic

import numpy as np
from scipy.spatial.transform import Rotation

from gestures import expose,collect
from rig import align,rot,unit
from tracks import LockedRig,SCHEMA,PARENTS,create,load_takes,revision,save_master


def cues():
    # Sole intervals are inclusive. The other leg must be supporting a
    # swing. The first run step matches phase one (key 02) of runPose.
    return dict(schema=SCHEMA,actions={
      'free/WalkStart':dict(move='Walk',from_idle=True,anchor=7,travel=.405,
            stride=[0,.006,.021,.05,.087,.13,.181,.238,.3,.366,.435,.513,.604,.707,.84,1],
            pose=[0,.02,.05,.1,.16,.24,.34,.45,.56,.66,.75,.83,.9,.95,.985,1],
            window=[[2,9],[10,15]],air=[.094,.052],
            shift=[0,-.024,-.061,-.107,-.143,-.164,-.159,-.123,-.085,-.041,
                   -.002,.034,.046,.034,.016,0],
            sink=[0,.01,.026,.04,.043,.035,.025,.028,.034,.046,.052,.039,.023,.012,.006,0],
            ms=[40,40,39,39,38,38,37,36,35,34,33,32,31,30,28,40]),
      'free/WalkStop':dict(move='Walk',from_idle=False,anchor=6,travel=.474,
            stride=[0,.183,.334,.464,.575,.673,.754,.824,.879,.924,.956,.98,.993,.999,1],
            pose=[0,.096,.21,.334,.46,.57,.67,.747,.81,.86,.91,.95,.98,.994,1],
            window=[[7,13],[0,6]],air=[.075,.115],
            shift=[0,.02,.04,.054,.051,.036,.005,-.055,-.087,-.123,-.141,-.118,-.068,-.025,0],
            sink=[0,.012,.023,.025,.021,.024,.039,.044,.032,.024,.014,.018,.03,.016,0],
            ms=[38,38,38,38,39,39,40,41,42,42,44,46,46,52,93]),
      'free/RunStart':dict(move='Run',from_idle=True,anchor=2,travel=.808,
            stride=[0,.005,.019,.04,.073,.117,.171,.237,.321,.421,.539,.675,.828,1],
            pose=[0,.016,.054,.115,.21,.321,.46,.587,.692,.781,.86,.936,.986,1],
            window=[[2,9],[9,13]],air=[.185,.06],
            shift=[0,-.025,-.068,-.116,-.144,-.166,-.161,-.132,-.092,-.042,-.016,-.004,0,0],
            sink=[0,.032,.072,.108,.128,.114,.098,.096,.099,.123,.11,.077,.029,0],
            ms=[48,47,46,45,44,43,42,41,40,39,38,37,36,34]),
      'free/RunStop':dict(move='Run',from_idle=False,anchor=18,travel=.72,
            stride=[0,.18,.34,.481,.6,.699,.78,.848,.901,.944,.974,.991,.999,1],
            pose=[0,.12,.252,.39,.526,.65,.74,.81,.87,.919,.957,.98,.995,1],
            window=[[6,12],[0,6]],air=[.136,.089],
            shift=[0,.013,.032,.041,.021,-.017,-.069,-.116,-.152,-.162,-.13,-.071,-.023,0],
            sink=[0,.02,.038,.047,.049,.058,.075,.073,.05,.031,.018,.023,.012,0],
            ms=[34,35,36,37,38,39,40,42,44,45,46,48,50,112])})


def mix(a,b,u):return a*(1-u)+b*u


def arc(a,b,u):
    if u==0:return a.copy()
    if u==1:return b.copy()
    delta=Rotation.from_matrix(b@np.linalg.inv(a))
    return Rotation.from_rotvec(delta.as_rotvec()*u).as_matrix()@a


def ease(u):return u*u*(3-2*u)


def link(a,b,u):
    # Local rotations, unchanged branch lengths. Interpolate any small
    # pre-existing bind residuals in the parent frame at the same phase.
    parents=np.maximum(0,PARENTS)
    def local(frame):
        g=frame[:,:3,:3]
        parent=g[parents].copy()
        parent[0]=np.eye(3)
        # Historical exported bone bases are rounded. A transpose would
        # accumulate their residual shear through the whole chain.
        rel=np.linalg.inv(parent)
        p=frame[:,:3,3]
        return rel@g,np.einsum('nij,nj->ni',rel,p-p[parents])
    first,p=local(a)
    last,q=local(b)
    angles=arc(first,last,u)
    v=mix(p,q,u)
    m=a.copy()
    m[0,:3,:3]=angles[0]
    m[0,:3,3]=mix(a[0,:3,3],b[0,:3,3],u)
    for j in range(1,len(m)):
        before=m[parents[j]]
        m[j,:3,3]=before[:3,3]+before[:3,:3]@v[j]
        m[j,:3,:3]=before[:3,:3]@angles[j]
    return m


def bent(m,j,target,foot,local_toe):
    chain=m[j:j+4,:3,3]
    hip,knee,ankle,toe=chain.copy()
    first=knee-hip
    last=ankle-knee
    span=target-hip
    a,b,l=map(np.linalg.norm,(first,last,span))
    if l>a+b or l<abs(a-b):raise ValueError('Lost ankle')
    plane=align(ankle-hip,span)@first
    n=unit(span)
    normal=unit(plane-n*(plane@n))
    x=(a*a-b*b+l*l)/(2*l)
    mid=hip+n*x+normal*np.sqrt(max(0.,a*a-x*x))
    m[j,:3,:3]=align(first,mid-hip)@m[j,:3,:3]
    m[j+1,:3,:3]=align(last,target-mid)@m[j+1,:3,:3]
    m[j+2:j+4,:3,:3]=foot
    chain[1:]=[mid,target,target+foot[0]@local_toe]


def plan_foot(a,b,row,j,i):
    no=0 if j==12 else 1
    start,end=row['window'][no]
    t=float(np.clip((i-start)/(end-start),0,1))
    factor=ease(t)
    air=4*t*(1-t)
    x=j+2
    p=mix(a[x,:3,3],b[x,:3,3],factor)
    if no==1 and row['from_idle'] and row['move']=='Run':
        # The trailing heel rises beneath the hips, along the ground at first.
        p[2]=mix(a[x,2,3],b[x,2,3],t**1.58)
    p[2]+=row['air'][no]*air
    p[0]+=(1 if j==12 else -1)*.026*air
    step=arc(a[x:x+2,:3,:3],b[x:x+2,:3,:3],factor)
    if start>0 and end<len(row['ms'])-1:step=rot(x=air*(24*t-15))@step
    def tip(m):return np.linalg.solve(m[x,:3,:3],m[x+1,:3,3]-m[x,:3,3])
    toe=mix(tip(a),tip(b),factor)
    return p,step,toe


def gait(q,bank,row,profile):
    idle=bank['free/Idle'][0]
    passage=bank['free/'+row['move']][row['anchor']]
    start,finish=(idle,passage) if row['from_idle'] else (passage,idle)
    a=start[0].astype('d')
    b=finish[0].astype('d')
    n=len(row['ms'])
    b[:,:3,3]+=np.array([0.,row['travel'],0.])
    samples=[]
    for i,(ms,u,path) in enumerate(zip(row['ms'],row['pose'],row['stride'],strict=True)):
        m=link(a,b,u)
        m[:,:3,3]+=[row['shift'][i]*profile['shift'],(path-u)*row['travel'],-row['sink'][i]]
        feet={j:plan_foot(a,b,row,j,i) for j in (12,16)}
        drop=0.
        for j,(p,foot,toe) in feet.items():
            l=np.linalg.norm(np.diff(m[j:j+3,:3,3],axis=0),axis=1).sum()-.0009
            delta=m[j,:3,3]-p
            room=l*l-delta[:2]@delta[:2]
            if room<=0:raise ValueError('Sweep exceeds hip reach')
            drop=min(drop,np.sqrt(room)-delta[2])
        m[:,2,3]+=drop
        for j,goal in feet.items():bent(m,j,*goal)
        if i in (0,n-1):
            target=a if i==0 else b
            if np.max(abs(m-target))>1.e-5:raise ValueError(('Endpoint drift',i,np.max(abs(m-target))))
            m=target
        phase=i/(n-1)
        if 'lead' in row and i not in (0,n-1):
            # Send the sternum ahead of the hips before push-off. In
            # braking the hips lead. The planted foot frame is independent.
            wave=ease(max(0.,1.-abs((phase-.46)/.49)))
            tip=row['lead']*wave
            yaw=row['wind']*wave
            correction=rot(x=-tip,z=yaw)
            c=m[1,:3,3].copy()
            m[2:12,:3,3]=(m[2:12,:3,3]-c)@correction.T+c
            m[1:12,:3,:3]=correction@m[1:12,:3,:3]
            # Keep the eyes travelling forward with a rigidly transported
            # head. This is an orientation of the complete head attachment.
            m[3,:3,:3]=rot(x=tip*.68,z=-yaw*.9)@m[3,:3,:3]
            for j,sign in [(5,1),(9,-1)]:
                gain=row['arm']*wave
                pivot=m[j,:3,3].copy()
                turn=rot(x=-gain*sign+tip*.43)
                m[j:j+3,:3,3]=(m[j:j+3,:3,3]-pivot)@turn.T+pivot
                m[j:j+3,:3,:3]=turn@m[j:j+3,:3,:3]
                pivot=m[j+1,:3,3].copy()
                turn=rot(x=abs(gain)*.66)
                m[j+1:j+3,:3,3]=(m[j+1:j+3,:3,3]-pivot)@turn.T+pivot
                m[j+1:j+3,:3,:3]=turn@m[j+1:j+3,:3,:3]
        for j,side in [(5,1),(9,-1)]:
            center=.425 if side==1 else .748 if row['from_idle'] else .215
            radius=.42 if side==1 else .34
            gate=ease(max(0.,1-abs(phase-center)/radius))
            if i==0 or i==n-1:continue
            gain=row.get('open',profile['open'])[int(side<0)]
            turn=rot(y=-side*gain*gate)
            pivot=m[j,:3,3].copy()
            m[j:j+3,:3,3]=(m[j:j+3,:3,3]-pivot)@turn.T+pivot
            m[j:j+3,:3,:3]=turn@m[j:j+3,:3,:3]
        q.restore('free/Idle',i,m,(start if u<.5 else finish)[1])
        planted=[side for side,(l,h) in zip('RL',row['window']) if
                 i<=l and l>0 or i>=h and h<n-1]
        if not planted:raise ValueError('No load-bearing leg')
        events={0:'load' if row['from_idle'] else 'catch',
                row['window'][0][1]:'right plant',row['window'][1][1]:'left plant',
                n-1:'stride' if row['from_idle'] else 'rest'}
        for j in (5,9):q.notes['elbow'+str(j)]=q.p[j+1].copy()
        m,r=expose(q,ms,events.get(i),ground=True)
        r.update(plant=planted,travel_m=path*row['travel'],reach_drop_m=drop)
        if i in (0,n-1):
            r.update(seam_z_m=float(abs(r['ground'])),source_pose=['free/Idle',0] if
                row['from_idle']==(i==0) else ['free/'+row['move'],row['anchor']])
        samples.append((m,r))
    return collect(samples,'Inferred '+('launch' if row['from_idle'] else 'braking')+
        ' linked to '+row['move']+' key '+str(row['anchor'])+'. The pose contains travel.')


def build(masters,stage,actor):
    start=monotonic()
    bank=load_takes(masters/'collection-4'/actor)
    q=LockedRig(masters,actor)
    edits=masters/('edits-'+stage)
    score=create(edits/'locomotion.json',cues())
    profile=create(edits/'profiles'/(actor+'.json'),dict(schema=SCHEMA,actor=actor,shift=1.,
           open={'Vault':[8.,4.],'Combat':[9.,4.],'Metal':[12.,7.],
                 'Jacket':[11.,8.],'Leather':[10.,8.]}[actor],
           overrides={},dependencies={k:revision(bank[k]) for k in ['free/Idle','free/Walk','free/Run']}))
    if (profile['actor']!=actor or profile['schema']!=SCHEMA or score['schema']!=SCHEMA or
            any(revision(bank[k])!=v for k,v in profile['dependencies'].items())):
        raise ValueError('Unexpected base or actor profile')
    takes={}
    for key,row in score['actions'].items():
        patch=profile['overrides'].get(key,{})
        if not set(patch)<={'shift','air','sink','open'}:raise ValueError('Unsupported edit')
        takes[key]=gait(q,bank,{**row,**patch},profile)
    folder=masters/stage/actor
    folder.mkdir(exist_ok=True,parents=True)
    save_master(q,folder,{},takes,profile,takes,{},start)


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('masters',type=Path)
    p.add_argument('stage')
    p.add_argument('actors',nargs='+')
    opt=p.parse_args()
    for name in opt.actors:build(opt.masters,opt.stage,name)
