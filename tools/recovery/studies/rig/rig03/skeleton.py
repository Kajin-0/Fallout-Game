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
        mark('crown','head',(0,.041,.334*1.055));mark('visor','head',(0,.1947,.17935))
        mark('vent','torso',(0,-.236,.454*.847));mark('belt','pelvis',(0,.17*1.045,.193*.803))
        for s,j in SIDES:
            b=lambda n:n+'.'+s
            u=lambda n:c[n+s]
            plate=ro['torso']@rz(j*u('reach'))@ry(-j*u('shrug'))
            setbone(b('clavicle'),plate)
            setbone(b('plate'),plate@ry(-j*u('shell'))@rx(.16*u('arm')))
            arm=plate@ry(-j*u('out'))@rx(u('arm'))@rz(j*u('turn'))
            setbone(b('arm'),arm)
            fore=arm@ry(j*u('in'))@rx(u('bend'))
            setbone(b('forearm'),fore)
            setbone(b('hand'),fore@ry(j*3)@rx(-4.))
            # Independent target and pole on the same chain at each keyed instant.
            pitch=u('pitch');yaw=u('toe');f=rz(yaw)@rx(pitch)
            h,t=self.cfg['walk']['heel'],self.cfg['walk']['toe']
            z=.12*cos(rad(pitch))-min(h*sin(rad(pitch)),t*sin(rad(pitch)))+u('lift')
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
            setbone(b('foot'),f);setbone(b('toe'),f)
            setbone(b('IK'),f,fixed);setbone(b('pole'),np.eye(3),knee+plane*.8)
            for key,bname in [('hip','thigh'),('knee','shin'),('ankle','foot'),('toe','toe'),('shoulder','arm'),('elbow','forearm'),('wrist','hand')]:
                joints[key+s]=pt[b(bname)]
            mark('shoulder'+s,b('plate'),(j*.184*.865,0,.127*.98+.074))
            mark('elbow'+s,b('forearm'),(j*(.088*.76+.091),0,0))
            mark('wrist'+s,b('hand'),(j*.088*.6,0,0))
            mark('knee'+s,b('shin'),(.027*j,.115*1.025,-.052))
            mark('ankle'+s,b('foot'),(.027*j,0,.012))
            mark('heel'+s,b('foot'),(.027*j,h,-.12));mark('toe'+s,b('toe'),(.027*j,t-.158,-.12))
            mark('glove'+s,b('hand'),(.073*j,.013,-.116))
        mats=np.array([np.column_stack((ro[b],pt[b]-ro[b]@rest[b])) for b in rest])
        return mats,pt,feat,joints,diagnostics
def controls(i):
    d={};spec={}
    def ctrl(name,v,std,lo,hi):
        d[name]=v[i] if isinstance(v,list) else v
        spec[name]=[std,lo,hi]
    ctrl('side',[-.012,-.008,0,.012,.015,.01,0,-.01],.025,-.05,.05)
    ctrl('advance',-.018,.038,-.09,.08)
    ctrl('height',[.973,.963,.943,.957,.973,.964,.938,.959],.035,.875,1.025)
    ctrl('hips',[2,10,18,14,1,-10,-18,-12],8,-32,32)
    ctrl('bank',0,3,-6,6)
    ctrl('twist',[-6,-13,-20,-16,-8,7,15,9],9,-30,30)
    ctrl('tilt',0,4,-9,9);ctrl('lean',[4,5,8,4,3,5,8,6],5,-3.5,15)
    ctrl('gaze',0,7,-14,14);ctrl('nod',3,6,-9,18);ctrl('ear',0,4,-8,8)
    for side,j in SIDES:
        def var(n,v,s,l,h):
            if isinstance(v,list):v=v if j==1 else v[4:]+v[:4]
            ctrl(n+side,v,s,l,h)
        var('reach',0,5,-9,9);var('shrug',0,6,-9,12)
        var('shell',-2,7,-15,12)
        var('arm',[-8,-14,-19,-16,-11,2,8,2],10,-34,22)
        var('bend',17,8,3,42);var('out',12,5,3,24);var('in',13,5,2,24)
        var('turn',0,9,-19,19)
        var('stride',[-.11,.17,.434,.183,-.042,-.232,-.48,-.262],.054,-.62,.55)
        var('stance',.13,.03,.056,.205)
        var('knee',8,11,-17,33)
        var('lift',[.046,.018,0.,0.,0.,0.,.012,.036],.024,0,.113)
        var('pitch',[-35,-4,14,3,0,-9,-44,-34],11,-57,26)
        var('toe',-j*5,9,-21,21)
    return d,spec
