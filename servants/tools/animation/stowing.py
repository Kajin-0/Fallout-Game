"""Body-only studies of the supplied stow strips. All positions in metres."""
import numpy as np

from rig import rot,align,unit
import hands
from arms import attach,back,bore,length
from gestures import expose,collect,transport,finish
from defence import spear_hold
from melee import loose,raise_girdle,distribute_twist
from score_v1 import curve


def short(name):
    flip=name=='pistol'
    path={0:(.352,-.064,.851,-72,1),1:(.362,.084,.929,-42,0),
          2:(.378,.152,.989,-42,-4),3:(.408,.132,1.033,-55,-8),
          4:(.418,.117,1.089,-56,-7),5:(.425,.142,1.074,-50,-4),
          6:(.394,.125,.991,-48,-2),7:(.352,.032,.921,-75,1),
          8:(.324,-.073,.902,-70,0),9:(.343,-.101,.932,-67,0)}
    off={0:(-.32,-.033,.925),4:(-.325,.149,1.002),7:(-.297,.118,1.047),
         9:(-.332,-.092,.912)}
    if not flip:
        for j in range(1,9):
            x,y,z,p,r=path[j]
            path[j]=(x+.018,y+.05,z+.02,p-4,r)
    # The pistol turns end over end in the plane of the grip in block 62.
    # Keep the approved geometry and put the moving pivot on the finger loop.
    return dict(hold=curve(path,10).tolist(),off=curve(off,10).tolist(),
            turn=[0,2,5,8,9,8,4,-2,-3,0],disappear=8 if flip else 9,
            spin=[0,0,-48,-107,-162,-266,-349,-360,0,0] if flip else [0]*10,
            ms=[110,89,79,71,71,71,81,97,103,138],
            events={'0':'carry',('7' if flip else '8'):'stow','9':'unarmed'})


def long(name):
    # Original 54 and 79. Carry the whole prop over the right shoulder
    # before switching to the empty-hand withdrawal track.
    if name=='spear':
        grip={0:(.454,.291,1.176,45,63),1:(.46,.324,1.482,15,72),
              2:(.414,.347,1.753,-31,87),3:(.467,-.116,1.785,-81,153)}
    else:
        grip={0:(.414,.335,1.173,56,28),1:(.505,.262,1.485,117,5),
              2:(.411,.126,1.825,168,-6),3:(.393,-.261,1.713,251,4)}
    grip.update({4:(.354,-.122,1.79,0,0),5:(.327,.022,1.929,0,0),
           6:(.373,.374,1.361,0,0),7:(.357,.201,1.018,0,0),8:(.341,-.105,.92,0,0)})
    off={0:(-.331,.054,.978),2:(-.366,.203,1.056),4:(-.379,.265,1.036),
         7:(-.323,.033,.912),8:(-.332,-.092,.912)}
    return dict(hold=curve(grip,9).tolist(),off=curve(off,9).tolist(),
          disappear=4,turn=[3,5,2,-9,-12,-7,-2,1,0],
          ms=[112,99,115,148,125,111,97,97,152],
          events={'1':'lift','3':'sling','4':'release','8':'unarmed'})


def score():
    return {k+'/Unequip':fn(k) for k,fn in [('pistol',short),('smg10',short),
                                            ('huntingRifle',long),('spear',long)]}


def spin(q,angle,bank):
    # Relate the palm and the presentation pivot explicitly. Only the
    # hand-to-pivot distance is constrained during the turn.
    name,p,base=q.prop
    fulcrum=np.array([0.,.047,.022])
    axis=rot(y=bank)@base@rot(angle)
    fixed=p+base@fulcrum
    pin=fixed-axis@fulcrum
    q.prop=(name,pin,axis)
    q.notes['butt']=pin-axis[:,1]*back[name]+axis[:,2]*bore[name]
    q.notes['muzzle']=pin+axis[:,1]*length[name]+axis[:,2]*bore[name]
    q.notes['pivot']=fixed


def stow(q,tracks,key,score,profile,sample_index=None):
    name=key.split('/')[0]
    last=None
    samples=[]
    for i,ms in enumerate(score['ms']):
        if sample_index is not None and i!=sample_index:continue
        source=name+'/Idle' if not i and name in ('pistol','smg10') else 'free/Idle'
        q.restore(source,0,*tracks[source][0])
        event=score['events'].get(str(i))
        if source!='free/Idle' or i==len(score['ms'])-1:
            samples.append(expose(q,ms,event))
            continue
        q.stored=None
        q.previous_elbow=last
        q.elbow_marks={}
        q.toss=0
        q.tag=key+str(i)
        yaw=score['turn'][i]
        transport(q,rot(x=-abs(yaw)*.44,z=yaw*profile['chest']))
        q.d[3]=rot(x=-4,z=yaw*.34)@q.d[3]
        x,y,z,pitch,heading,*roll=score['hold'][i]
        goal=np.array([x+profile['space'],y+np.sign(y)*profile['reach'],z])
        if i>=score['disappear']:
            arc=name in ('spear','huntingRifle')
            if arc and i in (4,5,6):
                q.elbow_marks[5]=({4:[.71,.32,.26],5:[.76,-.01,.17],6:[.43,-.47,-.47]}[i],1.)
            loose(q,5,goal,profile,'open' if i==score['disappear'] else 'rest')
            if arc and i in (4,5,6):
                forward=unit(q.p[7]-q.p[6])
                x=align(-last[7][:,2],forward)@last[7][:,0]
                natural=q.frames[5][:,0]
                f={4:.12,5:.47,6:.83}[i]
                q.mount(5,hands.frame(forward,(1-f)*x+f*natural),q.shapes[5])
        elif name=='spear':
            spear_hold(q,goal,rot(pitch,0,heading),profile,last)
        else:
            raise_girdle(q,5,goal)
            pole=q.p[5]+np.array([.78,-.53,-.6])
            attach(q,name,goal,pitch,heading,side=pole,bank=roll[0] if roll else 0.)
            if name=='pistol' and score['spin'][i]:
                spin(q,score['spin'][i],{3:-6.,4:-18.,5:-36.,6:-11.}.get(i,0.))
        loose(q,9,np.array(score['off'][i])+[-profile['space'],0,0],profile)
        finish(q,[5,9])
        sample=expose(q,ms,event)
        if 'pivot' in q.notes:
            sample[1]['points']['pivot']=q.notes['pivot'].tolist()
            if score['spin'][i]%360:
                sample[1]['spin']=dict(
                    hand=(q.frames[5].T@(q.notes['pivot']-q.p[7])).tolist(),
                    prop=[0.,.047,.022])
        samples.append(sample)
        last={j+2:q.d[j+2].copy() for j in (5,9)}
        last.update({j+1:q.p[j+1].copy() for j in (5,9)})
    t=collect(samples,'A01 '+name+' stow study')
    distribute_twist(q,t)
    return t
