"""Articulate the supplied gecko from its own stance and action silhouettes."""
import math
import numpy as np
from scipy.spatial.transform import Rotation

from rigid_source import transform


def rot(x=0,y=0,z=0):
    return Rotation.from_euler('xyz',[x,y,z],degrees=True).as_matrix()


def unit(v):
    n=np.linalg.norm(v)
    if n<1e-9:raise ValueError('Undefined axis')
    return v/n


def toward(a,b):
    first,second=unit(a),unit(b)
    axis=np.cross(first,second)
    angle=np.arctan2(np.linalg.norm(axis),first@second)
    if angle<1e-9:return np.eye(3)
    return Rotation.from_rotvec(unit(axis)*angle).as_matrix()


def wide_chain(hip,knee,hock,p,q,sign):
    # A splayed pole prevents the knees from crossing the abdomen when
    # the foot extends behind the pelvis, without elongating either link.
    u=unit(q-p)
    d=np.linalg.norm(q-p)
    a=np.linalg.norm(knee-hip)
    b=np.linalg.norm(hock-knee)
    if not abs(a-b)+.001<d<a+b-.001:raise ValueError('Unreachable hindlimb')
    projection=(d*d+a*a-b*b)/(2*d)
    axis=np.array([sign*1.15,1.,-.43])
    pole=unit(axis-u*(u@axis))
    bend=p+u*projection+pole*np.sqrt(a*a-projection**2)
    return (toward(knee-hip,bend-p),p),(toward(hock-knee,q-bend),bend)


def script():
    # Durations are an authored preview rhythm. Captions on original 115
    # call the two attacks Kick and Punch. Only their order is observed.
    return dict(
        Idle=dict(keys=16,period=138,block=0),
        Walk=dict(keys=15,period=64,block=1,sheet=28,stride=.81,duty=.54,contact=3.4),
        Run=dict(keys=11,period=45,block=9,sheet=27,stride=1.52,duty=.36,contact=1.2),
        Bite=dict(keys=12,period=78,block=8,sheet=23,
            pitch=[10,17,-4,-21,-37,-48,-42,-35,-22,-11,-5,-2],
            look=[21,28,13,2,-5,-17,-14,-9,-3,0,3,1],
            drive=[0,-.02,0,.042,.089,.119,.098,.061,.042,.014,.006,0],
            lift=[.01,.032,.016,.006,-.014,-.021,-.029,-.018,-.01,0,0,0],impact=5),
        Claw=dict(keys=12,period=80,block=7,sheet=24,
            pitch=[8,14,-3,-22,-34,-39,-36,-30,-24,-14,-8,-2],
            look=[12,18,12,2,-5,-11,-9,-9,-6,-4,-1,0],
            drive=[0,-.015,0,.046,.09,.108,.096,.088,.046,.03,.017,0],
            lift=[.012,.032,.014,0,-.016,-.021,-.012,-.018,-.015,-.01,0,0],
            sweep=[-35,-59,-70,-52,-8,34,53,40,7,-9,-3,0],
            strike=[0,.13,.41,.72,.94,1,.92,.79,.61,.32,.08,0],impact=5),
        Back=dict(keys=3,period=97,block=10),
        Pool=dict(keys=1,period=1300,block=33,sheet=25),
        Prone=dict(keys=1,period=1300,block=25))


