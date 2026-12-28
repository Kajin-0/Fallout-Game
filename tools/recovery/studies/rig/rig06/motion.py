"""The common 640 ms cycle and the fixed stage entrance and exit.
Time is in authored intervals of 80 ms. Playback samples the very same
skeletal path at 80, 40 and 20 ms. The support tracks are in world space.
"""
from gait import *
ENTRY=8.
EXIT=ENTRY+3*8+2
END=EXIT+8.
def sat(x):return min(1.,max(0.,x))
def smooth(x):
    t=sat(x)
    return t*t*(3.-2.*t)
def ease(a,b,x):return smooth((x-a)/(b-a))
def cubic(a,b,m,n,t):
    return a+(b-a)*smooth(t)+t*(1.-t)*((1.-t)*m-t*n)
def tangent(a,b):return 2*a*b/(a+b) if a*b>0. else 0.
def mix(a,b,w):
    return {k:((1-w)*v+w*b[k] if k!='human' else v) for k,v in a.items()}
def progress(table,u,velocity=False):
    i=math.floor(u);t=u-i
    a=table[i%8];b=table[(i+1)%8]
    return 6*t*(1-t)*(b-a) if velocity else a+(b-a)*smooth(t)
def travel(t,human,table=(0.,)*8):
    def distance(u):
        v=sat(u/3.)
        return 3*v**3*(1.-.5*v)+max(0.,u-3.)
    return pace(human)*(distance(t-3.)-distance(t-EXIT))+(progress(table,t) if 6<=t<=EXIT else 0.)
def low(c,s,xy,lift):
    plant(c,s,xy);c['lift'+s]=lift
def slopes(K):
    return [{n:tangent(v-K[i-1][n],K[(i+1)%len(K)][n]-v) for n,v in q.items() if n!='human'} for i,q in enumerate(K)]
