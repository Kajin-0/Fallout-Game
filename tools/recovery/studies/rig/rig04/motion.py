"""Animated controls in the ground frame. One unit of time here is one
80 ms interval. The editable scene maps this to four frames at 50 Hz."""
from kinematics import *
from pathlib import Path
DATA=Path(__file__).resolve().parent/'data'
STEP=84.*202/(104*148*4)         # 84 profile px in one 320 ms hex
ENTRY=8.0                         # 640 ms to the first full cycle
EXIT=ENTRY+3*8+2                  # stop on R load after three full cycles
END=EXIT+8.0
def read(f):return json.loads((DATA/f).read_text())
def sat(x):return min(1.,max(0.,x))
def smooth(x):
    t=sat(x)
    return t*t*(3-2*t)
def ease(a,b,x):return smooth((x-a)/(b-a))
def cubic(a,b,m,n,t):
    return a+(b-a)*smooth(t)+t*(1-t)*((1-t)*m-t*n)
def tangent(a,b):
    return 2*a*b/(a+b) if a*b>0. else 0.
def mix(a,b,w):return {k:a[k]*(1-w)+b[k]*w for k in a}
def offset(c,s,which):
    pitch=c['pitch'+s];roll=c['flex'+s]
    v=rx(pitch)@([0,HEELY,-SOLE] if which=='heel' else [0,BALL,-DROP])
    if which=='toe':v+=rx(pitch+roll)@[0,TOEY-BALL,DROP-SOLE]
    return (rz(c['toe'+s])@v)[:2]
def anchor(c,s,which):
    return offset(c,s,which)+[(1 if s=='R' else -1)*c['stance'+s],c['stride'+s]]
def seat(c,s,which,xy):
    x,y=xy-offset(c,s,which)
    c['stance'+s]=float(x if s=='R' else -x);c['stride'+s]=float(y)
def travel(t):
    # Velocity smoothstep, analytic integral. Full game speed from
    # the first left load to the last right load. Offsets are metres on +Y.
    def integral(u):
        v=sat(u/3)
        return 3*v**3*(1.-.5*v)+max(u-3.,0.)
    return STEP*(integral(t-3)-integral(t-EXIT))
def settle(c):
    # Soft leg extension limit. Never stretch an IK chain or replace a key.
    hip=rz(c['hips'])@ry(c['bank'])
    for s,j in SIDES:
        x,y,z=hip@[j*.136,0,0]
        dh=c['stance'+s]*j-x-c['side'];dv=c['stride'+s]-y-c['advance']
        h=footheight(c['pitch'+s],c['flex'+s])+c['lift'+s]-z
        bound=h+math.sqrt(max(0.,.9102**2-dh**2-dv**2))
        excess=c['height']-bound
        if excess>-.002:
            c['height']-=excess if excess>=.002 else (excess+.002)**2/.008
    return c

