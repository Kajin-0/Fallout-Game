"""Shared locomotion. World X points left in the camera, Y toward the lens.
The character walks along local +Y, with physical right at +X. Ground motion
uses the inverse image of the *unchanged* field vectors at this actor height.
One step starts at the centre of a planted interval and ends at the next.
"""
import math
import numpy as np
from math import sqrt,sin,cos,pi,radians as rad,degrees as deg,hypot,atan2
HEAD='NE E SE SW W NW'.split()
DEG=[150,90,30,-30,-90,-150]
VEC=((42,-40),(84,0),(42,40),(-42,40),(-84,0),(-42,-40))
SIDES=(('R',1),('L',-1))
def lerp(x,y,t):return x+t*(y-x)
def mix(a,b,t):return tuple(lerp(u,v,t) for u,v in zip(a,b))
def add(a,b):return tuple(u+v for u,v in zip(a,b))
def sub(a,b):return tuple(u-v for u,v in zip(a,b))
def mul(a,n):return tuple(u*n for u in a)
def rotate(x,y,theta):
    c=cos(rad(theta));s=sin(rad(theta))
    return (c*x-s*y,s*x+c*y)
def smooth(f):
    t=max(0,min(1,f));return t*t*(3-2*t)
def smoothstep(a,b,t):return smooth((t-a)/(b-a))
def turnAngle(a,b,s):
    d=(b-a+180)%360-180
    if abs(d)==180:d=180*s
    return d
def plate(ankle,heel,toe,s,pad=0):
    x,y,z,angle,bearing=ankle
    a=rad(angle);sa,ca=sin(a),cos(a)
    def point(v):
        u,w=rotate(s*pad,v*ca+.12*sa,bearing)
        return x+u,y+w,z+v*sa-.12*ca
    return point(heel),point(toe)
def pchip(knots,t):
    """Small monotone cubic with no extrapolation. Endpoint velocity given in ms."""
    if t<=knots[0][0]:return knots[0][1]
    if t>=knots[-1][0]:return knots[-1][1]
    def slope(i):
        if len(knots[i])>2:return knots[i][2]
        a,b,c=knots[i-1][0],knots[i][0],knots[i+1][0]
        x,y,z=knots[i-1][1],knots[i][1],knots[i+1][1]
        l=(y-x)/(b-a);r=(z-y)/(c-b)
        return 0 if l*r<=0 else 2*l*r/(l+r)
    i=next(j for j,p in enumerate(knots[1:]) if t<=p[0])
    a,x=knots[i][:2];b,y=knots[i+1][:2];u=(t-a)/(b-a)
    return lerp(x,y,smooth(u))+(b-a)*u*(1-u)*((1-u)*slope(i)-u*slope(i+1))
def inv_step(config,d,h):
    a=config['camera'];z=a['ppm']*h/a['body']
    x,y=VEC[d]
    return (-x/z,y/(z*sin(rad(a['pitch']))))
def project(config,p,h=202):
    a=config['camera'];s=a['ppm']*h/a['body'];tilt=rad(a['pitch'])
    return -s*p[0],s*(p[1]*sin(tilt)-p[2]*cos(tilt))
def turn_path(t,delta,w,style):
    if style=='snap':return 1.0 if t>=0 else 0.0
    if style=='delay':return smoothstep(40,245,t)
    return smoothstep(-w['turnLead'],w['turnEnd'],t)
def stance(w,a,s,yaw,centre,roll,shoe=None,offset=None):
    # Keep the same physical contact under pitch. Rotate the ankle ABOUT
    # the heel or the tip, with no point switch inside the flat interval.
    heel=roll>=0;v=w['heel' if heel else 'toe'];r=rad(roll)
    x,y=offset if offset is not None else (s*w['width'],-w['lag'])
    shoe=yaw if shoe is None else shoe
    ground=add(centre,rotate(x,y+v,yaw))
    at=add(ground,rotate(0,-v*cos(r)-a['ankle']*sin(r),shoe))
    # The joint lies between the centres of the wider armor tread and the
    # cloth boot. Pivot through that shared pressure line on release.
    if shoe!=yaw:
        middle=s*w.get('pressureOffset',0)
        at=add(at,sub(rotate(middle,0,yaw),rotate(middle,0,shoe)))
    return (*at,a['ankle']*cos(r)-v*sin(r),roll,shoe)
