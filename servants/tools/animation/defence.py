"""Weapon-specific slips, returns and left-arm counterbalance."""
import numpy as np
from arms import attach,length,back
from rig import rot
from melee import shaft,loose,raise_girdle,distribute_twist
from gestures import expose,collect
from score_v1 import curve


def evade():
    # Shift, retreat, squat, chest pitch, yaw, side bend, moving foot lift.
    fold={0:(-.028,-.082,.075,-3,-4,4,.032),
          1:(-.063,-.136,.127,-12,6,10,.100),
          2:(-.079,-.168,.169,-15,14,14,.143),
          3:(-.065,-.154,.155,-12,12,12,.123),
          4:(-.039,-.113,.133,-7,6,9,.088),
          5:(-.014,-.072,.089,2,-3,5,.045),
          6:(.001,-.034,.047,6,-6,1,.016),
          7:(.006,-.013,.019,4,-4,-1,.0),
          8:(0,0,0,0,0,0,0)}
    short={0:(.288,.236,1.032,-18,12),1:(.24,.301,1.203,34,18),
           2:(.238,.335,1.237,39,16),3:(.279,.365,1.143,13,15),
           4:(.305,.341,1.046,-8,11),5:(.349,.261,.928,-23,8),
           6:(.391,.091,.865,-52,0),7:(.374,-.03,.846,-68,1),
           8:(.337,-.091,.852,-69,3)}
    hand={0:(-.268,.291,1.008),1:(-.197,.323,1.152),2:(-.192,.324,1.18),
          3:(-.216,.369,1.099),5:(-.344,.204,.953),7:(-.343,-.019,.9),
          8:(-.326,-.055,.89)}
    rifle={0:(.287,.184,.998,9,53),1:(.254,.231,1.121,18,49),
           2:(.222,.261,1.174,23,44),3:(.226,.257,1.127,22,47),
           4:(.243,.256,1.09,19,54),5:(.256,.234,1.035,14,59),
           6:(.253,.213,1.02,12,64),7:(.247,.202,1.042,10,68)}
    spear={0:(.328,-.104,1.176,41,4),1:(.368,.021,1.098,16,9),
           2:(.386,.139,1.135,3,15),3:(.384,.156,1.131,3,12),
           4:(.379,.128,1.104,6,9),6:(.389,.049,1.051,36,5),
           7:(.4,-.039,1.059,57,0),8:(.403,-.109,1.112,71,-2),
           9:(.401,-.153,1.098,80,-1),10:(.399,-.18,1.08,84,0)}
    clips={}
    for w,n,path in [('pistol',9,short),('smg10',9,short),
                     ('huntingRifle',8,rifle),('spear',11,spear)]:
        source=np.linspace(0,8,n)
        def remap(x):
            from scipy.interpolate import PchipInterpolator
            return PchipInterpolator(list(x),np.array(list(x.values())))(source).tolist()
        clips[w+'/Dodge']=dict(body=remap(fold),off=remap(hand),
                hold=curve(path,n).tolist(),ms=[79]*(n-2)+[104,148],
                events={'0':'break away','2':'evade',str(n-1):'ready'})
    return clips


def footwork(q,start,cues):
    x,y,squat,pitch,yaw,roll,lift=cues
    q.rest()
    q.stored=None
    q.frames.clear()
    q.body(x,y,squat,pitch,yaw,roll,pitch*.29,yaw*.46)
    q.d[3]=rot(.12*pitch,.34*roll,.21*yaw)
    for j,sign in [(12,1),(16,-1)]:
        base=start[j+2,:3,3].copy()
        orientation=start[j+2,:3,:3]@q.zero[j+2,:3,:3].T
        if j==12:
            base+=[-.26*lift,.9*lift,lift]
            orientation=rot(-lift*118,0,lift*64)@orientation
        q.limb(j,base,q.p[j]+[.27*sign,.83,-.084],orientation)
    q.toss=0
    q.override=22.5


def spear_hold(q,goal,F,profile,last):
    raise_girdle(q,5,goal)
    config=dict(profile,bounds=(-back['spear'],length['spear'],None))
    target=shaft(q,5,goal,F,config,last,False,True)
    grip=q.grasp(5,goal,target.frame,target.shape,target.pole)
    q.prop=('spear',grip,F)
    q.notes.update(grip=grip,tip=grip+F[:,1]*length['spear'],butt=grip-F[:,1]*back['spear'])


def dodge(q,tracks,k,row,profile):
    w=k.split('/')[0]
    ready=w+('/Ready' if w=='spear' else '/Idle')
    pose,info=tracks[ready][0]
    samples=[]
    last=None
    for i,ms in enumerate(row['ms']):
        q.restore(ready,0,pose,info)
        event=row['events'].get(str(i))
        if i==len(row['ms'])-1:
            samples.append(expose(q,ms,event))
            continue
        footwork(q,pose,row['body'][i])
        q.previous_elbow=last
        q.elbow_marks={}
        q.tag=k+str(i)
        x,y,z,pitch,yaw=row['hold'][i]
        goal=np.array([x+profile['space'],y+profile['reach'],z])
        if w=='spear':
            spear_hold(q,goal,rot(pitch,0,yaw),profile,last)
        elif w=='huntingRifle':
            attach(q,w,goal,pitch,yaw,off=True,fore=.359)
        else:
            raise_girdle(q,5,goal)
            pole=q.p[5]+np.array([.57,-.57,-.91])
            attach(q,w,goal,pitch,yaw,side=pole)
        if w!='huntingRifle':
            loose(q,9,np.array(row['off'][i])+[-profile['space'],0,0],profile,'open')
        q.settle()
        samples.append(expose(q,ms,event,ground=True))
        last={j+2:q.d[j+2].copy() for j in (5,9)}
        last.update({j+1:q.p[j+1].copy() for j in (5,9)})
    t=collect(samples,'A01 '+w+' retreat')
    distribute_twist(q,t)
    return t
