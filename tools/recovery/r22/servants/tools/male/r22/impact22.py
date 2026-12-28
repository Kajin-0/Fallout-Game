"""Restore the left lead of the backward fall, open negative space around
the right elbow and give the forward landing a two-boot rebound. Check the
crossing of the far boot and head in the northwest projection.
"""
from balance22 import *
from controls22 import update,clampWrist,swivel
def steer(q,x,j,target,pole,gain=.87):
    old=up(x,j+1)
    update(q,x,j,x.p[j]+np.array(target)*q.scale,pole)
    R=align(old,up(x,j+1))
    x.d[j+2]=turn(np.eye(3),R,gain)@x.d[j+2]
    clampWrist(x,j,31.)
def kick(q,x,j,direction,shin,amount=.97):
    # Rotate the entire lower chain, retaining ankle/toe articulation.
    u=up(x,j);v=up(x,j+1)
    a=turn(np.eye(3),align(u,unit(np.array(direction))),amount)
    b=turn(np.eye(3),align(v,unit(np.array(shin))),amount)
    x.d[j]=a@x.d[j]
    for h in range(j+1,j+4):x.d[h]=b@x.d[h]
    for h in range(j,j+3):x.p[h+1]=x.p[h]+x.d[h]@(q.home[h+1]-q.home[h])
def shape(q,b):
    t=b['body/Back']
    steer(q,t[0],5,[.308,.070,-.458],[.72,.45,-.52])
    steer(q,t[1],5,[.320,.041,-.460],[.69,.31,-.75])
    steer(q,t[2],5,[.300,.212,.350],[.89,.132,.22])
    steer(q,t[1],9,[-.225,.022,.486],[-.87,-.066,.68])
    steer(q,t[2],9,[-.133,.264,.498],[-.86,.47,.45],.73)
    kick(q,t[2],16,[-.676,.557,.485],[-.397,.59,-.665])
    distribute(t,5,0,4)
    for x in t[:2]:
        for j,pos in [(12,[.355,-.255]),(16,[-.340,.143])]:
            g=np.r_[pos,x.p[j+2,2]]
            err=update(q,x,j,g,x.p[j+1]-x.p[j])
            x.p[j+3]=x.p[j+2]+x.d[j+2]@(q.home[j+3]-q.home[j+2])
            assert err<.0001,(x.label,j,err)
    kick(q,t[3],16,[-.22,.10,.98],[-.45,.86,-.197])
    kick(q,t[3],12,[.23,.24,.90],[.40,.85,.12])
    f=b['body/Forward']
    steer(q,f[2],5,[.411,.034,.295],[.78,-.52,.42])
    steer(q,f[2],9,[-.393,.093,.142],[-.681,-.286,-.572])
    kick(q,f[2],12,[.747,.137,-.664],[.21,-.886,-.332],.89)
    kick(q,f[2],16,[-.79,-.224,-.58],[-.229,-.952,-.089],.91)
    kick(q,f[3],16,[-.82,-.51,-.123],[-.583,.056,.812])
    kick(q,f[3],12,[.29,-.92,-.002],[.147,-.05,.982])
    return b

def follow(q,b):
    # Guide-facing wrist arc and scapula release under the raised left arm.
    from seat22 import uncurl
    t=b['body/Back']
    steer(q,t[0],9,[-.462,-.006,-.021],[-.84,-.34,-.124])
    steer(q,t[1],9,[-.098,.287,.456],[-.682,.155,.81])
    steer(q,t[2],9,[-.191,.298,.452],[-.979,.202,.691])
    prev=t[2].p[9]-t[2].p[8]
    D=align(prev,prev+[0.,.070,.062])
    t[2].d[8]=D@t[2].d[8]
    t[2].p[9:12]+=(D-np.eye(3))@prev
    t[2].d[11]=align(-t[2].d[11,:,2],unit([-.022,.50,.875]))@t[2].d[11]
    clampWrist(t[2],9,24.)
    kick(q,t[2],16,[-.699,.591,.420],[-.403,.58,-.68])
    f=b['body/Forward']
    uncurl(q,f[2],-7.,-10.)
    steer(q,f[2],9,[-.386,-.145,.090],[-.86,-.289,-.322])
    # Spread pronation over the upper arm and radius. Avoid an
    # isolated roll peak before the palms open toward the ground.
    axial(f[2],9,-9.)
    axial(f[2],10,15.)
    f[2].d[11]=about(up(f[2],10),11.)@f[2].d[11]
    f[4].d[11]=about(up(f[4],10),18.)@f[4].d[11]
    return b
