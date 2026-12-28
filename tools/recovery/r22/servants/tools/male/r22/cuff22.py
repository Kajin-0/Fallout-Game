"""Recess the distal skin under the newly rigged carpal arch.
Keep the original sleeve, shell, registered topology and all UV islands.
"""
from motion22 import *
from cloth22 import ramp,real,ref,lib
from scipy.sparse import csr_matrix,diags
from scipy.sparse.linalg import splu
import ctypes as C
from gear22 import colour

def seat(q):
    if q.name!='Metal':return
    v=q.v.astype('d')
    q.before_cuff=q.v
    r,g,b=colour(q)
    rest=np.linalg.inv(q.bind)[:,:3,3]
    for j in (5,9):
        wrist=rest[j+2];u=unit(wrist-rest[j+1])
        direction=v-wrist
        d=direction@u
        if j==5:
            # The exposed edge of the right forearm is 22 mm off-axis.
            # Recenter the guard as a single piece about the elbow.
            k=rest[j+1];D=Rot.from_rotvec([-.005,.064,0.]).as_matrix()
            y=k+(v-k)@D.T
            v=mix(v,y,((q.w[:,j+1]>.5)*ramp(d,-.259,-.146))[:,None])
            direction=v-wrist
            d=direction@u
        radial=direction-d[:,None]*u
        radius=mag(radial)
        distal=(q.w[:,j+1]>.5)*(ramp(d,-.083,-.017))
        skin=np.maximum(ramp(r-b,35.,61.),ramp(d,-.025,-.016))
        w=distal*skin
        # Inside the bracer. The inherited cap has several layers,
        # with tips of the former thumb meeting its cut edge.
        depth=ramp(d,-.034,-.005)
        ratio=np.minimum(1.,(.023-.009*depth)/np.maximum(radius,.001))
        v+=w[:,None]*((ratio-1.)[:,None]*radial-.005*depth[:,None]*u)
    q.v=v.astype(q.v.dtype)
    # Reconcile skin and metal targets across a single stitched mesh.
    # Limit the strain of every triangle in the transition. A radial
    # target on its own can turn a thin triangle under the wrist over.
    project(q)
    v=q.v.astype('d')
    for j in (5,9):
        w=rest[j+2];u=unit(w-rest[j+1])
        diff=v-w
        d=diff@u;rad=diff-d[:,None]*u
        k=ramp(d,-.066,-.010)*(q.w[:,j+1]>.5)
        v-=k[:,None]*(rad*.22+u*.004)
    q.v=v.astype(q.v.dtype)

def project(q):
    grip,steel,hi,lo,turn,steps=.015,.002,1.40,.51,.23,150
    before=real(q.before_cuff);after=real(q.v);material=colour(q)
    # Work only in the distal forearm. Hold the two cuffs separately.
    rest=np.linalg.inv(q.bind)[:,:3,3]
    for j in (5,9):
        delta=before-rest[j+2]
        d=delta@unit(rest[j+2]-rest[j+1])
        region=(q.w[:,j+1]>.38)&(d>-.125)
        group=q.faces[region[q.faces].any(axis=1)]
        ids,f=np.unique(group,return_inverse=True)
        f=np.ascontiguousarray(f.reshape(-1,3),'i')
        k=np.flatnonzero(region[ids])
        r=real(before[ids]);v=real(after[ids])
        a,b,h=f.ravel(),np.roll(f,1,1).ravel(),np.roll(f,-1,1).ravel()
        x,y=(r[a]-r[h]),(r[b]-r[h])
        area=mag(np.cross(x,y))
        cot=(x*y).sum(1)/np.maximum(area,1.e-11)
        stiff=csr_matrix((cot,(a,b)),shape=(len(v),len(v)))
        stiff=stiff+stiff.T
        L=diags(np.asarray(stiff.sum(axis=1)).ravel())-stiff
        mass=np.bincount(a,area/6,minlength=len(v))
        frac=ramp(material[0,ids]-material[2,ids],20.,59.)
        weight=mass*2/(steel+frac*(grip-steel))**2
        shift=splu((L+diags(weight)).tocsc()[k][:,k]).solve
        s=real(np.ones(len(f)))
        frames=real(np.repeat(np.eye(3)[None],len(v),0))
        grad=np.zeros_like(v)
        for _ in range(int(steps)):
            grad.fill(0.)
            lib.settle(ref(f),len(f),ref(r),ref(v),ref(frames),ref(s),ref(grad),*map(C.c_double,(hi,lo,turn,1.53)))
            v[k]+=shift(grad[k])
        after[ids[k]]=v[k]
    q.v=after.astype(q.v.dtype)