class Movement:
    def __init__(self,human,path=DATA/'walk-fit.json'):
        self.g=path if isinstance(path,dict) else loadfile(path)
        self.human=human;self.kind='human' if human else 'suit'
        self.step=pace(human)
        self.flow=[row.get('transfer',0.) for row in decode(self.g,human)]
        assert self.flow[2]==self.flow[6]==0.
        self.rest=complete(loadfile(DATA/(self.kind+'-fit.json'))['pose'],human)
        self.key=cycle(self.g,human)
        self.rail=anchors(self.g,human)
        self.raw=[dict(a,height=b['height']) for a,b in zip(self.key,decode(self.g,human))]
        self.slope=slopes(self.raw)
        self.swing={}
        # Clamped cubic through the three airborne ankle samples. Match
        # the departing roller velocity and the next heel contact. This
        # solves for continuous velocity and acceleration inside the swing.
        for s,j in SIDES:
            order=[i for i in sorted(range(8),key=lambda i:phase(i,s))]
            ids=order[4:]+[order[0]]
            a=self.raw[ids[0]]
            eps=1e-5
            b={k:v-eps*self.slope[ids[0]][k] for k,v in a.items() if k!='human'}
            b['human']=self.human
            dxy=(diff(a,s)-diff(b,s))/eps
            for prop,left,right in [('stride',-self.step+dxy[1],-self.step),('stance',j*dxy[0],0.)]:
                u=prop+s
                vals=np.array([self.raw[i][u] for i in ids])
                rhs=3*(vals[2:]-vals[:-2]);rhs[0]-=left;rhs[-1]-=right
                slopes3=np.linalg.solve([[4.,1.,0.],[1.,4.,1.],[0.,1.,4.]],rhs)
                self.swing[u]=np.r_[left,slopes3,right]
        assert all(set(c)==set(self.rest) for c in self.key)
    def walk(self,u):
        i=math.floor(u);t=u-i
        x=i%8;y=(x+1)%8;a=self.raw[x];b=self.raw[y]
        c={k:cubic(a[k],b[k],v,self.slope[y][k],t) for k,v in self.slope[x].items()}
        c['human']=self.human
        for s,j in SIDES:
            n=phase(x,s);pitch='pitch'+s;flex='flex'+s
            if n<=3:
                if n==2:c[flex]=-c[pitch]
                if n==3:
                    # Hold the pad through the change of pivot, then roll
                    # onto its leading edge at release.
                    c[flex]=cubic(a[flex],b[flex],-self.slope[x][pitch],self.slope[y][flex],t)
                    c[flex]=min(-c[pitch],c[flex])
                w,lead,angle=self.rail[s]
                c['toe'+s]=-j*angle
                plant(c,s,[j*w,lead-(n+t)*self.step-progress(self.flow,u)])
            else:
                for k in ('stance'+s,'stride'+s):
                    sl=self.swing[k]
                    c[k]=cubic(a[k],b[k],sl[n-4],sl[n-3],t)
                # Make room for the rocker as it comes level. Leave every
                # authored key undisturbed.
                if n in (6,7):
                    c['lift'+s]+=(.008 if n==6 else .014)*math.sin(math.pi*t)**2
        return settle(c)
    def travel(self,u):return travel(u,self.human,self.flow)
    def start(self,u):
        a=self.rest;b=self.key[6];r=self.travel(u);t=sat(u/6)
        pre=6-.97*(1.-math.exp((u-6.)/.97)) if u<6 else u
        c=mix(a,self.walk(pre),ease(.45,6.,u))
        c['height']-=.034*math.sin(math.pi*t)**2
        c['side']+=.062*math.sin(math.pi*t)**2
        c['outR']+=(3.95 if self.human else 6.85)*math.sin(math.pi*sat((u-1.81)/5.97))**2
        if u<6.:
            w=ease(1.55,6.,u)
            for k in ('stance','stride','toe','knee'):
                n=k+'L';c[n]=a[n]*(1-w)+b[n]*w
            c['pitchL']=-14*ease(1.55,3.35,u)+(14+b['pitchL'])*ease(3.35,6.,u)
            c['flexL']=9.*ease(1.55,3.35,u)*(1.-ease(3.35,5.5,u))
            c['strideL']+=self.step*(6.-u)*max(0.,1.-(6.-u)/.85)**2
            c['liftL']=.077*math.sin(math.pi*sat((u-1.55)/4.45))**2
        if u<ENTRY:
            q=ease(3.35,6.,u);w=ease(6.,ENTRY,u)
            # Rear sole holds the starting location until the other heel lands.
            goal=flat(c,'R');z=c['liftR']
            for k,v in [('pitchR',-39*q),('toeR',a['toeR']),('flexR',17*q),('kneeR',a['kneeR'])]:
                c[k]=v*(1.-w)+c[k]*w
            start=flat(a,'R')-[0.,r]
            low(c,'R',(1.-w)*start+w*goal,z*w+.044*math.sin(math.pi*sat((u-6.)/2.))**2)
        return settle(c)
    def stop(self,u):
        a=self.key[2];b=self.rest;t=sat(u/8.)
        d=self.travel(EXIT+u)-self.travel(EXIT)
        post=2.+.90*(1.-math.exp(-u/.90))
        c=mix(self.walk(post),b,ease(0.,7.65,u))
        c['side']+=.053*math.sin(math.pi*sat(u/4.))**2-.05*math.sin(math.pi*sat((u-3.)/5.))**2
        c['height']-=.035*math.sin(math.pi*t)**2
        c['outL']+=(2.55 if self.human else 7.6)*math.sin(math.pi*sat(u/5.2))**2
        w=ease(0.,4.1,u)
        for k in ('stance','toe','knee','pitch','flex','stride'):
            n=k+'L';c[n]=a[n]*(1-w)+b[n]*w
        c['strideL']-=self.step*u*max(0.,1.-u/.75)**2
        c['liftL']=.086*math.sin(math.pi*sat(u/4.1))**2
        w=ease(4.15,7.6,u)
        c['pitchR']=a['pitchR']*(1.-ease(0.,1.3,u));c['flexR']=0.
        c['toeR']=a['toeR']*(1.-w)+b['toeR']*w
        q=flat(a,'R')-[0,d]
        low(c,'R',q*(1.-w)+flat(b,'R')*w,.051*math.sin(math.pi*sat((u-4.15)/3.45))**2)
        return settle(c)
    def passage(self,u):
        if u<ENTRY:return self.start(u)
        if u>EXIT:return self.stop(u-EXIT)
        return self.walk(u-ENTRY)
    def plan(self):
        samples=round(END*2)+1
        reuse={str(i):(i-round(ENTRY*2))%16 for i in range(samples) if ENTRY*2<=i<=EXIT*2}
        return dict(end=1+round(END*4),firstCycle=1+round(ENTRY*4),lastTouch=1+round(EXIT*4),
                    draws=[i for i in range(samples) if str(i) not in reuse],reuse=reuse,
                    rate=self.step/.08,stage='ground +Y. E profile moves right',
                    distance=self.travel(END),rootAt20ms=[self.travel(i*.25) for i in range(round(END*4)+1)])
