"""Editable contact and segment rig for the approved adult scorpion.

The walk and terminal paths describe body landmarks. They are not a skin
or a substitute for the archived shape states or accepted atlas. The only
points taken from Rest are eight distal foot groups and the high stinger.
No head, jaw, mesh modifier or historical Blender code is evaluated.
"""
from math import sin,cos,pi
import hashlib
import json

import numpy as np

from native_export import read,axes,save
from rad_contact import curve,profiles,contact,project,packed
from rigid_source import fingerprint


def smooth(t):
    u=np.clip(t,0.,1.)
    return u*u*(3-2*u)


def pose_spline(v,profile,angles,weight):
    """Reconstruct the original centreline and its cross-section rotation."""
    x,y,z=v.T
    phase=np.arctan2(z-.786,y-.48)
    phase=np.where((phase<0)&(y<.411)&(z>.58),phase+2*pi,phase)
    def interp(t):return np.interp(phase,profile['ANG'],t)
    ty,tz,a=curve(profile,angles)
    p=y-interp(profile['YC'])
    q=z-interp(profile['ZC'])
    angle=interp(a)
    c,s=np.cos(angle),np.sin(angle)
    u=interp(ty)+c*p-s*q
    w=interp(tz)+s*p+c*q
    m=weight*smooth((z-.30)/.20)*smooth((y-.30)/.18+(z-.42)*4.)
    return np.c_[x,u,w],m


def strike(profile,i,unwrapped=False):
    neutral=profile['theta']
    if unwrapped and i>=7:neutral=np.unwrap(neutral)
    back=profile['STRETCH_BACK']
    fwd=profile['STRIKE_FWD']
    high=profile['RECOIL_HIGH']
    if i<5:
        return [.55*neutral+.45*back,back,profile['VERTICAL_UP'],fwd,.78*fwd+.22*high][i]
    t=(i-4)/6
    if t<.45:
        u=t/.45
        return .5*(1-u)*(fwd+high)+u*high
    u=smooth((t-.45)/.55)
    # Blend to an equivalent continuous lift of the rest angles. Return
    # to the actual rest points at the end in the optional guide trial.
    return (1-u)*high+u*neutral


def turn(a,b,x,y,t):
    x,y=x-a,y-b
    return a+x*cos(t)-y*sin(t),b+x*sin(t)+y*cos(t)


