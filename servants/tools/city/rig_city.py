"""Fit temporary bone weights to the display copy, in metres with +Y forward."""
import numpy as np
from scipy.sparse import coo_matrix,diags
from scipy.sparse.csgraph import connected_components
from scipy.spatial.transform import Rotation
from camera_city import Camera

A=np.asarray
def unit(a):
    return a/max(1e-9,np.linalg.norm(a))
def rot(x=0,y=0,z=0):
    return Rotation.from_euler('xyz',[x,y,z],degrees=True).as_matrix()
def turn(a,b):
    a=unit(a);b=unit(b)
    cross=np.cross(a,b)
    return Rotation.from_rotvec(unit(cross)*np.arctan2(np.linalg.norm(cross),a@b)).as_matrix()
def ramp(v,a,b):
    t=np.clip((v-a)/(b-a),0.,1.)
    return t*t*(3-2*t)
def quat(a,b):
    return np.r_[a[3]*b[:3]+b[3]*a[:3]+np.cross(a[:3],b[:3]),a[3]*b[3]-a[:3]@b[:3]]

# Shoulder, hip and rest spacing of the feet. Additional joints are fitted
# inside separate connected limbs, so a hand beside a hip never moves with it.
specs={
 'PrimitiveMale':(.219,.118,.245),
 'PrimitiveFemale':(.174,.109,.112),
 'Vault13Female':(.175,.106,.137),
 'LongHairJacket':(.211,.110,.190),
}
def groups(edges,v,level):
    part=edges[v[edges,2].max(1)<level]
    graph=coo_matrix((np.ones(len(part)),part.T),shape=(len(v),)*2)
    _,labels=connected_components(graph,directed=False)
    result=[]
    for k in np.argsort(-np.bincount(labels))[:8]:
        ids=labels==k
        if ids.sum()<280:continue
        low=v[ids,2].min()
        if level>1 and low<.63:continue
        if level<1 and low>.18:continue
        result.append(ids)
    assert len(result)==2,(level,[int(i.sum()) for i in result])
    return sorted(result,key=lambda ids:v[ids,0].mean())

def joint(v,mask,height):
    pts=v[mask&(np.abs(v[:,2]-height)<.032)]
    assert len(pts)>6,height
    return np.r_[(pts[:,:2].max(0)+pts[:,:2].min(0))*.5,height]

