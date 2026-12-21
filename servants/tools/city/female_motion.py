"""Vault13Female key poses. All landmarks use the original model's own units."""
import numpy as np
from scipy.sparse import coo_matrix,diags
from scipy.spatial.transform import Rotation
from rig_city import groups,ramp,rot,turn,unit,quat
from camera_city import O,Camera
from PIL import Image
from math import sin,cos,radians,pi
import sys

A=np.array
length=np.linalg.norm
BASE=np.diag([-1.,-1.,1.,1.])
BASE[:3,3]=[.02261,-.01164,.95019615]
STRIDE=1.76
ROOT=A([0.,-.018,1.005])
WAIST=A([0.,-.026,1.19])
NECK=A([0.,-.027,1.592])
CLIPS={'walk':8,'punch':9}


def limbs():
    for s in [-1,1]:
        hip=A([.101*s,.006 if s<0 else -.047,1.001])
        knee=A([-.106,.055,.545] if s<0 else [.099,-.054,.545])
        ankle=A([-.078,-.059,.113] if s<0 else [.078,-.079,.113])
        shoulder=A([.174*s,-.051 if s<0 else -.075,1.492])
        elbow=A([-.205,-.05,1.236] if s<0 else [.211,-.102,1.236])
        wrist=A([-.184,.078,1.018] if s<0 else [.26,.005,1.018])
        palm=A([-.17,.108,.936] if s<0 else [.259,.033,.936])
        tip=A([-.147,.108,.862] if s<0 else [.239,.043,.871])
        yield s,'L' if s<0 else 'R',hip,knee,ankle,shoulder,elbow,wrist,palm,tip


def bones():
    yield 'pelvis','',ROOT,WAIST
    yield 'chest','pelvis',WAIST,NECK
    yield 'head','chest',NECK,A([0.,0.,1.865])
    for s,id,h,k,a,b,e,w,p,t in limbs():
        yield 'thigh.'+id,'pelvis',h,k
        yield 'shin.'+id,'thigh.'+id,k,a
        yield 'boot.'+id,'shin.'+id,a,a+[0,.176,-.068]
        yield 'clavicle.'+id,'chest',NECK-[0,0,.105],b
        yield 'upper.'+id,'clavicle.'+id,b,e
        yield 'forearm.'+id,'upper.'+id,e,w
        yield 'palm.'+id,'forearm.'+id,w,p
        yield 'fingers.'+id,'palm.'+id,p,t


def weights(v,f):
    x,y,z=v.T
    edges=f[:,[0,1,1,2,2,0]].reshape(-1,2)
    # The relaxed fingers are beside the thigh. Keep membership topological
    # through both wrists and below the crotch even when the limbs cross.
    arms=groups(edges,v,1.32)
    legs=groups(edges,v,.815)
    W=np.zeros((len(v),19),'f')
    for n,s in enumerate((-1,1)):
        outer=ramp(s*x,.115,.197)*ramp(z,1.586,1.453)
        sleeve=np.where(z<1.32,arms[n],outer)
        leg=np.where(z<.815,legs[n],ramp(s*x,-.019,.019)*ramp(z,1.066,.878))*(1-sleeve)
        shin=ramp(z,.629,.459)
        boot=ramp(z,.185,.082)
        cap=ramp(z,1.451,1.536)
        fore=ramp(z,1.294,1.170)
        palm=ramp(z,1.065,.99)
        curl=ramp(z,.96,.91)
        j=3+n*8
        W[:,j:j+8]=np.column_stack([leg*(1-shin),leg*(shin-boot),leg*boot,
            sleeve*cap,sleeve*(1-cap-fore),sleeve*(fore-palm),sleeve*(palm-curl),sleeve*curl])
    rest=np.maximum(0,1-W.sum(1))
    W[:,0]=rest*ramp(z,1.331,1.077)
    W[:,2]=rest*ramp(z,1.534,1.634)
    W[:,1]=rest-W[:,0]-W[:,2]
    graph=coo_matrix((np.ones(len(edges),'f'),edges.T),shape=(len(v),len(v))).tocsr()
    graph=graph+graph.T
    graph=diags(1/np.maximum(graph.sum(1).A1,1))@graph
    for _ in range(7):
        W=.34*W+.66*(graph@W)
    W=np.clip(W,0,1)
    W/=W.sum(1)[:,None]
    assert np.isfinite(W).all()
    return W


