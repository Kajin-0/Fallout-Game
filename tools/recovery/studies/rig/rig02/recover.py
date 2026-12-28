"""Resume a fresh command from the gathered stance.

At a stop the opposite foot is down at 120 ms but the loaded toe has not
left. Starting again from the pass would unexpectedly raise the other boot.
Blend the lift of that foot into the normal swing before 60 ms. The old
plant, root, phase, wrist clearance, yaw and visual timing stay shared.
"""
import math
import gait as G
from plan import clip
from common import *
def recover(c,inc,out,i,h,style,dt):
    w=G.track(c,inc,out,i,h,'walk',style,dt)
    s=1 if i else -1
    yaw=G.DEG[inc]
    start=G.idlefoot(c,-s,yaw);air=G.swingCentre(c,-s,yaw)
    # Match the shoulder and arm spacing of the arriving settle. This
    # frees the cuff beside the newly lowered thigh. Inherit the balance
    # arc of the next step without moving the supporting footprint.
    rested=G.track(c,inc,inc,i,148,'stop',style,10)[12]
    base=w[0]
    arms={j:{key:rested['arms'][j][key]-v for key,v in base['arms'][j].items()} for j in (-1,1)}
    lean=rested['lean']-base['lean']
    amp=rested['amp']-base['amp']
    hips=G.sub(rested['pelvis'],base['pelvis'])
    source=G.sub(start,air)
    for k,q in enumerate(w):
        t=k*dt
        if t>=60:break
        f=1-G.smoothstep(0,60,t)
        for j,d in arms.items():
            for key,v in d.items():q['arms'][j][key]+=f*v
        # Open a little as the knee comes up beneath the cuff, then
        # return to the common action by exactly 60 ms.
        gap=math.sin(math.pi*t/60)*G.smoothstep(1.03,1.44,math.hypot(*G.inv_step(c,out,h)))
        q['arms'][-s]['armOut']+=3.6*gap
        q['arms'][s]['armOut']+=2.4*gap
        q['lean']+=f*lean
        q['amp']+=f*amp
        q['pelvis']=G.add(q['pelvis'],G.mul(hips,f))
        x,y=G.rotate(*source[:2],-q['yaw'])
        v=G.mul((x,y,*source[2:]),f)
        ankle=G.add(q['feet'][-s],v)
        x,y,z,r,a=ankle
        # The lifted foot cannot pass through the floor.
        cap=c['body']['ankle']*G.cos(G.rad(r))-c['walk']['toe' if r<0 else 'heel']*G.sin(G.rad(r))
        q['feet'][-s]=(x,y,max(z,cap),r,a)
    return w
def resumption(h):
    return [clip('resume',a,b,i,h,10,times=range(0,60,10)) for a in range(6) for b in range(6) for i in (0,1)]
def example():
    return [clip('resume',2,2,1,214,10,times=range(0,60,10)),clip('resume',0,1,1,214,10,times=range(0,60,10))]
def audit(c):
    worst=(-1,None)
    for h in (96,148,214):
        for item in resumption(h):
            i=item['side'];q=G.track(c,item['inc'],item['out'],i,h,'resume')
            a=c['body']
            for k,p in enumerate(q[:6]):
                for _,s in G.SIDES:
                    hip=G.add(p['pelvis'],(*G.rotate(s*a['span'],0,p['py']),0))
                    d=math.dist(hip,p['feet'][s][:3])-(a['shin']+a['thigh'])
                    if d>worst[0]:worst=(d,item['key'],k*10)
    return worst
def shell_job(c):
    # Every affected 10 ms drawing gets a cheap reach / leg check.
    # Send the narrowest three gaps in each bucket to real mesh BVHs.
    import joints
    pockets={};probes=[]
    for h in (96,148,214):
        for item in resumption(h):
            i=item['side'];inc=item['inc'];dst=item['out']
            turn=(dst-inc+3)%6-3
            for k,q in enumerate(G.track(c,inc,dst,i,h,'resume')[:6]):
                for j,gap in enumerate(joints.warn(c,q,i)[:3]):
                    key=(h,i,turn,j)
                    if key not in pockets or gap<pockets[key][0]:pockets[key]=(float(gap),item,k)
    cases={}
    for (h,i,turn,j),(v,item,k) in pockets.items():
        tag=item['key']+'@'+str(k*10)
        probes.append(dict(turn=turn,test=('knee','tibia','boot')[j],m=v,step=tag))
        cases[tag]=dict(item=item,t=k*10)
    for h in (96,148,214):
        for item in resumption(h):
            if item['out']>=3:continue
            for t in (0,10,20,30,40,50):
                cases[item['key']+'@'+str(t)]=dict(item=item,t=t)
    for item in example():
        for t in item['times']:cases[item['key']+'@'+str(t)]=dict(item=item,t=t)
    return dict(probes=probes,cases=cases)

if __name__=='__main__':
    if sys.argv[1]=='example':save(sys.argv[2],dict(clips=example(),denoise=True,samples=14))
    if sys.argv[1]=='audit':print(audit(read('config.json')))

    if sys.argv[1]=='mesh':save(sys.argv[2],shell_job(read('config.json')))
