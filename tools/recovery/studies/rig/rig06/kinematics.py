"""Single fixed bind skeleton. Distances in shared scene units, controls in degrees.
All six views of a pose share one set of local bone transforms. No IK across
neighboring drawings or time, no fitting of the camera or limb lengths.
"""
import math,json
import numpy as np
from math import sin,cos,radians as rad
BEARINGS='NE E SE SW W NW'.split()
YAW=[150,90,30,-30,-90,-150]
SIDES=[('R',1),('L',-1)]
def rx(u):
    a=rad(u);c=cos(a);s=sin(a)
    return np.array(((1,0,0),(0,c,-s),(0,s,c)))
def ry(u):
    a=rad(u);c=cos(a);s=sin(a)
    return np.array(((c,0,s),(0,1,0),(-s,0,c)))
def rz(u):
    a=rad(u);c=cos(a);s=sin(a)
    return np.array(((c,-s,0),(s,c,0),(0,0,1.)))
def camera(yaw,scale=1):
    a=rad(22.5)
    mat=np.array([[-104.,0,0],[0,104*sin(a),-104*cos(a)],[0,cos(a),sin(a)]])@rz(yaw)
    return np.column_stack([mat,[160.,245.,0.]])*np.array([scale,scale,1.])[:,None]
VIEWS=np.stack([camera(y) for y in YAW])
def unit(u):return u/max(1e-12,np.linalg.norm(u))
# Recalibrate the neutral bind once, including short toe roll about a low metatarsal joint.
# All length changes happen here, before either wardrobe is built.
BASE=.991
ACRO=1.515
UP=.300
FORE=.287
WRIST=ACRO-UP-FORE
HIP=.121
SHOULDER=.224
BACK=-.024
THIGH=.444
SHIN=.451
NECK=1.593
BALL=.113
DROP=.059
def rest05(study):
    rest=study['bones']
    def seg(name,x,y,z,s,t,u):
        rest[name]=[[x,y,z],[s,t,u],rest[name][2]]
    seg('torso',0,0,1.071,0,0,ACRO)
    seg('neck',0,0,ACRO,0,0,NECK)
    seg('head',0,0,NECK,0,0,NECK+.251)
    for side,j in SIDES:
        x=j*SHOULDER;h=HIP*j
        k=BASE-THIGH;ank=k-SHIN
        def limb(name,*args):seg(name+'.'+side,*args)
        limb('clavicle',0,0,ACRO,x,BACK,ACRO)
        limb('arm',x,BACK,ACRO,x,BACK,ACRO-UP)
        limb('forearm',x,BACK,ACRO-UP,x,BACK,WRIST)
        limb('hand',x,BACK,WRIST,x,BACK,WRIST-.145)
        limb('plate',j*.274,0,ACRO,j*.274,.16,ACRO)
        limb('thigh',h,0,BASE,h,0,k)
        limb('shin',h,0,k,h,0,ank)
        limb('foot',h,0,ank,h,BALL,ank)
        limb('IK',h,0,ank,h,.23,ank)
        limb('pole',h,.86,k,h,1.02,k)
        limb('toe',h,BALL,ank-DROP,h,.24,ank-DROP)
    return dict(rest=rest,cfg={'walk':{'heel':-.120,'toe':.281}})
# Contact flats for two real soles. Same bones and metatarsal pivot.
SOLE=.125
HEELY=-.118
TOEY=.275
def flats(human=False):
    return (.089,-.062,.171) if human else (SOLE,HEELY,TOEY)
def footheight(pitch,flex,human=False):
    sole,heel,toe=flats(human)
    a=rad(pitch);b=rad(pitch+flex)
    # Convex support of the two actual bottom profiles. Heel, shank and
    # rocker are evaluated separately around the common ball joint. Numbers
    # are measured in the frozen bind at the full-weight tread vertices.
    u,v=sin(a),cos(a);s,t=sin(b),cos(b)
    oy=BALL*u-DROP*v
    if human:
        A=min(-.078*u-.08*v,-.062*u-.089*v,-.021*u-.089*v,.011*u-.0889529*v,.084*u-.0851676*v)
        B=oy+min(.037*s-.030*t,.058*s-.030*t,.077*s-.023*t,.093*s-.0160778*t)
        # The leather bridges the ball with two blended rows.
        C=.771893*(.105*u-.088077*v)+.228107*(oy-.008*s-.029077*t)
        D=.055393*(.128*u-.089*v)+.944607*(oy+.015*s-.03*t)
        return -min(A,B,C,D)
    A=min(-.138*u-.114*v,-.134514*u-.119*v,-.118*u-.125*v,.111*u-.125*v)
    B=oy+min(.002*s-.066*t,.162*s-.066*t,.19327*s-.0609729*t,.196*s-.0567836*t)
    return -min(A,B)

