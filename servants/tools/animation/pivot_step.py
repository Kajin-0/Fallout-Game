"""Planted sixty-degree reorientation from an accepted stationary pose.

The two soles move in succession. Yaw is local to the action. A consumer
must switch heading only once, at the final, precisely rotated pose. These
clips are for review and never run in the gameplay direction controller.
"""
import argparse
from pathlib import Path
from time import monotonic
import numpy as np

from gestures import collect,expose
from body_motion import Take
from rig import align,rot,unit
from tracks import LockedRig,load_takes,SCHEMA,create,save_master,revision

HOLDS={'free':'Idle','pistol':'Idle','huntingRifle':'Idle','smg10':'Idle','spear':'Ready'}
PROFILES={'Vault':(1.,1.),'Combat':(.92,.92),'Metal':(.86,.87),
          'Leather':(.95,.95),'Jacket':(.94,.92)}


def score():
    return dict(schema=SCHEMA,
        # Weight shift and rotational lead, in the actor's sagittal axes.
        ms=[51,48,45,43,44,48,54,46,44,43,49,54,73],
        hip=[0,1,5,13,23,30,35,41,48,55,59,60,60],
        chest=[0,5,13,25,36,44,50,54,58,61,61,60,60],
        gaze=[0,12,28,43,54,60,62,62,61,60,60,60,60],
        shift=[0,.059,.124,.14,.096,.038,-.045,-.116,-.135,-.098,-.047,-.013,0],
        lower=[0,.022,.038,.023,.028,.05,.048,.022,.017,.029,.02,.004,0],
        lean=[0,1,3,4,3,2,2,3,4,3,2,1,0],
        swing=[0,-1.,-4.,-8.,-9.,-6.,-1.,4.,8.,7.,4.,1.,0],
        fold=[0,1.,3.,5.,6.,4.,3.,4.,6.,6.,4.,1.,0],
        lead=[0,0,9,31,52,60,60,60,60,60,60,60,60],
        follow=[0,0,0,0,0,0,0,5,22,45,60,60,60],
        # A small inward track clears the turn without swinging the leg wide.
        lift=[0,.062,.113,.074,0],pitch=[0,-13,-10,8,0],
        events={'1':'load','2':'first lift','5':'plant','7':'second lift','10':'set','12':'ready'})


def goal(base,index,side,hand,i,cue):
    first=hand==side
    angle=cue['lead' if first else 'follow'][i]*side
    r=rot(z=angle)
    v=r@base[index+2,:3,3]
    flight=i-(1 if first else 6)
    airborne=0<flight<4
    if airborne:
        height=cue['lift'][flight]
        v+=r@[hand*height*.37,0.,height]
        r=r@rot(cue['pitch'][flight])
    return v,r,not airborne


def leg(frame,base,j,end,foot,hip):
    # Interpolate in the knee plane from its own rest pose. At both
    # endpoints the original orientations are restored exactly.
    p=frame[:,:3,3]
    b=base[:,:3,3]
    a,l=np.linalg.norm(np.diff(b[j:j+3],axis=0),axis=1)
    lower=end-p[j]
    distance=np.linalg.norm(lower)
    if not abs(a-l)<distance<a+l:raise ValueError('Planted foot out of reach')
    u=lower/distance
    x=(a*a-l*l+distance*distance)/(2*distance)
    v=b[j+2]-b[j]
    plane=align(hip@v,lower)@hip@(b[j+1]-b[j])
    pole=plane-u*(plane@u)
    if np.linalg.norm(pole)<1.e-6:raise ValueError('Ambiguous knee')
    p[j+1]=p[j]+u*x+unit(pole)*np.sqrt(max(0.,a*a-x*x))
    p[j+2]=end
    p[j+3]=end+foot@(b[j+3]-b[j+2])
    for k in [j,j+1]:
        turn=align(hip@(b[k+1]-b[k]),p[k+1]-p[k])@hip
        frame[k,:3,:3]=turn@base[k,:3,:3]
    frame[j+2:j+4,:3,:3]=foot@base[j+2:j+4,:3,:3]