def idlefoot(c,s,yaw):
    n=c['neutral'];x,y=rotate(s*n['spread'],s*n['stagger']+n['footAdvance'],yaw)
    return x,y,c['body']['ankle'],0,yaw-s*n['turnout']
def swingCentre(c,s,yaw):
    a=c['body'];w=c['walk']
    return (*rotate(s*(w['width']+.019),w['swingY'],yaw),a['ankle']+w['lift'],w['passRoll'],yaw)
def stopfeet(c,s,yaw,t):
    w,a=c['walk'],c['body']
    old=stance(w,a,s,yaw,(0,0),0)
    air=swingCentre(c,-s,yaw)
    idle,other=idlefoot(c,s,yaw),idlefoot(c,-s,yaw)
    # Transfer to the passing leg before gathering the outgoing leg.
    land=mix(air,other,smoothstep(0,120,t))
    if t<=160:carry=stance(w,a,s,yaw,(0,0),-11*smoothstep(80,160,t))
    else:
        take=stance(w,a,s,yaw,(0,0),-11)
        u=min(1,(t-160)/120)
        carry=list(mix(take,idle,smooth(u)));carry[2]+=.037*math.sin(pi*u)
    return {s:carry,-s:land}
def stride(c,s,inc,out,t,h=148,style='bridge',start=False):
    """An incoming support and one queued destination determine a clip.
    Passage times are in ms. The next step needs no memory of earlier cells."""
    w,a,n=c['walk'],c['body'],c['neutral']
    ya=DEG[inc];yb=DEG[out];delta=turnAngle(ya,yb,s);yb=ya+delta
    # Turn the hips before the thigh plates meet, using only the
    # destination already committed to the current step.
    def facing(t):
        if not start:return ya+delta*turn_path(t,delta,w,style)
        end=lerp(w['turnEnd'],w.get('insideEnd',w['turnEnd']),smoothstep(60,120,-s*delta))
        return ya+delta*smoothstep(0,end,t)
    yaw=facing(t)
    v=inv_step(c,out,h);vec=math.hypot(*v)
    extent=smoothstep(.93,1.51,vec)
    toeRoll=lerp(w.get('quietToe',w['rollToe']),w['rollToe'],extent)
    heelRoll=lerp(w.get('quietHeel',w['rollHeel']),w['rollHeel'],extent)
    # Very small actors cannot physically cover both halves of the 84/40
    # projection. Resolve the reachable portion first. Retain the residual.
    def limited(u):
        if vec<=1.506:return u
        return u-math.copysign((vec-1.506)*.5*smoothstep(80,160,abs(u))/vec*320,u)
    if start:
        # On a long outside turn we initially step away from the toe.
        # Flex less at that ankle to keep the heel toward the next cell.
        distant=smoothstep(75,115,s*delta)
        toeRoll=lerp(toeRoll,w.get('reverseToe',toeRoll),distant)
        heelRoll=lerp(heelRoll,w.get('reverseHeel',heelRoll),smoothstep(50,115,abs(delta)))
        # A short inside start has little room between the advancing heel
        # plate and the toe cap. Roll more shallowly around the same toe.
        if -s*delta==60:
            toeRoll=lerp(w.get('closeToe',toeRoll),toeRoll,smoothstep(.80,1.1,vec))
    def left(u):return mul(v,-limited(u)/320)
    def right(u):return mul(v,limited(320-u)/320)
    def early(u):
        # No contact change until t=80, even in a reversal. Pivot about the
        # toe on the last 80 ms. Limit twist while the leg still bears weight.
        release=smoothstep(80,160,u)
        turn=0 if style=='delay' else delta*.29*release
        if style=='snap':turn=0
        if start:turn*=lerp(1,w.get('reverseTurn',1),distant)
        if start:
            p=idlefoot(c,s,ya)
            ang=p[4]
            return stance(w,a,s,ang,add(p[:2],left(u)),toeRoll*release,ang+turn,(0,0))
        if style=='delay':
            # Torso-space translation, retaining incoming stance orientation.
            x,y=rotate(s*w['width'],-w['lag']-u*84*202/(320*h*104),ya)
            return stance(w,a,s,ya,(x,y),toeRoll*release,ya,(0,0))
        return stance(w,a,s,ya,left(u),toeRoll*release,ya+turn)
    def late(u):
        f=1-smoothstep(160,240,u)
        return stance(w,a,-s,yb,right(u),heelRoll*f)
    if t<160:
        old=early(t)
        # The free leg swings around the stance leg, with a deliberate lift
        # on an about-face. Interpolate in the turning pelvis frame.
        first=idlefoot(c,-s,ya) if start else swingCentre(c,-s,ya)
        end=late(160)
        u=t/160
        x0,y0=rotate(*first[:2],-ya);x1,y1=rotate(*end[:2],-yb)
        poseYaw=ya+delta*smoothstep(0,160,t)
        radius=abs(delta)/180
        x=lerp(x0,x1,smooth(u))-s*(.024+radius*.072)*sin(pi*u)
        y=pchip([(0,y0,.0018 if not start else 0),(83,lerp(y0,y1,w.get('passTime',.69)),w.get('passVel',.0032)),(145,y1+.011),(160,y1,-min(vec,1.48)/320)],t)
        z=lerp(first[2],end[2],smooth(u))+(.066 if start else w.get('swingArc',.033))*sin(pi*u)+.105*radius*sin(pi*u)
        if start:z+=.048*sin(pi*u)
        r=lerp(first[3],end[3],smooth(u))+w.get('dorsal',0)*sin(pi*u)
        new=(*rotate(x,y,poseYaw),z,r,lerp(first[4],yb,smooth(u)))
        # An inside turn can sweep one greave right through the other.
        # Carry the free leg around the planted one in a horizontal arc,
        # matching the exact incoming and heel-strike positions.
        inside=-s*delta
        arc=w.get('roundKnee',0)*smoothstep(w.get('arcIn',42),110,inside)
        if arc and 0<t<160:
            def relative(a,b,y):
                x0,y0=rotate(*sub(b[:2],a[:2]),-y)
                return hypot(x0,y0),atan2(y0,-s*x0)
            r0,f0=relative(early(0),first,ya)
            endYaw=facing(160)
            r1,f1=relative(early(160),end,endYaw)
            if f1<-.5:f1+=2*pi
            v=smooth(u)
            theta=lerp(f0,f1,v)
            l=lerp(r0,r1,v)
            l=lerp(l,w.get('arcSize',.385),.82*sin(pi*u)**2)
            pt=add(old[:2],rotate(-s*l*cos(theta),l*sin(theta),yaw))
            new=(*mix(new[:2],pt,arc),*new[2:])
    else:
        new=late(t)
        first=early(160);end=swingCentre(c,s,yb);u=(t-160)/160
        x0,y0=rotate(*first[:2],-yb);x1,y1=rotate(*end[:2],-yb)
        radius=abs(delta)/180
        x=lerp(x0,x1,smoothstep(160,268,t))+s*(.026+radius*.158)*sin(pi*u)
        trail=w['trail']+w.get('trailFollow',.035)*(1.1-vec)
        y=pchip([(160,y0,-.00065),(234,trail),(320,y1,.0018)],t)
        z=lerp(first[2],end[2],smooth(u))+(.018+.108*radius)*sin(pi*u)
        r=pchip([(160,first[3],0),(225,w.get('trailRoll',-39)),(320,end[3],0)],t)
        old=(*rotate(x,y,yb),z,r,lerp(first[4],yb,smoothstep(160,270,t)))
    return yaw,{s:old,-s:new}
