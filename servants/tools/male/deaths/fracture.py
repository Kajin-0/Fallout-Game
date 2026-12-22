"""Temporary material-preserving shells, closed wound rims and ballistic debris."""
from dataclasses import dataclass
import numpy as np
from scipy.spatial import ConvexHull
from scipy.spatial.transform import Rotation
from performance import DT, smooth
from rig import A, unit, rot, align

SCAR=(104,10,13,24)
RED=(153,17,17,35)
INNER=(64,6,12,18)
BONE=(188,134,84,9)
NAVY=(24,44,86,12)
PINK=(183,44,31,34)
@dataclass
class Part:
    # UV-textured faces come first. Extra faces each have an RGBA material.
    v:np.ndarray
    f:np.ndarray
    uv:np.ndarray
    c:np.ndarray
    flags:np.ndarray
    def moved(self,v):
        return Part(v,self.f,self.uv,self.c,self.flags)

def solid(v,f,c,flag=0):
    f=A(f,'i')
    return Part(A(v),f,np.empty((0,3,2),'f'),np.broadcast_to(A(c,'uint8'),(len(f),4)),np.full(len(f),flag,'i'))

def assemble(parts):
    vertices=[];faces=[[],[]];attrs=[[],[]];flags=[[],[]];start=0
    for m in parts:
        vertices.append(m.v)
        for j,sl,a in [(0,slice(None,len(m.uv)),m.uv),(1,slice(len(m.uv),None),m.c)]:
            if not len(a):continue
            faces[j].append(m.f[sl]+start);flags[j].append(m.flags[sl]);attrs[j].append(a)
        start+=len(m.v)
    return Part(np.ascontiguousarray(np.vstack(vertices),'f'),
        np.ascontiguousarray(np.vstack(faces[0]+faces[1]),'i'),
        np.ascontiguousarray(np.vstack(attrs[0]),'f') if attrs[0] else np.empty((0,3,2),'f'),
        np.ascontiguousarray(np.vstack(attrs[1]),'uint8'),
        np.concatenate(flags[0]+flags[1]).astype('i'))

def rings(f):
    # Closed model. Only edges with a single incident triangle in the
    # selected face set can be a new cut. Keep disconnected cuts separate.
    e=f[:,[0,1,1,2,2,0]].reshape(-1,2)
    _,i,n=np.unique(e.min(1).astype('int64')*(f.max()+1)+e.max(1),return_index=True,return_counts=True)
    edge=e[i[n==1],::-1]
    if len(edge)==0:return
    parent={}
    def root(a):
        while a in parent:a=parent[a]
        return a
    for a,b in edge:
        a,b=root(a),root(b)
        if a!=b:parent[a]=b
    groups={}
    for a,b in edge:groups.setdefault(root(a),[]).append((a,b))
    for edges in groups.values():yield np.asarray(edges)

def shell(q,v,mask,flags,fragment=False):
    f=q.faces[mask]
    ids,rev=np.unique(f,return_inverse=True)
    f=rev.reshape(f.shape).astype('i')
    u=v[ids];verts=[u];tris=[];color=[];size=len(u)
    for border in rings(f):
        ring,inverse=np.unique(border,return_inverse=True)
        a,b=border.T
        ra,rb=inverse.reshape(-1,2).T
        center=u[ring].mean(0)
        # Dark recessed closure under the edge of the cloth, with a
        # distinct torn lip. Never interpolate across two detached pieces.
        depth=.007 if fragment else .027
        cavity=center+depth*unit(u.mean(0)-center)
        inner=u[ring]+(.135+.072*np.sin(ids[ring]*1.213))[:,None]*(center-u[ring])+.42*(cavity-center)
        verts.extend([inner,cavity[None]])
        h=size+len(ring)
        for tri,col in [(np.stack([a,b,size+rb],1),RED),(np.stack([a,size+rb,size+ra],1),SCAR),
                        (np.stack([size+ra,size+rb,np.full(len(ra),h)],1),INNER)]:
            tris.append(tri)
            c=np.tile(col,(len(tri),1))
            c[:,:3]+=np.rint(8*np.sin(ids[a]))[:,None].astype(int)
            color.append(c.clip(0,255))
        size=h+1
    tex=q.uv[mask]
    c=np.vstack(color).astype('uint8') if color else np.empty((0,4),'uint8')
    return Part(np.vstack(verts),np.vstack([f]+tris).astype('i'),tex,c,
                np.r_[flags[mask],np.zeros(len(c),'i')])