def place(base,side,i,cue,profile):
    angle=side*cue['hip'][i]
    hip=rot(z=angle)
    trunk=angle+profile['wind']*(side*cue['chest'][i]-angle)
    upper=rot(-cue['lean'][i],0,trunk)
    head=rot(z=side*cue['gaze'][i])
    delta=hip@[side*cue['shift'][i]*profile['transfer'],0.,-cue['lower'][i]]
    m=base.copy()
    p=m[:,:3,3]
    b=base[:,:3,3]
    p[:]=b@hip.T+delta
    m[:,:3,:3]=hip@base[:,:3,:3]
    anchor=p[1].copy()
    p[2:12]=anchor+(b[2:12]-b[1])@upper.T
    m[1:12,:3,:3]=upper@base[1:12,:3,:3]
    m[3,:3,:3]=head@base[3,:3,:3]
    soles={j:goal(base,j,side,sign,i,cue) for j,sign in ((12,-1),(16,1))}
    drop=0.
    for j,(v,r,locked) in soles.items():
        length=np.linalg.norm(np.diff(b[j:j+3],axis=0),axis=1).sum()-.001
        offset=p[j]-v
        room=length**2-offset[:2]@offset[:2]
        if room<=0:raise ValueError('Stance too wide')
        drop=min(drop,np.sqrt(room)-offset[2])
    p[:,2]+=drop
    for j,(v,r,locked) in soles.items():leg(m,base,j,v,r,hip)
    return m,soles,upper,drop


def pivot(q,hold,k,side,cue,profile):
    base,memo=hold[0]
    base=base.astype('d')
    labels={12:'R',16:'L'}
    out=[]
    for i,ms in enumerate(cue['ms']):
        frame,soles,upper,drop=place(base,side,i,cue,profile)
        # Give the thigh room to pass a low one-handed carry. Rotate the
        # entire chain about the shoulder so the rigid firearm cannot slip.
        clear=profile.get('clear',0.)
        if clear and k.split('/')[0] not in ('pistol','smg10','spear'):
            raise ValueError('Cannot lift a supported firearm with one hand')
        fade=[0,.46,.91,1.,.94,.81,.8,.93,1.,.96,.72,.32,0.][i]
        arm=upper@rot(y=-clear*fade)@upper.T
        anchor=frame[5,:3,3].copy()
        def lift(v):return arm@(v-anchor)+anchor
        if clear:
            frame[5:8,:3,3]=(frame[5:8,:3,3]-anchor)@arm.T+anchor
            frame[5:8,:3,:3]=arm@frame[5:8,:3,:3]
        off=profile.get('other',0.)
        if off and 'mount' in memo.get('points',{}):raise ValueError('Do not break a mounted grip')
        left=upper@rot(y=off*fade)@upper.T
        rest=frame[9,:3,3].copy()
        if off:
            frame[9:12,:3,3]=(frame[9:12,:3,3]-rest)@left.T+rest
            frame[9:12,:3,:3]=left@frame[9:12,:3,:3]
        if k=='free/Idle' and 'swing' in cue:
            # Let the hands trail the chest while the weight changes feet.
            # The opposite elbow folds, the two feet stay in their own solve.
            for j,sign in [(5,1),(9,-1)]:
                swing=sign*side*cue['swing'][i]*profile['wind']
                spread=-sign*fade*4.5
                for bone,x,y in ((j,swing,spread),(j+1,cue['fold'][i]*(1+sign*side*.18),0)):
                    swivel=upper@rot(x,y,0)@upper.T
                    v=frame[bone,:3,3].copy()
                    part=frame[bone:j+3]
                    part[:,:3,3]=(part[:,:3,3]-v)@swivel.T+v
                    part[:,:3,:3]=swivel@part[:,:3,:3]
        q.restore(k,i,frame,memo)
        def point(x):return frame[1,:3,3]+upper@(x-base[1,:3,3])
        if q.prop is not None:
            name,p,r=q.prop
            q.prop=(name,lift(point(p)),arm@upper@r)
        q.notes={name:point(np.asarray(v)) for name,v in memo.get('points',{}).items()
                 if name.startswith(('elbow','palm','thumb')) or name in q.notes}
        if k=='free/Idle':
            for j in (5,9):q.notes['elbow'+str(j)]=q.p[j+1].copy()
        if clear:
            for name in ('elbow5','palm5','thumb5','muzzle','butt','grip'):
                if name in q.notes:q.notes[name]=lift(q.notes[name])
        if off:
            for name in ('elbow9','palm9','thumb9'):
                if name in q.notes:q.notes[name]=left@(q.notes[name]-rest)+rest
        frame,row=expose(q,ms,cue['events'].get(str(i)),ground=True)
        row['plant']=[labels[j] for j,(_,_,locked) in soles.items() if locked]
        row['yaw']=side*cue['hip'][i]
        row['height_adjust_m']=float(drop)
        out.append((frame,row))
    for j,angle in ((0,0),(-1,60*side)):
        expected=rot(z=angle)
        m=out[j][0]
        if (abs(m[:,:3,:3]-expected@base[:,:3,:3]).max()>1.e-6 or
                abs(m[:,:2,3]-(expected@base[:,:3,3].T).T[:,:2]).max()>1.e-6):
            raise ValueError('Heading seam '+k)
        out[j][1]['seam_z_m']=float(abs(m[:,2,3]-base[:,2,3]).max())
    return collect(out,'A01 inferred two-step from '+k+' at key 0')