class Body:
    def __init__(self,rig):
        self.rig=rig
        self.rest=rig.rest

    def add(self,j,r):
        parent=self.rig.parents[j]
        m,p=self.joints[parent]
        self.joints[j]=r,p+m@(self.rest[j]-self.rest[parent])

    def tail(self,k,i,t,c):
        run=k=='Run'
        walking=k in ('Walk','Run')
        for j in range(8):
            u=j/7
            phase=t-u*2.6
            if walking:
                # The bend wave reaches the tip after the hips change side.
                yaw=(15 if run else 11)*np.sin(phase)*(1+.34*u)
                pitch=(-20 if run else -1.5)*(.43+u)+3*np.cos(phase*2)
            elif k=='Idle':
                pitch=2*np.sin(phase)
                yaw=6*np.cos(phase)*(1+.6*u)
            else:
                pitch= -.23*(c['look'][i])+.14*c['pitch'][i]
                yaw=-.32*c.get('sweep',[0]*12)[i]*u+4*np.sin(phase)
            self.add('tail'+str(j),rot(pitch,0,yaw))

    def feet(self,k,i,c):
        gait=k in ('Walk','Run')
        for s,side in [(-1,'.L'),(1,'.R')]:
            thigh,shin,hock,pad=[a+side for a in ('thigh','shin','hock','pad')]
            self.add(thigh,np.eye(3))
            upper=self.joints[thigh][1]
            ankle=self.rest[hock].copy()
            heel=claw=np.eye(3)
            if gait:
                phase=((i-c['contact'])/c['keys']+(s<0)*.5)%1
                duty=c['duty']
                stride=c['stride']
                dy=stride*(duty*.5-phase)
                if phase>duty:
                    u=(phase-duty)/(1-duty)
                    dy+=stride*u*u*(3-2*u)
                    lift=np.sin(np.pi*u)**2
                    ankle[2]+=lift*(.101 if k=='Run' else .051)
                    ankle[0]+=s*.016*lift
                    heel=rot(-5*lift)
                    claw=rot(-8*lift*np.cos(np.pi*u))
                ankle[1]+=dy
            self.joints[thigh],self.joints[shin]=wide_chain(
                self.rest[thigh],self.rest[shin],self.rest[hock],upper,ankle,s)
            self.joints[hock]=heel,ankle
            self.add(pad,claw)

    def arms(self,k,i,t,c,lean,yaw):
        for s,side in [(-1,'.L'),(1,'.R')]:
            swing=math.cos(t)*s
            if k=='Idle':
                upper=rot(2*swing,-2*swing,3*math.sin(t))
                lower=rot(4*swing,-s*4,2*math.sin(t))
                hand=rot(2*swing,0,3*math.cos(t))
            elif k in ('Walk','Run'):
                amp=1 if k=='Walk' else 1.65
                upper=rot(-8+10*amp*swing,-11*s,-s*4)
                lower=rot(-8+6*swing,0,yaw*.8-s*7)
                hand=rot(-6-9*swing,s*2,yaw*1.5)
            elif k=='Bite':
                u=max(0.,c['drive'][i]/.119)
                upper=rot(-8-12*u,-s*22*u,-s*10*u)
                lower=rot(-8*u,0,-s*36*u)
                hand=rot(-11*u,s*13*u,-s*28*u)
            else:
                u=c['strike'][i]
                if s>0:
                    sweep=c['sweep'][i]
                    upper=rot(-4-12*u,-s*22*u,sweep*.38-18*u)
                    lower=rot(14*u-41*u*u,0,sweep*.85)
                    hand=rot(20*u-49*u*u,-s*16*u,sweep*1.13)
                else:
                    upper=rot(-7-15*u,-s*21*u,-s*13*u)
                    lower=rot(-6*u,0,-s*39*u)
                    hand=rot(-18*u,s*8*u,-s*18*u)
            for j,r in zip(['upper','fore','claw'],[upper,lower,hand]):self.add(j+side,r)

    def upright(self,k,i,c):
        t=2*np.pi*i/c['keys']
        x=dy=lift=bank=yaw=0.
        if k in ('Walk','Run'):
            t=2*np.pi*(i-c['contact'])/c['keys']
            run=k=='Run'
            x=(.023 if run else .031)*np.sin(t)
            yaw=(10 if run else 7)*np.cos(t)
            bank=-4*np.sin(t)
            wave=-np.cos(2*t)
            lift=.019*(wave-1) if not run else .031+.034*wave
            lean=(-15 if run else -4)+2*wave
            look=(-5 if run else 0)+2*np.sin(t*2)
        elif k=='Idle':
            lift=.007*np.sin(t)
            lean=1.8*np.cos(t)
            look=3*np.sin(t-.8)
            yaw=5*np.sin(t)
        else:
            lean=c['pitch'][i]
            look=c['look'][i]
            dy=c['drive'][i]
            lift=c['lift'][i]
            if k=='Claw':
                yaw=c['sweep'][i]*.38
                x=-.034*c['strike'][i]
                bank=7*c['strike'][i]
        self.joints={'pelvis':(rot(.40*lean,bank*.7,-yaw*.62),
                               self.rest['pelvis']+[x,dy,lift])}
        self.add('abdomen',rot(lean*.78,bank,yaw*.6))
        self.add('thorax',rot(lean,bank,yaw))
        self.add('neck',rot(lean*1.19,bank*.9,yaw*.6))
        self.add('head',rot(look,bank*.25,yaw*.44))
        self.tail(k,i,t,c)
        self.feet(k,i,c)
        self.arms(k,i,t,c,lean,yaw)

    def rest_on_ground(self,k,i):
        front=k=='Prone'
        a=1 if k!='Back' else [.17,.61,1.][i]
        twist=(3 if front else 7)*a
        self.joints={'pelvis':(rot((-33 if front else 124 if a==1 else 104)*a,twist,0),
                              self.rest['pelvis']+[0,-.05*a,0])}
        for j,angle in zip(('abdomen','thorax','neck','head'),
                           ([-91,-89,-63,-7] if front else [109,115,104,130])):
            self.add(j,rot(angle*a,twist,0))
        for j in range(8):
            turn=-1.8*j if front else -[12,24,40,56,61,67,72,77][j]
            pitch=4-j if front else (177.+1.1*j if i==2 or k=='Pool' else (-6+j)*a)
            if not front:
                if a==1:
                    pitch=[161,183,176,167,161,159,157,153][j]
                    turn*=[.22,.73,1,1,1,1,1,1][j]
                else:
                    pitch=[87,6,-11,-11,-9,-5,-5,-5][j]*a
                    turn=[0,35,64,82,100,110,126,137][j]
            self.add('tail'+str(j),rot(pitch,twist*(1-j/7),turn*a))
        for s,side in [(-1,'.L'),(1,'.R')]:
            angles=[-145,-18,-121,-162,-52,11,14] if front else [78,130,98,76,116,68,55]
            for n,(bone,angle) in enumerate(zip(['thigh','shin','hock','pad','upper','fore','claw'],angles)):
                bend=-s*(10 if n<=3 else 24)*a
                spread=s*(23 if n<=3 else -25)*a if front else -s*(7 if n<=3 else 26)*a
                r=rot((angle+s*4)*a,bend,spread)
                if not front and n==4:r=rot(102*a,twist-s*8*a,-s*5*a)
                if not front and n==5:r=rot((88+4*s)*a,-s*14*a,-s*34*a)
                if not front and n==6:r=rot((88+4*s)*a,-s*9*a,-s*28*a)
                self.add(bone+side,r)

    def solve(self,k,i,c):
        if k in ('Back','Pool','Prone'):self.rest_on_ground(k,i)
        else:self.upright(k,i,c)
        mat=self.rig.matrix(self.joints)
        mat[:,1,3]-=.215
        return mat

    def landmarks(self,mat):
        points={'snout':('head',[0,.942,.884]),'tail_tip':('tail7',[0,-.949,.19]),
                'tip.R':('claw.R',[.254,.768,.44]),'tip.L':('claw.L',[-.254,.768,.44])}
        pose={j:transform(self.rest[j],m) for j,m in zip(self.rig.names,mat)}
        for key,(bone,v) in points.items():
            pose[key]=transform(np.array(v),mat[self.rig.names.index(bone)])
        length=max(abs(np.linalg.norm(pose[j]-pose[p])-np.linalg.norm(self.rest[j]-self.rest[p]))
                   for j,p in self.rig.parents.items() if p)
        if length>1e-10:raise ValueError('Altered link length')
        return dict(joints={j:v.tolist() for j,v in pose.items()},max_length_error=length)