def transform(p,q,r):
    m=np.eye(4)
    m[:3,:3],m[:3,3]=r,q-r@p
    return m


def direction(s,flex,flare):
    a,f=radians(flex),radians(flare)
    return A([s*sin(f),cos(f)*sin(a),-cos(f)*cos(a)])


def axis(d,degrees):
    return Rotation.from_rotvec(unit(d)*radians(degrees)).as_matrix()


# Right arm and trailing left. Upper and lower elevation from vertical,
# lateral flare, then pronation. The third key coils before the fourth reaches.
RIGHT=[(-89,49,75,18,12),(-91,36,108,41,9),(-80,45,86,44,19),
       (79,-27,87,-29,65),(2,-61,22,-62,65),(35,-37,47,-18,45),
       (26,4,35,-4,17),(9,10,23,2,5),(-5,13,11,5,0)]
LEFT=[(-16,22,83,-37,12),(-21,24,104,-40,17),(-63,47,54,-39,5),
      (-105,23,14,-4,0),(-108,17,6,-6,0),(-79,18,4,5,5),
      (-34,14,1,7,7),(-15,13,2,6,2),(-12,13,5,5,0)]


def solve(clip,i,v,W):
    walk=clip=='walk'
    t=i*pi/4
    m={}
    if walk:
        yaw=11*sin(t)+5
        side=2.8*cos(t)
        x=-.034*cos(t)
        root=A([x,.005,1.009-.079*abs(sin(t))**3])
        pelvis=rot(-2,side,yaw)
        chest=rot(-4-1.8*sin(t)**2,-side*.6,-13*sin(t-.12))
        head=rot(-1+.9*cos(2*t),-side*.22,-2*sin(t))
    else:
        yaw=[-15,-26,-8,20,29,23,13,5,0][i]
        pitch=[-6,-3,-19,-39,-44,-28,-12,-5,-2][i]
        root=A([[-.012,.017,-.019,-.047,-.049,-.042,-.026,-.006,.014][i],
                [-.012,-.004,.04,.118,.128,.081,.044,-.033,-.013][i],
                [.966,.948,.956,.961,.963,.961,.966,.98,.993][i]])
        pelvis=rot(pitch*.44,0,yaw)
        chest=rot(pitch*1.44,[2,10,9,-8,-11,-7,-3,1,2][i])@rot(z=[-25,-41,-8,48,70,48,30,14,5][i])
        head=rot([0,3,-6,-9,-33,-14,-7,-2,-3][i],0,[-7,-9,1,11,22,13,7,2,0][i])
    legs={}
    for s,id,h,k,a,*_ in limbs():
        if walk:
            j=(i+(4 if s<0 else 0))%8
            along=[-.077,.288,.425,.205,-.015,-.235,-.455,-.369][j]
            lift=[.027,.021,0,0,0,0,0,.033][j]
            toe=[-20,-5,7,0,0,0,-6,-26][j]
            width=.087+.018*max(0,cos(j*pi/4))
        elif s>0:
            along=([-.466]*7+[-.277,-.072])[i]
            lift=0
            toe=[-9,-14,-21,-34,-35,-32,-21,-5,0][i]
            width=.127
        else:
            along=([.345]*7+[.231,.059])[i]
            lift=.07 if i==7 else 0
            toe=-9 if i==7 else 0
            width=.127
        foot=rot(0,0,-s*(0 if walk else 6))@rot(toe)
        sole=v[W[:,5 if s<0 else 13]>.95]-a
        up=-(sole@foot[2]).min()+lift
        # Fixed toe pivot through heel rise. A heel strike rocks onto the whole boot.
        pivot=A([0,.188 if toe<0 else -.063,-.104])
        shift=((np.eye(3)-foot)@pivot) if not lift else np.zeros(3)
        ankle=A([s*width+shift[0],along+shift[1],up])
        hip=pelvis@(h-ROOT)
        l1,l2=length(k-h),length(a-k)
        reach=(l1+l2-.001)**2-np.sum((ankle[:2]-hip[:2]-root[:2])**2)
        root[2]=min(root[2],up-hip[2]+np.sqrt(reach))
        legs[id]=hip,ankle,foot,l1,l2
    waist=root+pelvis@(WAIST-ROOT)
    neck=waist+chest@(NECK-WAIST)
    m['pelvis']=transform(ROOT,root,pelvis)
    m['chest']=transform(WAIST,waist,chest)
    m['head']=transform(NECK,neck,head)
    for s,id,h,k,a,b,e,w,p,tip in limbs():
        offset,B,foot,l1,l2=legs[id]
        H=root+offset
        d=length(B-H)
        u=(B-H)/d
        mid=(l1*l1-l2*l2+d*d)/(2*d)
        pole=A([s*(.11 if walk else .28),1,0])
        K=H+mid*u+np.sqrt(max(0,l1*l1-mid*mid))*unit(pole-u*(u@pole))
        m['thigh.'+id]=transform(h,H,turn(k-h,K-H))
        m['shin.'+id]=transform(k,K,turn(a-k,B-K))
        m['boot.'+id]=transform(a,B,foot)
        if walk:
            swing=-s*sin(t-.1)
            flex=-6+24*swing
            flare=13-4*abs(swing)
            lower=flex+16+10*max(0,swing)
            out=3
            roll=3
            curl=4
            slide=A([0,0,0])
        else:
            flex,flare,lower,out,roll=(RIGHT if s>0 else LEFT)[i]
            curl=([10,16,26,66,43,21,8,5,4] if s>0 else [25,29,19,14,10,10,8,5,4])[i]
            load=[0,0,.2,1,1,.55,.16,0,0][i]
            slide=A([0,.057*s*load,.025*s*load])
        S=waist+chest@(b-WAIST)+slide
        U=direction(s,flex,flare)
        D=direction(s,lower,out)
        E=S+length(e-b)*U
        P=E+length(w-e)*D
        elbow=axis(D,-s*roll*.59)@turn(w-e,D)
        fingerDir=unit(D+([0,.11,-.045] if walk else [0,0,0]))
        hand=axis(fingerDir,-s*roll)@turn(p-w,fingerDir)
        m['clavicle.'+id]=transform(b,S,chest)
        m['upper.'+id]=transform(b,S,turn(e-b,U))
        m['forearm.'+id]=transform(e,E,elbow)
        m['palm.'+id]=transform(w,P,hand)
        m['fingers.'+id]=transform(p,P+hand@(p-w),hand@rot(y=s*curl))
    return A([m[name] for name,*_ in bones()])