def solve(masters,stage,actor,families):
    start=monotonic()
    q=LockedRig(masters,actor)
    bank=load_takes(masters/'collection-4'/actor)
    # Reuse the vetted wrist arcs. Only the arm and finger poses may
    # differ from the standing control at either end of a turn.
    draw=load_takes(masters/'draw-v4'/actor)
    corrections={'huntingRifle/Idle':(draw['huntingRifle/Draw'],-1),
                 'spear/Ready':(bank['spear/Idle'],0)}
    for label,(t,i) in corrections.items():
        m,r=bank[label][0]
        v,h=t[i]
        fixed=list(range(5))+list(range(8,20))
        if r['prop']!=h['prop'] or np.max(abs(v[fixed]-m[fixed]))>1.e-6:
            raise ValueError('The fitted end has changed '+label)
        bank[label]=Take(v[None].copy(),[h],t.source)
    edits=masters/('edits-'+stage)
    cue=create(edits/'pivot.json',score())
    transfer,wind=PROFILES[actor]
    profile=create(edits/'profiles'/(actor+'.json'),dict(schema=SCHEMA,actor=actor,
              transfer=transfer,wind=wind,overrides={
                  k+'/'+d:dict(clear=value,other=4. if actor=='Leather' and k=='spear' else 0.)
                  for k,value in [('pistol',9.),('smg10',7.),('spear',8.)]
                  for d in ('TurnLeft','TurnRight')}))
    if cue['schema']!=SCHEMA or profile['actor']!=actor or profile['schema']!=SCHEMA:
        raise ValueError('Mismatched turn profile')
    holds=create(edits/'holds'/(actor+'.json'),{f:revision(bank[f+'/'+p]) for f,p in HOLDS.items()})
    tracks={}
    for family in families:
        src=family+'/'+HOLDS[family]
        if holds[family]!=revision(bank[src]):raise ValueError('Review new stance before rebuilding '+src)
        for side,suffix in ((1,'TurnLeft'),(-1,'TurnRight')):
            key=family+'/'+suffix
            custom=profile['overrides'].get(key,{})
            if not set(custom)<={'wind','transfer','clear','other'}:raise ValueError('Unknown actor override')
            take=pivot(q,bank[src],src,side,cue,{**profile,**custom})
            tracks[key]=take
    folder=masters/stage/actor
    folder.mkdir(exist_ok=True,parents=True)
    save_master(q,folder,{},tracks,profile,tracks,{},start)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('masters',type=Path)
    p.add_argument('stage')
    p.add_argument('actors',nargs='+')
    p.add_argument('--families',nargs='+',choices=list(HOLDS),default=list(HOLDS))
    opt=p.parse_args()
    for actor in opt.actors:solve(opt.masters,opt.stage,actor,opt.families)