class Actor(Camera):
    def __init__(self,name,ppm=153):
        super().__init__(name,ppm)
        self.bind_body(name)

    def bind_body(self,name):
        # Isolated studies can supply a body partition without a display proxy.
        self.v[:,:2]*=-1
        self.shoulder,self.hip,self.width=specs[name]
        v=self.v
        edges=self.f[:,[0,1,1,2,2,0]].reshape(-1,2)
        cut=1.26 if name=="LongHairJacket" else 1.32
        arms=groups(edges,v,cut)
        legs=groups(edges,v,.815)
        center=np.mean([joint(v,ids,.69) for ids in legs],0)
        v[:,:2]-=center[:2]
        x,y,z=v.T
        self.bind=[A([0.,0.,1.005]),A([0.,0.,1.096]),A([0.,0.,1.59])]
        W=np.zeros((len(v),13))
        self.limbs=[]
        for n,s in enumerate((-1,1)):
            a,b=arms[n],legs[n]
            elbow=joint(v,a,min(cut-.03,1.255))
            wrist=joint(v,a,1.008)
            shoulder=A([s*self.shoulder,elbow[1]*.44,1.476])
            ankle=joint(v,b,.113);ankle[1]-=.018
            knee=joint(v,b,.55)
            hip=A([s*self.hip,0,1.002])
            self.limbs.append((s,hip,knee,ankle,shoulder,elbow,wrist))
            self.bind.extend([hip,knee,ankle,shoulder,elbow])
            j=3+n*5
            # Hard membership below the crotch and armpits. Smooth just the
            # adjoining sockets on the connected upper trunk.
            sleeve=np.where(z<cut,a.astype(float),
                ramp(s*x,self.shoulder-.055,self.shoulder+.036)*ramp(z,1.602,1.454))
            leg=np.where(z<.815,b.astype(float),ramp(s*x,-.024,.024)*ramp(z,1.079,.87))*(1-sleeve)
            shin=ramp(z,.638,.469)
            foot=ramp(z,.19,.078)
            fore=ramp(z,1.333,1.176)
            W[:,j:j+5]=np.column_stack([leg*(1-shin),leg*(shin-foot),leg*foot,
                                         sleeve*(1-fore),sleeve*fore])
        rest=np.clip(1-W.sum(1),0,1)
        W[:,2]=ramp(z,1.51,1.666)*rest
        W[:,0]=ramp(z,1.23,1.028)*rest
        W[:,1]=rest-W[:,0]-W[:,2]
        graph=coo_matrix((np.ones(len(edges)),edges.T),shape=(len(v),)*2).tocsr()
        graph=graph+graph.T
        graph=diags(1/np.maximum(graph.sum(1).A1,1))@graph
        for _ in range(5):W=.34*W+.66*(graph@W)
        self.w=W/W.sum(1)[:,None]
        assert np.isfinite(self.w).all()
        self.bind=np.array(self.bind)
        self.rest=self.v.copy()
        self.feet=[ids&(z<.17) for ids in legs]

    def skin(self,transforms):
        # Normalized dual quaternions preserve volume through elbow flexion.
        r=Rotation.from_matrix([t[0] for t in transforms]).as_quat()
        r[r[:,3]<0]*=-1
        offsets=[p-Q@b for b,(Q,p) in zip(self.bind,transforms)]
        d=np.array([quat(np.r_[t,0],q)*.5 for t,q in zip(offsets,r)])
        Q=self.w@r
        norm=np.linalg.norm(Q,axis=1)[:,None]
        Q/=norm
        D=self.w@d/norm
        a,b=Q[:,:3],Q[:,3:]
        v=self.rest
        return v+2*(np.cross(a,np.cross(a,v)+b*v)+b*D[:,:3]-D[:,3:]*a+np.cross(a,D[:,:3]))

    def pose(self,kind,key):
        idle=kind=='idle';walk=kind=='walk';hit=kind=='hit';fall=kind=='fall'
        action=kind in ('punch','shoot')
        phase=key*np.pi/4
        impulse=[.47,1,.32][key] if hit else 0
        recoil=[0,.64,1,.54][key] if action else 0
        breath=np.sin(key*np.pi*.5) if idle else 0.
        stride=np.cos(phase) if walk else 0.
        female='Female' in self.name
        twist=(5 if female else -6)-stride*10+impulse*13-recoil*19
        lean=-3+impulse*21-recoil*9+.8*breath-(4 if walk else 0)
        side=2.1+breath*.5+impulse*6
        # A standing root follows the shorter fully planted leg. The
        # jacket was sculpted with an unusually wide stance.
        rise={'PrimitiveMale':-.006,'PrimitiveFemale':-.016,
              'Vault13Female':-.007,'LongHairJacket':.024}[self.name]
        root=self.bind[0]+[.017+.004*breath,0.,rise-.033*abs(stride)-.035*impulse+.003*breath]
        pelvis=rot(0,-2,3*stride)
        if fall:
            # Stumble, seated impact, shoulder contact and rebound.
            lean=[8,24,36,26,16,36,68,92,83,88][key]
            twist=[1,9,12,10,5,-3,-8,-4,-2,-2][key]
            side=[1,6,9,7,5,3,0,-1,1,1][key]
            pelvis=rot([0,7,16,27,43,62,79,89,84,87][key])
            root=np.array([.02,-.01,1.0])
        spine=rot(lean,side,twist)
        neck=rot(lean+impulse*10+(.6*breath if idle else 0),side*.67,twist*.6-4)
        back=root+pelvis@(self.bind[1]-self.bind[0])
        transforms=[(pelvis,root),(spine,back),(neck,back+spine@(self.bind[2]-self.bind[1]))]
        prop=None
        ankles=[]
        for s,hip,knee,ankle,shoulder,elbow,wrist in self.limbs:
            H=root+pelvis@(hip-self.bind[0])
            if fall:
                up=[11,18,26,44,63,78,90,102,94,90][key]
                down=[-5,-11,-8,1,18,44,71,90,84,87][key]
                up+=s*[0,4,7,10,10,7,5,2,2,2][key]
                down+=s*[0,2,3,5,10,13,12,4,1,1][key]
                thigh=rot(up,-s*8);shin=rot(down,-s*6)
                K=H+thigh@[0.,0.,-np.linalg.norm(knee-hip)]
                B=K+shin@[0.,0.,-np.linalg.norm(ankle-knee)]
                Q=turn(knee-hip,K-H);T=turn(ankle-knee,B-K)
                foot=rot([0,4,9,11,21,47,65,89,85,86][key],-s*12,-s*8)
                ankles.append(B)
            else:
                swing=max(0,-s*np.sin(phase)) if walk else 0.
                dy=.248*s*stride if walk else -.058*s
                foot=rot((10*stride*s-16*swing) if walk else 0,0,-s*6)
                sole=self.rest[self.feet[(s+1)//2]]
                height=-((sole-ankle)@foot[2]).min()+.106*swing
                goal=A([s*(.105 if walk else self.width),dy,height])
                u=unit(goal-H)
                l1=np.linalg.norm(knee-hip);l2=np.linalg.norm(ankle-knee)
                dist=min(l1+l2-.00015,np.linalg.norm(goal-H))
                k=(l1*l1-l2*l2+dist*dist)/(2*dist)
                axis=A([s*.23,1,0])
                K=H+k*u+np.sqrt(max(0,l1*l1-k*k))*unit(axis-u*(u@axis))
                B=H+dist*u
                Q=turn(knee-hip,K-H);T=turn(ankle-knee,B-K)
            S=back+spine@(shoulder-self.bind[1])
            if walk:upper=-s*stride*24-7;lower=upper+29
            else:
                upper=-9+s*4+impulse*19+breath*1.3
                lower=7+s*3+impulse*32+breath*2
            out=14 if not female else 13
            bend=5
            # Different weight shifts and relaxed elbows on the two details.
            if idle and self.name=='PrimitiveFemale':
                upper=-3+s*7+breath
                lower=25+s*7+2*breath
                bend=-5 if s>0 else 3
            if idle and self.name=='PrimitiveMale':
                upper=-8+s*6+breath
                lower=13+s*9+2*breath
                out=17
                bend=1
            if fall:
                upper=[0,14,25,35,30,34,57,84,90,89][key]
                lower=[25,41,58,72,55,57,76,90,90,89][key]
                out=[13,20,30,42,48,50,48,41,38,37][key]
                bend=out*.7
            if action:
                if s>0:
                    upper=[8,49,84,33][key]
                    lower=[58,101,91,83][key]
                    out=[14,9,5,12][key]
                    bend=-8
                    if kind=='shoot':
                        upper=[40,84,86,72][key]
                        lower=[90,96,105,91][key]
                        out=6;bend=-9
                else:
                    upper=8;lower=69;out=16;bend=-25
            def direction(deg,flare):
                p=np.radians(deg);f=np.radians(flare)
                return A([s*np.sin(f),np.cos(f)*np.sin(p),-np.cos(f)*np.cos(p)])
            U=direction(upper,out)
            D=direction(lower,bend)
            E=S+U*np.linalg.norm(elbow-shoulder)
            H1=turn(elbow-shoulder,U);H2=turn(wrist-elbow,D)
            transforms.extend([(Q,H),(T,K),(foot,B),(H1,S),(H2,E)])
            if kind=='shoot' and s>0:
                from props import model
                pts,faces,colors=model('pistol')
                grip=E+H2@(wrist-elbow)+.085*D+[-.012,0.,.009]
                prop=(pts@rot([6,0,11,3][key]).T+grip,faces,colors)
        v=self.skin(transforms)
        shift=A([0.,0.,-v[:,2].min()])
        if fall:
            shift[1]=-.035-np.mean(ankles,0)[1]
        if prop is not None:prop=(prop[0]+shift,*prop[1:])
        return v+shift,prop,22.5+(5.5*ramp(key,3,7) if fall else 0.)
