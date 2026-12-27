"""One-hand carry, magazine removal, toss and insertion from original block 67."""
import numpy as np

from arms import attach,hold
from rig import rot
from gestures import expose,collect,transport,finish
from components import CENTER,parts
from melee import raise_girdle,loose,distribute_twist
from score_v1 import curve


def score():
    # The original has 16 untimed poses. Frames 6-11 show a separate
    # tumbling object. Use a ballistic interval with no gameplay event.
    hold={0:(.361,-.064,.854,-69,0),1:(.316,.221,.954,-42,24),
          2:(.165,.397,1.123,5,66),3:(.16,.409,1.167,5,68),
          4:(.187,.421,1.157,9,64),5:(.207,.411,1.145,8,60),
          7:(.211,.423,1.136,6,61),9:(.219,.429,1.10,4,56),
          10:(.193,.432,1.091,3,61),12:(.159,.396,1.158,4,66),
          13:(.166,.392,1.173,6,67),14:(.179,.412,1.149,7,65),
          15:(.326,.242,.962,-41,30)}
    off={0:(-.325,-.024,.916),1:(-.261,.321,1.03),
         2:(-.16,.354,1.12),3:(-.186,.372,.917),
         4:(-.348,.469,1.276),5:(-.376,.275,1.755),
         6:(-.341,.185,1.611),7:(-.355,-.018,1.136),
         8:(-.37,-.121,.946),9:(-.34,-.062,.934),
         10:(-.309,.109,1.001),11:(-.203,.344,1.01),
         12:(-.17,.38,1.019),13:(-.161,.37,1.087),
         14:(-.154,.351,1.057),15:(-.293,.139,1.019)}
    return dict(ms=[173,108,124,124,93,121,121,121,121,121,121,104,100,123,182,135],
          hold=curve(hold,16).tolist(),off=curve(off,16).tolist(),
          tilt={"4":[-26,10,19],"5":[-3,-43,-11],"11":[-7,-16,50]},
          yaw=[0,-3,2,5,3,-3,-8,-6,-1,2,5,7,6,4,3,-2],
          pitch=[0,-6,-11,-14,-6,-4,1,0,-6,-13,-12,-11,-9,-7,-6,-3],
          events={'2':'grip magazine','3':'extract','5':'release','11':'exchange',
                  '13':'insert','15':'lower'},flight=[-.162,-1.412,595.])


def pose(p,r):return [*np.asarray(p).tolist(),*r.ravel().tolist()]


def flight(samples,cues):
    start=5
    end=11
    end_time=sum(cues['ms'][start:end])*1.e-3
    dx,dy,spin=cues['flight']
    origin=np.array(samples[start][1]['magazine'])
    p=origin[:3]
    m=origin[3:].reshape(3,3)
    local=parts()[1][0]-CENTER
    final=rot(x=spin)@m
    bottom=(local@final.T)[:,2].min()
    gravity=np.array([0.,0.,-9.81])
    velocity=np.array([dx,dy,-bottom-p[2]-.5*gravity[2]*end_time**2])/end_time
    for i in range(start+1,end+1):
        t=sum(cues['ms'][start:i])*1.e-3
        x=p+t*velocity+.5*t*t*gravity
        r=rot(x=spin*t/end_time)@m
        samples[i][1]['magazine']=pose(x,r)
        samples[i][1]['points']['ejected']=x.tolist()
        assert (local@r.T+x)[:,2].min()>-.0001


def inspect(q,db,cues,profile):
    out=[]
    k='smg10/Idle'
    for i,ms in enumerate(cues['ms']):
        q.restore(k,0,*db[k][0])
        event=cues['events'].get(str(i))
        if not i:
            out.append(expose(q,ms,'carry'))
            continue
        q.stored=None
        q.toss=0
        q.elbow_marks={}
        q.previous_elbow=None
        q.tag='smg10/Inspect'+str(i)
        transport(q,rot(z=cues['yaw'][i]))
        q.d[3]=rot(x=cues['pitch'][i],z=cues['yaw'][i]*1.8)@q.d[3]
        x,y,z,a,b=cues['hold'][i]
        goal=np.array([x+profile['space']*.55,y+profile['reach']*.45,z])
        raise_girdle(q,5,goal)
        attach(q,'smg10',goal,a,b,side=q.p[5]+[.63,-.43,-.72])
        hand=np.array(cues['off'][i])+np.array([-profile['space'],0,0])
        mag=None
        if i in (2,3,4,5,11,12,13,14):
            _,p,r=q.prop
            center=p+r@CENTER
            angle=r
            if i in (3,12):
                center=center-r[:,2]*(.148 if i==3 else .104)+[-.044,0,0]
            elif i in (4,5,11):
                center=hand
                angle=rot(*cues['tilt'][str(i)])
            raise_girdle(q,9,center)
            pole=q.p[9]+np.array([-.54,.04 if i in (4,5) else -.285,-.59])
            base=angle@rot(z=-45.) if i in (2,3,12,13,14) else angle
            left=hold(q,9,center,base,'trigger',pole)
            if i in (2,13,14):
                q.notes.update(mount=center,support=left)
            else:
                center=left
                q.notes.update(mount=left,support=left)
                if i!=11:mag=pose(center,angle)
        else:
            loose(q,9,hand,profile,'spread' if i==6 else 'loose')
        finish(q,[5,9])
        sample=expose(q,ms,event)
        if mag is not None:sample[1]['magazine']=mag
        if i==11:sample[1]['fresh']=pose(center,angle)
        out.append(sample)
    flight(out,cues)
    t=collect(out,'A01 loose magazine study. Original block 67, 16 exposures')
    distribute_twist(q,t)
    return t
