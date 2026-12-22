"""Scene assembly and cues for the two Vault-only ground performances."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from fracture import (Ballistic, solid, shell, bead, stream, transform, pool,
                      sprays, assemble, BONE, SCAR, RED, INNER)
from performance import pose,view,LENGTH,smooth
from rig import Rig,hands,align,unit,A
import masks

def palm(q,j):
    v,f,c,_=hands.posed(q,j)
    return solid(v,f,c,5)

def shards(q,v,mask,flags,seeds):
    # Partition the surface in posed 3-space. UVs stay attached to triangles.
    centers=v[q.faces[mask]].mean(1)
    labels=cKDTree(seeds).query(centers)[1]
    for j in np.unique(labels):
        selection=np.zeros(len(q.faces),bool)
        selection[np.flatnonzero(mask)[labels==j]]=True
        if selection.sum()<3:continue
        yield shell(q,v,selection,flags,True)

def cuts(q):
    x,y,z=q.v[q.faces].mean(1).T
    noise=.006*np.sin(x*146+z*103)+.006*np.sin(y*181-x*93)
    z=z+noise
    left=(x<-.188+noise)&(z>1.036)
    arm=left|((x<-.245+noise)&(z>.827)&(q.w[q.faces,9:12].sum(2).mean(1)>.36))
    head=(z>1.556+noise*.45)&(np.abs(x)<.135)
    # Retain a narrow collar, a central strip of the numbered back and
    # the undamaged right arm. Front and back openings have different rims.
    exit1=((x-.104)/.055)**2+((z-1.272)/.077)**2<1+noise*6
    exit2=((x-.109)/.066)**2+((z-1.259)/.089)**2<1+noise*6
    rib=(x<-.089+noise+.052*((z-1.319)/.19)**2)&(z>1.139)&(z<1.529)
    hole1=exit1&((y<-.048)|(y>.061))
    hole2=exit2&((y<-.053)|(y>.049))
    rear=hole2|(x<-.114+noise)&(x>-.175)&(z>1.17)&(z<1.43)
    leg=(z<.607+.04*np.sin(21*x))&(np.abs(x)>.03)
    return arm,head,hole1,hole2,rib,rear,leg

def reposition(q,mask):
    v=q.deform()
    pts=v[np.unique(q.faces[mask])]
    floor=min(float(pts[:,2].min()),palm(q,5).v[:,2].min())
    q.p[:,2]-=floor
    v[:,2]-=floor
    return v

def torso(q,x,y,z):
    return q.p[1]+q.d[1]@A([x,y,z-1.025])

def wounds(q,i):
    parts=[]
    if i>=3:
        # Rib ends stay on the moving trunk. Each follows a curved arc
        # from the costal edge, under the remaining fabric.
        for n in range(3):
            z=1.245+.051*n
            path=[torso(q,-.095-.077*np.sin(a),-.121*np.cos(a),z-(.017+n*.005)*np.sin(a))
                  for a in np.linspace(0,1.57+.21*n,7)]
            for a,b in zip(path,path[1:]):
                parts.append(bead((a+b)*.5,[.008,.009,.65*np.linalg.norm(b-a)],BONE,b-a,24,n))
        parts.append(bead(torso(q,-.109,-.004,1.289),[.052,.104,.143],SCAR,q.d[1][:,2],88,2,.13))
        parts.append(bead(torso(q,-.13,-.012,1.458),[.051,.071,.074],RED,q.d[1][:,2],48,3))
        parts.append(bead(torso(q,-.172,-.007,1.46),[.022,.023,.063],BONE,q.d[1][:,0],24,4))
    if i>=5:
        parts.append(bead(q.p[3]-.036*q.d[1][:,2],[.069,.069,.046],SCAR,q.d[1][:,2],48,3))
        parts.append(bead(q.p[3]-.014*q.d[1][:,2],[.022,.02,.023],BONE,q.d[1][:,2],24,7))
    return parts

class Take:
    def __init__(self,k):
        self.q=q=Rig('Vault')
        self.k=k;self.count=LENGTH[k];self.flags=masks.material(q)
        self.cuts=cuts(q);self.air=[];self.drops=[];self.rng=np.random.default_rng(5503)
        if k=='Ripped':self.ripped()
        else:self.explode()
    def throw(self,m,start,v,w,bounce=.2,center=None,fold=0):
        obj=Ballistic(m,start,v,w,self.count,center,bounce,fold)
        self.air.append(obj)
        return obj
    def fan(self,p,v,i,seed,n,speed,hard=False):
        self.drops+=stream(p,v,i,seed,n,speed,self.count,hard)
    def ripped(self):
        arm,head,hole,wide,rib,rear,_=self.cuts
        q=self.q;rng=self.rng
        for i in (0,1,2,3,4,5,6,8):
            pose(q,self.k,i);v=reposition(q,self.keep(i))
            if i in (0,1):
                self.fan(torso(q,.112,-.175,1.27),[.49,-1.13,.79],i,19+i,18,.45)
            if i==2:
                p=q.p[9]
                self.fan(p,[-1.17,-.36,1.71],2,25,25,.58)
                self.fan(q.p[10],[-.74,-.43,1.29],2,52,14,.66)
                seeds=v[q.faces[arm]].mean(1)
                parts=list(shards(q,v,arm,self.flags,seeds[rng.choice(len(seeds),10,False)]))
                for m in parts:
                    self.throw(m,2.12,[-.52+rng.uniform(-.29,.35),rng.uniform(-.33,.55),rng.uniform(-.8,1.66)],rng.normal(0,7,3),fold=.96)
                self.throw(palm(q,9),2.16,[-.39,.33,.71],[8,-3,5],bounce=.12)
            if i in (3,4):
                p=torso(q,-.13,-.103,1.401)
                self.fan(p,[-.74,-.24,1.09],i,33+i,18,.63)
                self.fan(p,[-.76,.29,1.64],i,52+i,9,.71,True)
            if i==4:
                self.fan(q.p[3],[.36,-.48,2.15],5,67,36,.73)
                self.fan(q.p[3],[.26,-.07,2.46],5,61,16,.87,True)
                # The head breaks up in the final impulse of this take.
                pieces=v[q.faces[head]].mean(1)
                for n,m in enumerate(shards(q,v,head,self.flags,pieces[rng.choice(len(pieces),12,False)])):
                    # No intact second face on the broken pieces.
                    cut=solid(m.v,m.f,[SCAR,INNER,(53,33,23,10),RED][n%4])
                    self.throw(cut,4.40,[rng.uniform(-.49,1.16),rng.uniform(-.67,.61),rng.uniform(.64,2.42)],rng.normal(0,8,3),fold=.48)
            if i in (6,8):
                self.fan(torso(q,.084,-.09,1.303),[.68,-.55,.42],i,91+i,6,.57)
    def keep(self,i):
        arm,head,hole,wide,rib,rear,leg=self.cuts
        if self.k=='Explode':return np.ones(len(arm),bool)
        if i<3:return ~(hole if i<2 else wide)
        off=arm|rib|rear
        if i>=5:off=off|head
        return ~off
    def explode(self):
        q=pose(self.q,'Explode',2)
        v=reposition(q,self.keep(2));rng=self.rng
        _,head,_,_,_,_,leg=self.cuts
        self.start=q.matrices()
        self.legs=[]
        for s,j in [(-1,16),(1,12)]:
            mask=leg&(s*q.v[q.faces,0].mean(1)>0)
            m=shell(q,v,mask,self.flags)
            pivot=q.p[j+2]
            top=v[np.unique(q.faces[mask])]
            p=top[top[:,2]>top[:,2].max()-.073].mean(0)
            m=assemble([m,bead(p,[.074,.074,.053],SCAR,None,48,j),
                        bead(p+[0,0,.04],[.019,.019,.061],BONE,None,24,j)])
            # Solve the settled pitch against both ends of the mesh. A
            # horizontal shin bone alone leaves the end above the ground.
            from scipy.optimize import brentq
            axis=unit(p-pivot)
            yaw=np.radians(14 if s<0 else 34)
            def fall(z):
                return align(axis,unit(A([np.cos(yaw),np.sin(yaw),z])))
            distal=(m.v-pivot)@axis<.24
            def gap(z):
                height=(m.v-pivot)@fall(z)[2]
                return height[distal].min()-height[~distal].min()
            final=fall(brentq(gap,-.9,.9))
            self.legs.append((s,pivot.copy(),m,Rotation.from_matrix(final).as_rotvec()))
        # The head remains intact in this take. The same rigid transform
        # carries its donor, identity anchor, cut plane and ejected collar.
        h=shell(q,v,head,self.flags,True)
        neck=q.p[3].copy()
        h=assemble([h,bead(neck,[.061,.059,.033],SCAR,q.d[3][:,2],48,8)])
        self.head=self.throw(h,2.7,[.254,-.022,2.77],[-3.14,-1.14,2.69],.16)
        for j,side in [(5,1),(9,-1)]:
            self.throw(palm(q,j),2.63,[side*.1,-.19,.91],[4,side*8,-4])
        # A staggered fracture front crosses the waist and jacket.
        # Build separate UV shells around the two limbs and the trunk.
        ctr=v[q.faces].mean(1)
        sel=~head&~leg
        mid=torso(q,0,-.015,1.184)
        self.blast=mid
        seeds=ctr[sel][rng.choice(sel.sum(),83,False)]
        for n,m in enumerate(shards(q,v,sel,self.flags,seeds)):
            p=m.v.mean(0)
            axis=p-mid
            d=unit(A([axis[0],axis[1]*1.7,axis[2]*.48])+rng.normal(0,.036,3))
            vel=d*rng.uniform(.42,.86)+[0,0,rng.uniform(.14,1.48)]
            if abs(axis[0])>.31:vel[:2]*=.65
            omega=unit(rng.normal(size=3))*rng.uniform(4,12)
            # Alternate cloth panels, exposed material and seam fragments.
            if n%7 in (0,1) and abs(axis[0])<.21:
                m=solid(m.v,m.f,[INNER,SCAR][n%7])
            self.throw(m,2.41+.5*min(1,np.linalg.norm(axis)/.48),vel,omega,.165,fold=.97)
        for j in range(5):
            p=mid+[-.025+.07*(j%2),-.07+.04*j,(j-2)*.11]
            self.fan(p,[0,0,1+j*.235],3+j*.31,207+j,41,1.12)
            self.fan(p,[0,0,1.73],3+j*.35,230+j,10,1.37,True)

        # Concentrate the initial fluid impulse at the separating waist.
        # Each ligament thins into its own falling bead.
        for j in range(36):
            direction=unit(rng.normal(size=3)+[0.,0.,.29])
            p=mid+direction*.087+[0,0,rng.uniform(-.19,.21)]
            velocity=direction*rng.uniform(.61,1.46)+[0,0,1.16]
            t=3.37+rng.uniform(-.32,.5)
            self.drops.append((p,velocity,rng.uniform(.009,.018),[RED,INNER,SCAR][j%3],t,.1,2,self.count))
        self.fan(mid+[0,0,.36],[.65,.18,2.86],6,318,13,.40,True)

    def frame(self,i):
        k=self.k;q=pose(self.q,k,i)
        parts=[];hmat=None
        if k=='Ripped' or i<3:
            keep=self.keep(i)
            v=reposition(q,keep)
            parts.extend([shell(q,v,keep,self.flags),palm(q,5)])
            if k=='Explode' or i<3:parts.append(palm(q,9))
            if k=='Explode' or i<5:hmat=q.matrices()[3]@q.bind[3]
            if k=='Ripped':
                parts+=wounds(q,i)
                if i>=17:
                    parts+=pool(.07,1.168,.356,(i-16.8)/4.2,33)
                    parts+=pool(-.136,.879,.237,(i-17.1)/4,51)
        else:
            hmat=self.head.matrix(i)@self.start[3]@q.bind[3]
            for side,pivot,m,turnvec in self.legs:
                # Delayed toppling on the right, with a short heel bounce.
                u=i-(4 if side<0 else 7)
                theta=np.interp(u,[0,1,2,3,4,5,6,7],[0,8,28,60,92,86,94,94])
                s=smooth(u/4.7)
                turn=Rotation.from_rotvec(turnvec*(theta/94)).as_matrix()
                slide=[-.422,-.195,0] if side<0 else [.031,.278,0]
                p=transform(m,turn,pivot+s*A(slide),pivot)
                p.v[:,2]-=p.v[:,2].min()
                parts.append(p)
            parts+=pool(.0,-.045,.269,(i-6)/8,3)
            parts+=pool(.47,-.153,.143,(i-12)/5,15)
        if k=='Explode' and i in (2,3):
            # Short internal flash through the separating panels.
            for j in range(11):
                a=j*2.4
                d=unit(A([np.cos(a),np.sin(a),np.sin(5*a)]))
                p=torso(q,0,-.01,1.186)+d*(.12 if i==2 else .192)
                parts.append(bead(p,[.012,.012,.09 if i==2 else .099],(255,191,76,85),d,24,j,.33))
                parts.append(bead(p,[.018,.018,.079],(255,235,163,84),d,24,j,.19))
        parts+=[o.at(i) for o in self.air if i in o.states]
        # Launch a last narrow plume with a long dropping tail.
        main=assemble(parts)
        small=sprays(self.drops,i)
        full=assemble([main]+small) if small else main
        return full,main,hmat,q.matrices(),view(k,i)