def solve(c,inc,out,i,t,h=148,mode='walk',style='bridge'):
    """Return channels for a single editable armature. i=0 starts L, i=1 R."""
    a=c['body'];n=c['neutral'];w=c['walk']
    s=1 if i else -1
    start=mode=='start';stop=mode=='stop';idle=mode=='idle'
    if idle:
        yaw=DEG[inc];feet={j:idlefoot(c,j,yaw) for _,j in SIDES}
    elif stop:
        yaw=DEG[inc];feet=stopfeet(c,s,yaw,t)
    else:
        yaw,feet=stride(c,s,inc,out,t,h,style,start)
    amp=0 if idle else 1-smoothstep(0,258,t) if stop else smoothstep(0,140,t) if start else 1
    phase=(i+(0 if idle or stop else t/320))*pi
    step=sin(phase)*amp;strideCurve=step**2;arm=sin(phase-w['delay']*2*pi)*amp
    sway=-cos(phase)*w['sway']*amp
    turn=turnAngle(DEG[inc],DEG[out],s)
    bend=(0 if idle or stop else turn*.058*sin(smoothstep(0,225,t)*pi))
    severe=(0 if stop or idle else abs(turn)/180)
    py=(w['yaw']+severe*14)*step
    # Open the pelvis toward the reaching heel. Limit the compensating
    # thoracic twist, including on reversals, to the rig's joint range.
    if not (idle or stop):
        py+=w.get('openHips',0)*severe*step
    twist=-w['twist']*step+bend
    lean=lerp(n['lean'],w['lean'],amp)+w.get('pitchCycle',0)*strideCurve
    if mode in ('walk','start'):
        v=inv_step(c,out,h)
        yawError=turnAngle(DEG[out],deg(atan2(-v[0],v[1])),s)
        twist+=yawError*w.get('travelYaw',0)*strideCurve
    twist=py+max(-50,min(50,twist-py))
    drop=w['drop']*strideCurve
    # Height follows the most restrictive heel or toe. We lower the pelvis,
    # never stretch bones or rotate/scale the image to match the ground.
    height=a['hip']-drop
    pelvis=(sway,w['hipBias']*amp+w.get('rock',0)*strideCurve)
    if start and -s*turn>60:
        # Carry the pelvis toward the old support. Keep this bank in one
        # world direction while the chest turns. It resolves by the pass.
        load=smoothstep(0,120,t)*smoothstep(300,126,t)
        dx=-s*w.get('crossBank',0)*load
        pelvis=add(pelvis,rotate(dx,0,DEG[inc]+turn*.99-yaw))
    locals={};arms={};distances=[]
    for side,j in SIDES:
        x,y,z,r,ry=feet[j]
        x,y=rotate(x,y,-yaw)
        # No floor penetration through the unweighted arch of swing.
        z=max(z,a['ankle']*cos(rad(r))-(w['heel'] if r>0 else w['toe'])*sin(rad(r)))
        locals[j]=(x,y,z,r,ry-yaw)
        # Express the feasible hip-centre locus as two discs, one for each leg.
        centre=sub((x,y),rotate(j*a['span'],0,py))
        distances.append((centre,z))
        arms[j]=dict(armOut=lerp(n['armOut']+j*n.get('offset',0),w['armOut']+1.8*abs(step),amp),
            swing=lerp(-n['armBack']-j*n.get('retract',0),-w['armBack'],amp)-j*arm*w['swing'],
            bend=lerp(n['elbow']+j*n.get('curl',0),w['elbow'],amp)+6*max(0,-j*arm)+3*max(0,j*arm),
            clav=j*w['clavicle']*arm)
    # When turning outward, the loaded knee comes under the wrist.
    # Balance over that leg with one smooth lateral arm swing. A stride
    # measured in the ground plane sets the extra room for long steps.
    if (start or mode=='walk') and s*turn>0 and w.get('balance',0):
        reach=math.hypot(*inv_step(c,out,h))
        extend=smoothstep(1.03,1.51,reach)
        pivot=smoothstep(60,180,abs(turn))
        if start:
            amount=w['balance']*lerp(.76,1.,extend)
            curve=smoothstep(0,55,t)*smoothstep(175,84,t)
        else:
            amount=w['balance']*extend*(.33+.62*pivot) if abs(turn)>60 else 0
            curve=smoothstep(5,60,t)*smoothstep(193,105,t)
        arms[s]['armOut']+=amount*curve
        arms[s]['swing']-=amount*curve*.33
    anchors=[(*pt,z) for pt,z in distances]
    knee=[math.dist((*pelvis,height),p) for p in anchors]
    return dict(yaw=yaw,feet=locals,pelvis=(*pelvis,height),py=py,twist=twist,lean=lean,
      step=step,amp=amp,arms=arms,inside=((1 if -turn*s>0 else 0)*sin(pi*t/320)**2 if start else 0),turn=(0 if stop or idle else abs(turn)/180)*sin(pi*t/320)**2,centres=anchors,reach=max(knee)-a['thigh']-a['shin'],knee=knee)