def points(n):
    z=(np.arange(n)+.5)*2/n-1
    a=np.arange(n)*2.39996323
    d=np.sqrt(1-z*z)
    v=np.stack([d*np.cos(a),d*np.sin(a),z],1)
    f=ConvexHull(v).simplices.copy()
    x,y,w=v[f].transpose(1,0,2)
    flip=(np.cross(y-x,w-x)*x).sum(1)<0
    f[flip]=f[flip,::-1]
    return v,f
shapes={n:points(n) for n in (10,24,48,88)}
def bead(center,radii,col=RED,axis=None,count=24,seed=0,irregular=.08):
    v,f=shapes[count]
    u=v*A(radii)*(1+irregular*np.sin(132.717*v[:,0:1]+seed))
    if axis is not None:u=u@align(A([0.,0.,1.]),unit(axis)).T
    return solid(u+center,f,col)

def transform(part,a,b,pivot):
    return part.moved((part.v-pivot)@a.T+b)

class Ballistic:
    """Preintegrate translation and spin. Resolve the lowest actual vertex
    against z=0 at 32 substeps per exposure. Friction arrests translation."""
    def __init__(self,part,start,velocity,omega,stop,center=None,bounce=.22,fold=0):
        self.part=part
        self.fold=fold
        self.release=start
        self.origin=part.v.mean(0) if center is None else center
        base=part.v-self.origin
        try:self.support=base[ConvexHull(base).vertices]
        except Exception:self.support=base
        self.states={}
        # Loose garment panels furl around two local axes. No change to
        # the attached skin, skull, limb segments or weight channels.
        if fold:
            _,self.axes=np.linalg.eigh(np.cov(base.T))
            h=base@self.axes
            for j in (1,2):
                angle=5.25*h[:,j]/max(.022,np.ptp(h[:,j]))
                r=np.ptp(h[:,j])/5.25
                h[:,j]=r*np.sin(angle)
                h[:,0]=.49*h[:,0]+r*(1-np.cos(angle))*.56
            self.rolled=(h-h.mean(0))@self.axes.T
        p=self.origin.copy().astype(float)
        vel=A(velocity,float);spin=A(omega,float);m=np.eye(3)
        prev=start;rest=False;self.hit=None
        for i in range(int(np.ceil(start)),stop):
            steps=max(1,int(np.ceil((i-prev)*32)))
            dt=DT*(i-prev)/steps
            for j in range(steps):
                if rest:break
                m=Rotation.from_rotvec(spin*dt).as_matrix()@m
                p+=vel*dt
                p[2]-=4.905*dt*dt;vel[2]-=9.81*dt
                low=p[2]+(self.support@m[2]).min()
                if low<=0:
                    if self.hit is None:self.hit=i
                    p[2]-=low
                    vel[:2]*=.68;spin*=.64
                    vel[2]=max(0,-vel[2]*bounce)
                    if vel[2]<.23 and np.linalg.norm(spin)<1.5:
                        rest=True
            self.states[i]=(m.copy(),p.copy())
            prev=i
    def at(self,i):
        m,p=self.states[i]
        if self.fold:
            t=smooth((i-self.release)/3.9)*self.fold
            rolled=self.rolled
            local=(1-t)*(self.part.v-self.origin)+t*rolled
            new=local@m.T+p
            if self.hit is not None and i>=self.hit:
                settle=smooth((i-self.hit+.4)/1.6)
                new[:,2]-=new[:,2].min()
                new[:,2]*=1-.60*settle
            else:new[:,2]-=min(0,new[:,2].min())
            return self.part.moved(new)
        if self.hit is not None and i>=self.hit and self.part.flags[0]==5:
            # A detached hand rolls onto its broad surface after impact.
            normal=m@np.linalg.eigh(np.cov(self.part.v.T))[1][:,0]
            up=A([0.,0.,1. if normal[2]>=0 else -1.])
            correction=Rotation.from_matrix(align(normal,up)).as_rotvec()
            turn=Rotation.from_rotvec(correction*smooth((i-self.hit+.2)/1.8)).as_matrix()
            obj=transform(self.part,turn@m,p,self.origin)
            obj.v[:,2]-=obj.v[:,2].min()
            return obj
        return transform(self.part,m,p,self.origin)
    def matrix(self,i):
        m,p=self.states[i];r=np.eye(4);r[:3,:3]=m;r[:3,3]=p-m@self.origin
        return r