class Movement:
    def __init__(self):
        self.rest=dict(read('neutral.json'),travelL=0.,mountL=0.)
        self.key=list(read('poses.json').values())
        self.slope=[]
        for i,a in enumerate(self.key):
            l=self.key[i-1];r=self.key[(i+1)%8]
            self.slope.append({k:tangent(a[k]-l[k],r[k]-a[k]) for k in a})
    def walk(self,u):
        i=math.floor(u);t=u-i
        x=i%8;y=(i+1)%8;a=self.key[x];b=self.key[y]
        c={k:cubic(a[k],b[k],self.slope[x][k],self.slope[y][k],t) for k in a}
        for s,j in SIDES:
            n=(x-(2 if j>0 else 6))%8
            if n<=3:
                # Reconstruct from a single material contact on the outsole.
                # Preserve the small measured offsets of the eight keys.
                tag='heel' if n<2 else 'toe'
                p=anchor(a,s,tag);q=anchor(b,s,tag)
                target=p+smooth(t)*(q+[0,STEP]-p)
                # Short tangent ramps at first touch and departure allow the
                # direction change without a discontinuous ankle velocity.
                tail=.48
                ramp=lambda v:v*max(0,1-v/tail)**2
                target[1]+=STEP*(-t+(ramp(t) if n==0 else -ramp(1-t) if n==3 else 0))
                seat(c,s,tag,target)
            if n==2:
                # Hold the front pad down while the heel rises. The flex and
                # ankle only part company at the break onto the toe edge.
                c['flex'+s]=-c['pitch'+s]+smooth(t)*(b['flex'+s]+b['pitch'+s])
            if n==3:
                c['flex'+s]=cubic(a['flex'+s],b['flex'+s],-self.slope[x]['pitch'+s],self.slope[y]['flex'+s],t)
                c['lift'+s]=b['lift'+s]*ease(.80,1.,t)
            if n==7:
                c['lift'+s]=cubic(a['lift'+s],0.,self.slope[x]['lift'+s]*.80,0.,sat(t/.80))
                # Round the airborne ankle trajectory over the transfer from
                # toe-limited to heel-limited clearance.
                if t<.8:
                    c['lift'+s]+=.014*math.sin(math.pi*t/.80)**2

        return settle(c)
    def start(self,u):
        a=self.rest;b=self.key[6];t=sat(u/6)
        pre=6-.85*(1-math.exp((u-6.)/.85)) if u<6 else u
        # Hold the approach pose for the weight transfer. Match the arriving
        # speed with a short time extension into the preceding reach.
        c=mix(a,self.walk(pre),ease(.5,6,u))
        c['height']-=.037*math.sin(math.pi*t)**2
        c['side']+=.077*math.sin(math.pi*t)**2
        # The first weight shift carries the rear thigh outward. Let the
        # right cuff clear it on a continuous arc, returning before B.
        c['outR']+=2.15*math.sin(math.pi*sat((u-2.25)/5.))**2
        if u<6:
            w=ease(1.55,6.,u)
            for k in ('stance','stride','toe','knee'):c[k+'L']=a[k+'L']*(1-w)+b[k+'L']*w
            c['pitchL']=-14*ease(1.55,3.35,u)+(14+b['pitchL'])*ease(3.35,6.,u)
            c['flexL']=9.*ease(1.55,3.35,u)*(1-ease(3.35,5.5,u))
            c['liftL']=.074*math.sin(math.pi*sat((u-1.55)/4.45))**2
        if u<ENTRY:
            q=ease(3.4,6,u);w=ease(6.,ENTRY,u)
            for k,z in [('pitchR',-36*q),('toeR',a['toeR']),('flexR',17*q),('kneeR',a['kneeR'])]:
                c[k]=z*(1.-w)+c[k]*w
            c['liftR']=c['liftR']*w+.028*math.sin(math.pi*sat((u-6.)/2.))**2
            p=anchor(a,'R','toe')-[0.,travel(u)]
            seat(c,'R','toe',p*(1-w)+anchor(c,'R','toe')*w)
        return settle(c)
    def stop(self,u):
        a=self.key[2];b=self.rest;t=sat(u/8)
        d=travel(EXIT+u)-travel(EXIT)
        post=2.+.83*(1-math.exp(-u/.83))
        c=mix(self.walk(post),b,ease(0,7.65,u))
        c['side']+=.064*math.sin(math.pi*sat(u/4.))**2-.058*math.sin(math.pi*sat((u-3.)/5))**2
        c['height']-=.033*math.sin(math.pi*t)**2
        # Keep the relaxed fingers outside the wide left cuissard as the
        # trailing foot steps out of the original narrow walking track.
        c['outL']+=3.3*math.sin(math.pi*sat(u/5.2))**2
        # Left, released after the right heel arrives, comes to rest first.
        w=ease(.0,4.1,u)
        for k in ('stance','toe','knee','pitch','flex'):
            n=k+'L';c[n]=a[n]*(1-w)+b[n]*w
        c['strideL']=a['strideL']*(1-w)+b['strideL']*w
        c['liftL']=.073*math.sin(math.pi*sat(u/4.1))**2
        # Right rolls across its heel. Widen stance only when unloaded.
        w=ease(4.15,7.6,u)
        c['pitchR']=a['pitchR']*(1-ease(0.,1.3,u));c['flexR']=0.
        c['toeR']=a['toeR']*(1-w)+b['toeR']*w
        c['liftR']=.046*math.sin(math.pi*sat((u-4.15)/3.45))**2
        q=anchor(a,'R','heel')-[0,d]
        q[1]+=STEP*u*max(0.,1.-u/.48)**2
        seat(c,'R','heel',q*(1-w)+anchor(b,'R','heel')*w)
        return settle(c)
    def passage(self,u):
        if u<ENTRY:return self.start(u)
        if u>EXIT:return self.stop(u-EXIT)
        return self.walk(u-ENTRY)
    def plan(self):
        samples=round(END*2)+1
        duplicate={str(i):(i-round(ENTRY*2))%16 for i in range(samples) if ENTRY*2<=i<=EXIT*2}
        return dict(end=1+round(END*4),firstCycle=1+round(ENTRY*4),lastTouch=1+round(EXIT*4),
                    draws=[i for i in range(samples) if str(i) not in duplicate],reuse=duplicate,
                    rate=STEP/.08,stage='ground +Y. E profile moves right',
                    distance=travel(END),metresAt20ms=[travel(i*.25) for i in range(round(END*4)+1)])
if __name__=='__main__':
    seq=Movement();model=Bones(read('bind.json'))
    for name,method,n in [('B',seq.walk,8),('D',seq.passage,END)]:
        heights=[];lift=[];reach=[];angle=[];hip=[]
        for t in np.arange(0,n+.01,.025):
            d=method(t);m,p,f,j,diag=model.solve(d)
            heights.append(d['height']);lift.append(min(d['liftR'],d['liftL']))
            reach.append(max(diag.values()));hip.append([*p['pelvis'],*p['foot.L'],*p['foot.R']])
            angle.append([math.degrees(math.acos(unit(p['thigh.'+s]-p['shin.'+s])@unit(p['shin.'+s]-p['foot.'+s]))) for s in 'RL'])
        print(name,'pelvis Z',min(heights),max(heights),'float',max(lift),'out',max(reach),
            'knee',np.min(angle),np.max(angle),'peak joint speed',np.round(abs(np.diff(hip,axis=0)/.002).max(0),2))
    for i,k in enumerate(seq.key):
        assert max(abs(v-seq.walk(i)[n]) for n,v in k.items())<1e-7
    for t in (0.,END):
        assert max(abs(v-seq.passage(t)[n]) for n,v in seq.rest.items())<1e-7
