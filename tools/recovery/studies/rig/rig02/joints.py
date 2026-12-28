"""Fast knee-pole and clearance probes, subsequently checked on Blender's result.
Capsules are a conservative warning at silhouette scale, not a cloth simulation.
"""
from common import *
import numpy as np, gait as G
from itertools import product
def knee(c,q,j):
    a,w,n=c['body'],c['walk'],c['neutral']
    ankle=np.array(q['feet'][j][:3])
    hip=np.array(G.add(q['pelvis'],(*G.rotate(j*a['span'],0,q['py']),0)))
    aim=ankle-hip
    dist=np.linalg.norm(aim);axis=aim/dist
    h=(a['thigh']**2-a['shin']**2+dist**2)/(2*dist)
    pole=np.array(G.pole(c,q,j))-hip
    pole-=axis*np.dot(axis,pole)
    pole/=max(1e-9,np.linalg.norm(pole))
    return hip+axis*h+math.sqrt(max(0,a['thigh']**2-h*h))*pole
def ground(q,vec):return (*G.rotate(*vec[:2],q['yaw']),vec[2])
def warn(c,q,b):
    x,y=q['feet'][-1][:2];u,v=q['feet'][1][:2]
    angle=G.deg(G.atan2(v-y,u-x))
    sep=G.turnAngle(q['py'],angle,1)
    l,r=knee(c,q,-1),knee(c,q,1)
    L=np.array(q['feet'][-1][:3]);R=np.array(q['feet'][1][:3])
    # Closest distance across the medial sides of the two greaves.
    coords=np.linspace(0,1,7)[:,None]
    wl=L+(l-L)*coords;wr=R+(r-R)*coords
    tibia=np.min(np.linalg.norm(wl[None]-wr[:,None],axis=2))
    # Axis of the boot above the outsole, inset from both tips by its radius.
    ll,rr=[np.asarray(G.plate(q['feet'][j],-.044,.134,j,c['armor']['shoeOut'])) for j in (-1,1)]
    for box,j in [(ll,-1),(rr,1)]:
        t=G.rad(q['feet'][j][3])
        d=G.rotate(0,-.063*G.sin(t),q['feet'][j][4])
        box+=np.array([*d,.063*G.cos(t)])
    ls=ll[0]+(ll[1]-ll[0])*coords
    rs=rr[0]+(rr[1]-rr[0])*coords
    boot=np.min(np.linalg.norm(ls[None]-rs[:,None],axis=2))
    return np.array([np.linalg.norm(l-r),tibia,boot,np.linalg.norm(L-R),sep])
def report(c,h,mode,show=False,source='bridge'):
    values=[];legend=[];hip=[];body=[]
    for a,d,s in product(range(6),range(6),range(1 if mode=='start' else 2)):
        label=f'{HEAD[a]}-{HEAD[d]}-{"R" if s else "L"}'
        qs=G.track(c,a,d,s,h,mode,source)
        motion=[]
        for i,q in enumerate(qs):
            row=warn(c,q,s)
            legend.append(label+'@'+str(i*10));values.append(row)
            hip.append(q['pelvis'][2])
            motion.append(G.project(c,ground(q,q['pelvis']),h))
            if show and (a,d,s) in [(2,0,0),(1,3,0),(4,0,0)] and i in (6,8,10,12,14,16,18,20):
                print(legend[-1],np.round(row,2),round(q['yaw']),round(q['py']))
        body.extend(np.r_[np.zeros(2),np.linalg.norm(np.diff(motion,2,axis=0),axis=1)])
    data=np.array(values);result={}
    for j,(name,threshold) in enumerate(zip(['knee','shin','boot','ankle'],[.195,.178,.170,.18])):
        v=data[:,j];i=np.argmin(v)
        result[name]=[round(float(v[i]),4),legend[i],int(np.sum(v<threshold))]
    i=np.argmin(hip);j=np.argmax(body)
    result['minHip']=[round(float(hip[i]),4),legend[i]]
    result['hipJerk']=[round(float(body[j]),3),legend[j]]
    return result
if __name__=='__main__':
    c=read(sys.argv[1])
    for h in [214,148,96]:
        for mode in ['walk','start']:print(h,mode,report(c,h,mode,'--show' in sys.argv and mode=='start' and h==214))