def markers(c,q,s,pad=0):
    y=q['yaw'];x,f,z,r,dy=q['feet'][s]
    ankle=(*rotate(x,f,y),z,r,dy+y)
    w=c['walk']
    a,b=plate(ankle,w['heel'],w['toe'],s,pad)
    return dict(heel=a,toe=b,flat=mix(a,b,.5),ankle=ankle[:3])

def reachable(points,centres,length):
    """Closest valid centre of pelvis. Each hip must be within the
    fixed-length chain of its own ankle. Projection onto the lens formed
    by two spheres gives both projected points, or their circle."""
    def norm(v):return np.sqrt((v*v).sum(axis=-1,keepdims=True))
    def unit(v):return v/np.maximum(1e-12,norm(v))
    def clip(p,c):
        r=p-c
        return c+r*np.minimum(1,length/np.maximum(1e-12,norm(r)))
    a,b=centres[:,0,:],centres[:,1,:]
    u,v=clip(points,a),clip(points,b)
    # Nearest point in the plane of the common circle, projected onto it.
    mid=(a+b)*.5;axis=unit(b-a)
    perp=points-mid;perp-=axis*(perp*axis).sum(axis=-1,keepdims=True)
    both=mid+unit(perp)*np.sqrt(np.maximum(0,length*length-(norm(b-a)/2)**2))
    return np.where(norm(u-b)<=length,u,np.where(norm(v-a)<=length,v,both))