class Bones:
    def __init__(self,bind):
        self.cfg=bind['cfg'];self.rest={b:np.array(data[0]) for b,data in bind['rest'].items()}
        self.names=list(self.rest);self.index={k:i for i,k in enumerate(self.rest)}
        self.parents={b:data[2] for b,data in bind['rest'].items()}
        self.delta={b:p-self.rest.get(self.parents[b],0) for b,p in self.rest.items()}
        self.thigh=np.linalg.norm(self.delta['shin.R']);self.shin=np.linalg.norm(self.delta['foot.R'])
    def solve(self,c):
        human=c.get('human',False);sole,heel,toe=flats(human)
        ro={};pt={};feat={};diagnostics={};joints={};rest=self.rest;parent=self.parents
        def setbone(b,rot,pos=None):
            ro[b]=rot;pt[b]=np.asarray(pos if pos is not None else pt[parent[b]]+ro[parent[b]]@self.delta[b])
        def local(b,v):return pt[b]+ro[b]@v
        def mark(tag,b,v):feat[tag]=local(b,v)
        setbone('ground',np.eye(3),(0.,0.,0.))
        setbone('pelvis',rz(c['hips'])@ry(c['bank']),(c['side'],c['advance'],c['height']))
        setbone('torso',rz(c['twist'])@ry(c['tilt'])@rx(-c['lean']))
        setbone('neck',rz((c['twist']+c['gaze'])/2)@rx(-c['lean']*.45))
        setbone('head',rz(c['gaze'])@rx(-c['nod'])@ry(c['ear']))
        for k in ['pelvis','neck','head']:joints[k]=pt[k]
        feat['pelvis']=pt['pelvis']
        mark('crown','head',(0,.011,.266) if human else (0,.041,.311));mark('visor','head',(0,.180,.121))
        mark('vent','torso',(0,-.246,.379));mark('belt','pelvis',(0,.185,.119))
        for s,j in SIDES:
            b=lambda n:n+'.'+s
            u=lambda n:c[n+s]
            plate=ro['torso']@rz(j*u('reach'))@ry(-j*u('shrug'))
            setbone(b('clavicle'),plate)
            # Independent yaw lets the rear mounting tab clear the fan casting.
            swivel=rz(j*(c.get('mount'+s,u('reach'))-u('reach')))
            mantle=ro['torso']@rz(j*u('reach'))@swivel@ry(-j*(u('shrug')+u('shell')))
            setbone(b('plate'),mantle@rx(.125*(u('arm')+16)))
            if 'travel'+s in c:
                pt[b('plate')]+=ro['torso']@np.array([j*u('travel'),0,0])
            arm=plate@ry(-j*u('out'))@rx(u('arm'))@rz(j*u('turn'))
            setbone(b('arm'),arm)
            fore=arm@ry(j*u('in'))@rx(u('bend'))
            setbone(b('forearm'),fore)
            setbone(b('hand'),fore@ry(j*c.get('adduct'+s,4))@rx(c.get('palm'+s,-3.))@rz(j*c.get('pronate'+s,0)))
            # Independent target and pole on the same chain at each keyed instant.
            pitch=u('pitch');yaw=u('toe');f=rz(yaw)@rx(pitch)
            h,t=self.cfg['walk']['heel'],self.cfg['walk']['toe']
            z=footheight(pitch,u('flex'),human)+u('lift')
            foot=np.array([j*u('stance'),u('stride'),z])
            hip=pt['pelvis']+ro['pelvis']@self.delta[b('thigh')]
            v=foot-hip;dist=np.linalg.norm(v);axis=unit(v)
            L,U=self.thigh,self.shin;gap=min(dist,L+U-.0016)
            diagnostics['reach'+s]=dist-gap
            dx=(L*L-U*U+gap*gap)/(2*gap)
            toward=rz(-j*u('knee'))@np.array([0.,1.,0.])
            plane=unit(toward-axis*axis.dot(toward))
            knee=hip+axis*dx+plane*math.sqrt(max(0.,L*L-dx*dx))
            fixed=hip+axis*gap
            right=unit(np.cross(axis,plane))
            def segment(origin,dest):
                up=unit(origin-dest)
                return np.stack((right,np.cross(up,right),up),axis=1)
            setbone(b('thigh'),segment(hip,knee))
            if b('bracket') in self.index:
                setbone(b('bracket'),ro[b('thigh')]@ry(j*c.get('bracket',0.)))
            setbone(b('shin'),segment(knee,fixed))
            setbone(b('foot'),f);setbone(b('toe'),f@rx(u('flex')))
            setbone(b('IK'),f,fixed);setbone(b('pole'),np.eye(3),knee+plane*.8)
            for key,bname in [('hip','thigh'),('knee','shin'),('ankle','foot'),('toe','toe'),('shoulder','arm'),('elbow','forearm'),('wrist','hand')]:
                joints[key+s]=pt[b(bname)]
            mark('shoulder'+s,b('plate'),(j*.237,-.022,.139))
            mark('elbow'+s,b('forearm'),(j*.093,0,0))
            mark('wrist'+s,b('hand'),(0,0,0))
            mark('knee'+s,b('shin'),(0,.139,-.048))
            mark('ankle'+s,b('foot'),(.057*j,0,0))
            mark('heel'+s,b('foot'),(0,heel,-sole))
            mark('toe'+s,b('toe'),(0,toe-BALL,-sole+DROP))
            mark('glove'+s,b('hand'),(-.023*j,.019,-.152))
        mats=np.array([np.column_stack((ro[b],pt[b]-ro[b]@rest[b])) for b in rest])
        return mats,pt,feat,joints,diagnostics