def solve(rest,groups,part,profile,key,i):
    """Use the original rad coordinate convention until the final conversion."""
    v=rest*np.array([-1.,-1.,1.])
    x,y,z=v.T
    sign=np.sign(x)
    w=abs(x)
    leg=(groups>=0).astype(float)
    pad=leg*smooth((.285-z)/.24)
    stride=leg*smooth((w-.18)/np.where(groups==3,.21,.377))
    claw=(groups==-2).astype(float)
    tail=(groups==-1)*smooth((y-.43)/.32+(z-.35)*1.65)*smooth((z-.27)/.24+smooth((y-.5)/.33))
    result=v.copy()
    X,Y,Z=result.T
    def bend(angles,blend):
        shape,weight=pose_spline(v,profile,angles,blend)
        weight*=groups==-1
        result[:,1:]+=(shape[:,1:]-result[:,1:])*weight[:,None]
    neutral=profile['theta']
    tuck=.35*neutral+.65*profile['CROUCH_TUCK']
    if key=='Walk':
        a=i*pi/4
        t=((a+pi*(groups+(x>0))-.23*groups)/(2*pi))%1.
        swing=np.maximum(np.sin(2*pi*(t-.5)),0.)
        Y+=stride*(.132-.264*(1-abs(2*t-1)))-claw*(.04*cos(a)*sign)
        X+=sign*stride*.045*swing+(1-pad)*.014*sin(a)
        Z+=leg*(.025+pad*.064)*swing+(1-pad)*(.011*cos(2*a)+.014*x*sin(a))+claw*.03*sin(a+.4)*sign
        angle=tail*.047*sin(a-.7)
        Y[:],Z[:]=(.58+(Y-.58)*np.cos(angle)-(Z-.3)*np.sin(angle),
                   .3+(y-.58)*np.sin(angle)+(Z-.3)*np.cos(angle))
        X+=tail*.075*np.cos(a-.42*z)
    elif key in ('Strike','RecoilStudy'):
        study=key=='RecoilStudy'
        if not (study and i==10):bend(strike(profile,i,study),.85 if i==10 else 1.)
        shift=[0,0,0,-.12,-.09][i] if i<5 else -.05*(10-i)/6
        drop=[.03,.06,.04,.06,.04][i] if i<5 else 0.
        brace=[0,.03,-.02,-.08,-.05,-.03,-.01,0,0,0,0][i]
        Y+=(1-pad)*np.where(part==0,shift,brace)
        Z-=(1-pad)*drop*(part==0)
        if i<5:
            X+=claw*sign*[0,.05,-.06,-.10,-.07][i]
            Y+=claw*[.05,.07,-.04,-.10,-.07][i]
            Z+=claw*[0,.06,.12,-.05,0][i]
    elif key=='Hit':
        u=[.85,1.,.65,.35,.12,0.][i]
        a,b=turn(.38,.04,Y,Z,-.46*u)
        r=1-pad*np.where(y>.15,.9,.25)
        Y+=(a-Y)*r+.10*u*(1-pad)+claw*.14*u
        Z+=(b-Z)*r+claw*.28*u
        X+=claw*sign*.22*u
        bend((1-.45*u)*neutral+.45*u*profile['STRETCH_BACK'],.75*u)
    elif key=='Dodge':
        t=i/4
        u=smooth(t)
        Z*=1-.17*u
        Y-=(1-pad)*.09*u+claw*.20*u
        X+=sign*(stride*.05*u+claw*(sin(t*pi)*.13-t*t*.12))
        Z+=claw*(.10*sin(t*pi)-.04*u)
        bend((1-.65*u)*neutral+.65*u*profile['CROUCH_TUCK'],.85*u)
    elif key=='Fall' and i<4:
        u=(i+1)/4
        Y[:],Z[:]=turn(.45,.06,Y,Z,-.92*smooth(u))
        X+=claw*sign*.28*u
        Z+=claw*.18*u+pad*.16*u*(part!=0)
        bend((1-.5*u)*neutral+.5*u*profile['STRETCH_BACK'],.7*u)
        Z[:]=np.maximum(Z,.015)
    elif key in ('Fall','Supine'):
        u=1. if key=='Supine' else smooth((i-3)/4)
        X-=claw*sign*(.18*u-.22*(1-u))
        Y+=claw*.18*u
        Z-=claw*.14*u
        bend((1-u)*neutral+u*tuck,.9*u)
        X+=tail*.18*u-leg*sign*.24*u
        Z+=-tail*.24*u+pad*.14*u
        Y[:],Z[:]=turn(.4,.14,Y,Z,-.8*(1-u))
        X[:],Z[:]=turn(0,.24,X,Z,(pi+.14)*u)
        Z[:]=np.maximum(.015,np.where(Z<.02,.02+(Z-.02)*.22,Z))
    else:raise ValueError(key)
    if key in ('Fall','Supine'):Z+=.014-Z.min()
    return result*np.array([-1.,-1.,1.])


def spur(v,profile):
    mask=(v[:,2]>.62)&(v[:,1]<-.07)&(abs(v[:,0])<.3)
    pts=v[mask]
    a,_=pose_spline(pts*[-1.,-1.,1.],profile,profile['STRIKE_FWD'],1.)
    return pts[np.argmin(a[:,1])]