def track(c,inc,out,i,h=148,mode='walk',style='bridge',dt=10):
    if mode=='resume':
        from recover import recover
        return recover(c,inc,out,i,h,style,dt)
    times=[0] if mode=='idle' else list(range(0,321,dt))
    poses=[solve(c,inc,out,i,t,h,mode,style) for t in times]
    a=c['body'];length=a['thigh']+a['shin']
    base=np.asarray([q['pelvis'] for q in poses],dtype=float)
    centres=np.array([q['centres'] for q in poses])
    # Smooth the compensating bank, not the step endpoints. The reach
    # constraint is reimposed after every pass. The turn cannot stretch a leg.
    path=reachable(base,centres,length-.006)
    if mode not in ('idle','stop') and c['walk'].get('bank',0) and np.max(np.abs(path-base))>.0001:
        sigma=c['walk']['bank']
        x=np.array(times,dtype=float)
        k=np.exp(-.5*((x[:,None]-x[None,:])/sigma)**2)
        weights=np.array([smoothstep(0,80,t)*smoothstep(320,240,t) for t in x])
        k*=weights[:,None]/np.maximum(.3,weights[None,:])
        path=base.copy()
        for _ in range(42):
            diff=reachable(path,centres,length-.006)-path
            dist=(diff*diff).sum(axis=1);j=dist.argmax()
            if dist[j]<1e-9:break
            path+=k[:,j:j+1]*diff[j]
        path=reachable(path,centres,length-.006)
    elif mode not in ('idle','stop') and np.max(np.abs(path-base))>.0001:
        windows=round(36*(10/dt)**2)
        for _ in range(windows):
            offset=path-base
            average=base.copy()
            average[1:-1]+=(offset[2:]+offset[:-2]+2*offset[1:-1])*.246
            path=reachable(average,centres,length-.006)
    knee=np.linalg.norm(path[:,None,:]-centres,axis=2)
    for q,p,r in zip(poses,path,knee):
        q['pelvis']=tuple(map(float,p));q['knee']=tuple(map(float,r));q['reach']=float(max(r)-length)
    return poses

def pole(c,q,s):
    dy=q['feet'][s][4]
    n,w=c['neutral'],c['walk']
    turn=max(-47,min(47,dy*.45))-s*q.get('turn',0)*w.get('poleApart',0)
    turn-=s*q.get('inside',0)*w.get('kneeStart',0)
    aim=rotate(s*lerp(n.get('pole',.50),w.get('pole',.212),q['amp']),.91,turn)
    return (*aim,.53)