def preview(v,W,ms):
    q=Rotation.from_matrix(ms[:,:3,:3]).as_quat()
    q[q[:,3]<0]*=-1
    dual=A([quat(np.r_[m[:3,3],0],r)*.5 for m,r in zip(ms,q)])
    Q=W@q
    norm=length(Q,axis=1)[:,None]
    Q/=norm
    D=W@dual/norm
    a,b=Q[:,:3],Q[:,3:]
    return v+2*(np.cross(a,np.cross(a,v)+b*v)+b*D[:,:3]-D[:,3:]*a+np.cross(a,D[:,:3]))


def build(study):
    cam=Camera('Female' if study else 'Source',145)
    v=cam.v*[-1,-1,1]+BASE[:3,3]*[1,1,0]
    W=weights(v,cam.f)
    meta=dict(zip(('names','parents','heads','tails'),zip(*bones())))
    for clip,n in CLIPS.items():
        out=Image.new('RGB',(n*380,6*336),'#867b70')
        meta[clip]=[]
        for i in range(n):
            m=solve(clip,i,v,W)
            meta[clip].append(m)
            if study:
                poses=preview(v,W,m)
                print(clip,i,round(float(poses[:,2].min()),4),flush=True)
                for d,((im,x,y),_) in enumerate(cam.render(poses)):
                    out.paste(im,(i*380+174-x,d*336+288-y),im)
        if study:
            out.save(O/(clip+'-study.jpg'),quality=96)
    if not study:
        np.savez(O/'FemaleRig.npz',base=BASE,weights=np.rint(W.T*1023).astype('uint16'),**meta)


if __name__=='__main__':
    build('--study' in sys.argv)
