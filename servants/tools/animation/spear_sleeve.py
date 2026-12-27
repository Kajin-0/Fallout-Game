"""Replay selected upper limb cues. Keep both endpoints, grip and frame clock invariant."""
from copy import deepcopy
import numpy as np

from body_motion import Take
from rig import align,unit
import hands


KEYS=('spear/Thrust','spear/Low','spear/Near')


def settle_arm(q,take,index,j):
    q.done=False
    q.settle()
    take.pose[index,j:j+3]=q.matrices()[j:j+3]
    row=take.meta[index]
    tag='A' if j==5 else 'B'
    row['hands'][0 if j==5 else 1]=q.shapes[j]
    points=row['points']
    points['hand'+tag]=q.p[j+2].tolist()
    for key in ('elbow','palm','thumb'):
        k=key+str(j)
        points[k]=q.notes[k].tolist()


def counter(q,take,k,i):
    # The inherited left elbow rolls through the wrist plane at full
    # extension. Transport the adjacent elbow poles in shoulder space.
    q.restore(k,i,*take[i])
    q.stored=None
    prev,following=take.pose[[i-1,i+1],:,:3,3]
    delta=.5*((prev[10]-prev[9])+(following[10]-following[9]))
    target=q.p[11].copy()
    pole=q.p[9]+delta+[-.073,-.037,.0]
    q.limb(9,target,pole,np.eye(3))
    fore=unit(q.p[11]-q.p[10])
    lateral=align(unit(np.array([-.47,.14,-1.])),fore)@unit(np.array([1.,0.,-.47]))
    q.mount(9,hands.frame(fore,lateral),q.shapes[9])
    settle_arm(q,take,i,9)


def configure(q,seq,k,i,opts):
    q.restore(k,i,*seq[i])
    q.stored=None
    if opts:
        frame=np.asarray(opts['frame'],dtype='d')
        if (not np.isfinite(frame).all() or abs(np.linalg.det(frame)-1.)>1e-5
                or np.max(abs(frame.T@frame-np.eye(3)))>1e-5):
            raise ValueError('Invalid hand frame')
        goal=q.notes['grip'].copy()
        err=q.grasp(5,goal,np.array(opts['frame']),opts['shape'],np.array(opts['pole']))-goal
        assert abs(err).max()<1.e-6
        settle_arm(q,seq,i,5)
    q.restore(k,i,*seq[i])


def clone(t):
    return Take(t.pose.copy(),deepcopy(t.meta),t.source)


def replay(q,old,k,score):
    if not k.startswith('spear/') or len(score['right'])!=len(old):
        raise ValueError('Cue sheet does not match this take')
    if score['left'] and (k not in KEYS or q.name!='Combat'):
        raise ValueError('Counterarm cue is specific to the Combat rig')
    t=clone(old)
    t.source+=' + A01 spear reach'
    for i,opts in enumerate(score['right']):
        if opts:configure(q,t,k,i,opts)
    if score['left']:counter(q,t,k,3)
    unchanged=[0,1,2,3,4,8,*range(12,20)]
    assert np.array_equal(old.pose[:,unchanged],t.pose[:,unchanged])
    for i,row in enumerate(t.meta):
        assert old.meta[i]['prop']==row['prop']
        for point in ('grip','tip','butt','head'):
            assert old.meta[i]['points'].get(point)==row['points'].get(point)
    return t