def collect(folder,profile):
    record=read(folder/'rest.json')
    parts=[]
    for i,item in enumerate(record['parts'].values()):
        with np.load(folder/('rest%d.npz'%i)) as raw:
            v=raw['v']
            if fingerprint(v)!=item['buffers']['v']:raise ValueError('Unexpected body')
            parts.append(v)
    rest={}
    parents={}
    groups=[]
    part=[]
    def add(j,p,pos,g=-3,id=0):
        rest[j]=np.array(pos,dtype='d')
        parents[j]=p
        groups.append(g)
        part.append(id)
    add('shell',None,[0,-.05,.282])
    for i,(y,z) in enumerate(zip(profile['YC'],profile['ZC'])):
        add('tail'+str(i),'tail'+str(i-1) if i else 'shell',[0,-y,z],-1)
    add('spur','tail10',spur(parts[0],profile),-1)
    for side,s in [('.L',-1),('.R',1)]:
        add('pincer'+side,'shell',[s*.384,.714,.169],-2)
        for pair,index in enumerate((1,0,2,0)):
            v=parts[index]
            mask=(s*v[:,0]>.34)&(v[:,2]<.025)
            if index==0:mask&=((v[:,1]<-.30) if pair==3 else ((v[:,1]>-.29)&(v[:,1]<.019)))
            pad=v[mask]
            if len(pad)<25:raise ValueError(('Insufficient distal cluster',pair,len(pad)))
            point=np.median(pad[pad[:,2]<=np.quantile(pad[:,2],.12)],axis=0)
            k=str(pair)+side
            add('coxa'+k,'shell',[s*.143,.118-pair*.132,.218])
            add('pad'+k,'coxa'+k,point,pair,index)
    return rest,parents,np.array(groups),np.array(part),contact(parts[0],profile)[0],record['sha256']


def export(root,out):
    folder=root/'masters/rad-history'
    path=folder/'render_rad3d.py'
    if hashlib.sha256(path.read_bytes()).hexdigest()!='1ac3ab37275c5f2394b9bac46ed93409433021d1d44c907e4485d0d67fc2a7a8':
        raise ValueError('Unknown tail profile')
    profile=profiles(path)
    profile['theta']=np.arctan2(np.gradient(profile['ZC']),np.gradient(profile['YC']))
    rest,parents,g,part,contact_point,source=collect(folder,profile)
    base=axes(rest,parents)
    clocks=dict(Walk=([77.5]*8,{},'Two 310 ms steps'),Strike=([250/3]*3+[75]+[55]*7,{'3':'Contact'},'250 ms'),
                Dodge=([145/4]*4+[57]*5,{},'Defensive duck'),Hit=([61]*6,{},'Hit recoil'),
                Fall=([50]*8,{},'Rear terminal strip'),Supine=([60],{},'Body hold before spread'))
    clocks['RecoilStudy']=clocks['Strike']
    clips={}
    report={}
    for key,(ms,_,_) in clocks.items():
        outposes=[]
        marks=[]
        for i in range(len(ms)):
            idx=min(i,8-i) if key=='Dodge' else i
            xyz=solve(base[:,:3,3],g,part,profile,key,idx)
            frame=axes(dict(zip(rest,xyz)),parents)
            delta=frame@np.linalg.inv(base)
            outposes.append(delta)
            marks.append(xyz)
        clips[key]=np.stack(outposes)
        points=np.stack(marks)
        tip=points[:,list(rest).index('spur')]
        result=dict(spur=tip.tolist(),floor=points[:,:,2].min(1).tolist(),
                    steps_m=np.linalg.norm(np.diff(tip,axis=0),axis=1).tolist())
        if key in ('Strike','RecoilStudy'):
            err=float(np.max(abs(tip[3]-contact_point)))
            if err>1e-7:raise ValueError(('Incorrect spur',err))
            result.update(impact=packed(project(tip[3])).tolist(),contact_error=err)
        if key=='Walk':
            result['pads']={n:points[:,j].tolist() for j,n in enumerate(rest) if n.startswith('pad')}
        report[key]=result
    if (not np.array_equal(clips['Strike'][:7],clips['RecoilStudy'][:7]) or
            max(report['RecoilStudy']['steps_m'][6:])>=max(report['Strike']['steps_m'][6:])):
        raise ValueError('Recoil trial must preserve wind-up and reduce peak return travel')
    save(out,'Radscorpion',parents,base,clips,clocks,source,
         'Independent segment guides. Eight measured pads, sampled spur, estimated shell, hip and claw pivots. '
         'Terminal floor uses marker support only. RecoilStudy is a test of continuous angles. No skin or atlas change.')
    (out/'contacts.json').write_text(json.dumps(report,indent=1)+'\n')
