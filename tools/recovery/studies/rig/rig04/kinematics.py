"""Single fixed bind skeleton. Distances in m, controls in degrees.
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
def rest04(study):
    rest=study['bones']
    def segment(name,x,y,z,x2,y2,z2):
        rest[name]=[[x,y,z],[x2,y2,z2],rest[name][2]]
    segment('torso',0,0,1.071,0,0,1.532)
    segment('neck',0,0,1.532,0,0,1.610)
    segment('head',0,0,1.610,0,0,1.89)
    for s,j in SIDES:
        segment('clavicle.'+s,0,0,1.532,.300*j,0,1.532)
        segment('arm.'+s,.300*j,0,1.532,.300*j,0,1.205)
        segment('forearm.'+s,.300*j,0,1.205,.300*j,0,.903)
        segment('hand.'+s,.300*j,0,.903,.300*j,0,.759)
        segment('plate.'+s,.274*j,0,1.532,.274*j,.16,1.532)
        segment('thigh.'+s,.136*j,0,.991,.136*j,0,.540)
        segment('shin.'+s,.136*j,0,.540,.136*j,0,.078)
        segment('foot.'+s,.136*j,0,.078,.136*j,.151,.078)
        segment('IK.'+s,.136*j,0,.078,.136*j,.23,.078)
        segment('pole.'+s,.136*j,.86,.540,.136*j,1.02,.540)
        segment('toe.'+s,.136*j,.151,-.011,.136*j,.291,-.011)
    return dict(rest=rest,cfg=dict(walk=dict(heel=-.12,toe=.285)))

# Rear and front support flats, in the planes of the actual outsole.
SOLE=.125
HEELY=-.120
TOEY=.290
BALL=.151
DROP=.089
def footheight(pitch,flex):
    a=rad(pitch);b=rad(pitch+flex)
    A=-SOLE*cos(a)+min(HEELY*sin(a),BALL*sin(a))
    B=BALL*sin(a)-DROP*cos(a)-(SOLE-DROP)*cos(b)+min(0.,(TOEY-BALL)*sin(b))
    return -min(A,B)

class Bones:
    def __init__(self,bind):
        self.cfg=bind['cfg'];self.rest={b:np.array(data[0]) for b,data in bind['rest'].items()}
        self.names=list(self.rest);self.index={k:i for i,k in enumerate(self.rest)}
        self.parents={b:data[2] for b,data in bind['rest'].items()}
        self.delta={b:p-self.rest.get(self.parents[b],0) for b,p in self.rest.items()}
        self.thigh=np.linalg.norm(self.delta['shin.R']);self.shin=np.linalg.norm(self.delta['foot.R'])
    def solve(self,c):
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
        mark('crown','head',(0,.047,.299));mark('visor','head',(0,.180,.121))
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
            setbone(b('hand'),fore@ry(j*4)@rx(-3.))
            # Independent target and pole on the same chain at each keyed instant.
            pitch=u('pitch');yaw=u('toe');f=rz(yaw)@rx(pitch)
            h,t=self.cfg['walk']['heel'],self.cfg['walk']['toe']
            z=footheight(pitch,u('flex'))+u('lift')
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
            mark('heel'+s,b('foot'),(0,HEELY,-SOLE))
            mark('toe'+s,b('toe'),(0,TOEY-BALL,-SOLE+DROP))
            mark('glove'+s,b('hand'),(-.023*j,.019,-.152))
        mats=np.array([np.column_stack((ro[b],pt[b]-ro[b]@rest[b])) for b in rest])
        return mats,pt,feat,joints,diagnostics