def stream(center,vel,opening,seed,n,spread,until,hard=False):
    """One deterministic fan of droplets. Continuous flight, then spreading on impact."""
    rng=np.random.default_rng(seed)
    out=[]
    for j in range(n):
        r=rng.uniform(.003,.012) if not hard else rng.uniform(.007,.022)
        p=A(center)+rng.normal(0,.023,3)
        v=A(vel)+rng.normal(0,spread,3)
        v[:2]*=.52
        v[:2]*=min(1.,.995/max(.001,np.linalg.norm(v[:2])))
        v[2]=min(3.45,v[2])
        col=[RED,SCAR,INNER,PINK,SCAR][j%5]
        if hard and j%6==1:col=BONE
        if hard and j%4==2:col=NAVY
        out.append((p,v,r,col,opening+rng.uniform(-.72,.02),rng.uniform(.04,.18),hard,until))
    return out

def sprays(drops,i):
    parts=[]
    for j,(p,v,r,col,t,delay,hard,end) in enumerate(drops):
        if i<t:continue
        age=(i-t)*DT
        flight=(v[2]+np.sqrt(max(0,v[2]**2+19.62*p[2])))/9.81
        a=min(age,flight)
        b=p+v*a-[0,0,4.905*a*a]
        if age<flight:
            axis=v-[0,0,9.81*a]
            if hard==1:axis=rot(a*441,0,a*291)@axis
            long=r*(1.24 if hard else 1.28)+min(.034,.006*np.linalg.norm(axis))
            if hard==2:
                fresh=1-smooth((age-.093)/.226)
                long+=(.08+.038*np.sin(j*7.49))*fresh
                r*=1+1.42*fresh
            b[2]=max(b[2],1.30*long)
            if hard==2 and fresh>0:
                v,f=shapes[48]
                # Curved, tapering strands pulled back along the trajectory.
                t=v[:,2]
                width=r*(1+.27*t+.29*np.sin(t*9+j))
                bow=long*.31*(t*t-.5)*np.cos(j*2.59)
                local=np.stack([width*v[:,0]+bow,width*v[:,1],long*t],1)
                xyz=local@align(A([0.,0.,1.]),unit(axis)).T+b
                parts.append(solid(xyz,f,col))
            else:
                parts.append(bead(b,[r,r*.81,long],col,axis,10,j,.23))
        else:
            # Deposited drops grow into small flattened spots. Keep their
            # hit coordinates for every remaining frame, including the hold.
            u=smooth((age-flight)/delay)
            b[2]=.002+r*(1-.89*u)
            parts.append(bead(b,[r*(1+.36*u),r*(1-.09*u),b[2]*.72],col,None,10,j,.14))
    return parts

def pool(x,y,r,t,seed):
    if t<=0:return []
    g=np.random.default_rng(seed)
    pieces=[]
    for j in range(21):
        d=g.uniform(0,6.283)
        a=g.uniform(.12,.78) if j else 0
        u=smooth((t-a*.49)/.84)
        if u<.01:continue
        w=r*u*(g.uniform(.17,.42) if j else .87)
        p=A([x+r*a*np.cos(d)*u,y+.78*r*a*np.sin(d)*u,.0022])
        pieces.append(bead(p,[w,.81*w,.002],[(104,9,13,14),(79,5,10,19),(132,13,16,22)][j%3],None,48,j,.106))
    return pieces
