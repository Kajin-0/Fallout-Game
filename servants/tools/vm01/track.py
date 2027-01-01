"""Review-only world controls on a copy of the registered male skeleton.

Distances in metres. Keep authored segment lengths and rotate the entire
distal frame with its chain. The hand and implement share one end transform.
"""
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.sparse import csr_matrix
from bind76 import ramp


def unit(v):
    return v/max(np.linalg.norm(v),1.e-10)


def between(a,b):
    a,b=unit(a),unit(b)
    return Rotation.from_quat(np.r_[np.cross(a,b),1.+a@b]).as_matrix()


def mixtrack(before,after,t,parents):
    p,a=before
    q,b=after
    m=(1-t)*p+t*q
    r=m.copy()
    for j in range(2,len(m)):
        k=parents[j]
        length=(1-t)*np.linalg.norm(p[j]-p[k])+t*np.linalg.norm(q[j]-q[k])
        r[j]=r[k]+length*unit(m[j]-m[k])
    u=Rotation.from_matrix(b@a.transpose(0,2,1))
    return r,Rotation.from_rotvec(u.as_rotvec()*t).as_matrix()@a


def bend(p,a,j,k,l,end,elbow,hand,amount):
    """Two link bend with a soft pole. The wrist is the terminal frame."""
    x,y,z=p[[j,k,l]]
    target=z*(1-amount)+np.array(hand)*amount
    pole=y*(1-amount)+np.array(elbow)*amount
    d=unit(target-x)
    v=unit(pole-x-d*((pole-x)@d))
    l0=np.linalg.norm(x-y);l1=np.linalg.norm(y-z)
    s=np.clip(np.linalg.norm(target-x),abs(l0-l1)+.001,l0+l1-.002)
    h=(l0*l0-l1*l1+s*s)/(2*s)
    knee=x+h*d+np.sqrt(max(l0*l0-h*h,0))*v
    wrist=x+s*d
    u=between(y-x,knee-x);b=between(z-y,wrist-knee)
    p[j:k]=(p[j:k]-x)@u.T+x
    p[k:l]=(p[k:l]-y)@b.T+knee
    a[j:k]=u@a[j:k];a[k:l]=b@a[k:l]
    # Most palm roll is preserved in world coordinates on pickup.
    follow=0 if end in (44,76) else .35 if end in (37,69) else 1
    g=Rotation.from_rotvec(follow*Rotation.from_matrix(b).as_rotvec()).as_matrix()
    p[l:end]=(p[l:end]-z)@g.T+wrist
    a[l:end]=g@a[l:end]


def lower_arm(p,a,side,angle):
    j=14+side;end=37+side
    v=p[j+3]-p[j]
    u=Rotation.from_rotvec(unit(np.cross(v,[0,0,-1]))*angle).as_matrix()
    p[j:end]=(p[j:end]-p[j])@u.T+p[j]
    a[j:end]=u@a[j:end]


def change(name,frame,src,reference):
    p,a=[q.copy() for q in src]
    if name=='free/Pickup':
        # Correct chord shortening introduced by resampling the controls.
        for i in (0,32):
            for j,k,last in [(14,17,37),(17,20,37),(37,40,44),(40,42,44)]:
                j+=i
                k+=i
                v=p[k]-p[j]
                p[k:last+i]+=unit(v)*np.linalg.norm(reference[k]-reference[j])-v
        depth=ramp((.915-p[1,2])/.36)
        u=ramp((.805-p[1,2])/.30)
        for s in [0,32]:
            j=37+s
            target=p[j+5].copy()
            pole=p[j+3].copy()
            if s==0:
                pole[0]-=.084
                target[0]-=.045
            else:
                target[1]-=.059
                pole[0]-=.022
                pole[2]+=.018
            bend(p,a,j,j+3,j+5,j+7,pole,target,u)
        # Reach around the leading knee. Start moving clear before the
        # forearm descends to the thigh and retain that arc on the way up.
        for s,sign in [(0,1),(32,-1)]:
            j=14+s
            h=p[j+6].copy()
            pole=p[j+3].copy()
            if s==0:
                pole[0]=.414
                pole[1]+=.065
                h[0]=.413-.181*u
                h[1]+=.060+.004*u
            else:
                h[0]=-.382+.28*u
                pole[0]=-.343+.084*u
                h[1]+=.044
            bend(p,a,j,j+3,j+6,j+23,pole,h,depth)
        p[:,1]+=.302*ramp((8-frame)/2.0)*(.18+.82*ramp((frame+.25)/2.25))
    if name=='stick/Equip':
        # Look toward the drawing hand and then track the rising tool.
        yaw=np.interp(frame,range(9),[0,-17,-37,-40,-29,-17,-8,-3,0])
        nod=np.interp(frame,range(9),[0,-1,0,3,5,3,0,0,0])
        for j,w in [(8,.16),(9,.25),(10,.32),(11,.27)]:
            rot=Rotation.from_euler('zx',[yaw*w,nod*w],degrees=True).as_matrix()
            p[j:12]=(p[j:12]-p[j])@rot.T+p[j]
            a[j:12]=rot@a[j:12]
    if name=='stick/Slash':
        # Rotate the front elbow about the shoulder-to-wrist axis to
        # preserve contact position. Let the trailing arm descend.
        amount=ramp((frame-2)/3.4)*ramp((10-frame)/2.6)
        x,y,z=p[[14,17,20]]
        axis=unit(z-x)
        delta=y-x-axis*((y-x)@axis)
        down=np.array([0,0,-1.])
        tgt=down-axis*(down@axis)
        angle=np.arctan2(np.cross(delta,tgt)@axis,delta@tgt)
        g=Rotation.from_rotvec(axis*np.clip(angle,-.85,.85)*amount).as_matrix()
        p[14:20]=(p[14:20]-x)@g.T+x
        a[14:20]=g@a[14:20]
        # Fade forearm roll into the unchanged palm.
        for j,w in [(18,.33),(19,.66)]:
            axis=unit(p[20]-p[17])
            a[j]=Rotation.from_rotvec(-np.clip(angle,-.85,.85)*amount*w*axis).as_matrix()@a[j]
        lower_arm(p,a,32,.42*ramp((frame-4)/2.4)*ramp((11-frame)/2.5))
    return p,a


def local_field(r,faces,active,anchor):
    """Precompute directed material edges. Use connectivity, never Euclidean
    neighbors across the groin, the elbow fold or the two sleeves."""
    from scipy.sparse import coo_matrix,diags
    edges=np.vstack([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]])
    i,j=edges.T
    graph=coo_matrix((np.ones(len(i)),(i,j)),shape=(len(r),len(r))).tocsr()
    graph+=graph.T
    ids=np.flatnonzero(active>1e-5)
    graph=graph[ids]
    row,col=graph.nonzero()
    length=np.linalg.norm(r[ids[row]]-r[col],axis=1)
    weights=1/np.maximum(length,.003)
    weights/=np.bincount(row,weights,minlength=len(ids))[row]
    return ids,row,col,length,weights,active[ids,None],anchor


def relax(v,info,steps=15):
    ids,row,col,length,w,b,anchor=info
    orig=v[ids].copy()
    for _ in range(steps):
        vec=v[col]-v[ids][row]
        ln=np.linalg.norm(vec,axis=1).clip(1.e-6)
        gap=ln-np.clip(ln,.88*length,1.12*length)
        g=w*gap/ln
        update=np.stack([np.bincount(row,g*vec[:,i],minlength=len(ids)) for i in range(3)],1)
        v[ids]+=.78*b*update+(.035+anchor*(1-b))*(orig-v[ids])
    return v


def sleeve_weights(actor,prior,r,old,head,triangles):
    from scipy.sparse import coo_matrix,diags
    x,y,z=r.T
    w=prior.toarray()
    # Blend into the socket across the actual sleeve length, instead of
    # a short vertical band immediately below the plate edge.
    for off,idx,side in [(0,5,x),(32,9,-x)]:
        use=old[:,idx:idx+2].sum(1)
        arm=ramp((side-.105)/.122)*ramp((z-1.075)/.12)*ramp((1.463-z)/.079)
        arm*=ramp(use/.72)
        cap=ramp((z-1.219)/.21)
        turn=ramp((1.365-z)/.10)
        mix=(.93 if actor=='Combat' else .91)*arm
        w*=1-mix[:,None]
        w[:,12+off]+=.65*mix*cap
        w[:,14+off]+=mix*(1-.65*cap)*(1-.53*turn)
        w[:,15+off]+=mix*(1-.65*cap)*.53*turn
        if actor=='Metal':
            # Move the hinge blend out of the hard cuff.
            m=ramp((z-1.076)/.079)*ramp((1.323-z)/.075)*ramp((side-.20)/.065)*ramp(use/.7)*.87
            b=ramp((z-1.114)/.165)
            w*=1-m[:,None]
            w[:,16+off]+=m*b
            w[:,17+off]+=m*(1-b)
    i,j=np.vstack([triangles[:,[0,1]],triangles[:,[1,2]],triangles[:,[2,0]]]).T
    g=coo_matrix((np.ones(len(i)),(i,j)),shape=(len(w),len(w))).tocsr()
    g+=g.T
    g=diags(1/np.maximum(1,g.sum(1).A1))@g
    soft=ramp((z-1.05)/.082)*ramp((1.46-z)/.06)*ramp((abs(x)-.095)/.115)
    soft[head]=0
    for _ in range(5 if actor=='Metal'else 8):
        w+=.74*soft[:,None]*(g@w-w)
    w[w<1.e-5]=0
    w/=w.sum(1)[:,None]
    out=csr_matrix(w);out.dominant=w.argmax(1)
    return out


def foot_shell(v,r,base,p,actor):
    # Only material below the boot shaft can change. Keep free-foot
    # clearance and preserve the shoe's rigid lower cross section.
    for side,off in [(12,0),(16,32)]:
        active=base[:,side:side+4].sum(1)>.5
        foot=active&(r[:,2]<.16)
        z=v[foot,2].min()
        if z>=0:continue
        move=ramp((.372-r[:,2])/.21)*active
        v[:,2]+=move*(-z)
    return v


def inner_thigh(v,r,regions,rest,basis,p,a):
    """Support the facing walls of the trouser fork. Use each femur
    in its own frame, with one continuous transition into the pelvis."""
    x,y,z=r.T
    for sign,j,idx in [(1,37,12),(-1,69,16)]:
        side=x*sign
        mask=ramp((.172-side)/.103)*ramp(side/.053)*ramp((z-.566)/.144)*ramp((.928-z)/.095)
        mask*=ramp((regions[:,idx]+regions[:,0]-.38)/.46)*ramp((.169-abs(y))/.092)
        use=np.flatnonzero(mask>0)
        def place(link):
            return (r[use]-rest[link])@(a[link]@basis[link].T).T+p[link]
        hip=place(1)
        leg=place(j)
        bias=ramp((.925-z[use])/.173)[:,None]
        delta=hip+bias*(leg-hip)-v[use]
        # Preserve muscle relief. Bound the contribution of the underlying
        # guide even at a long airborne stride.
        length=np.linalg.norm(delta,axis=1)
        v[use]+=delta*(mask[use]*.46/np.sqrt(1+(length/.044)**2))[:,None]
    return v


def transfer_field(r, f, raw, head):
    """Diffuse only the review offsets across the dense registered suit.

    Transfer by connected edges. Keep the high-resolution posed surface as
    the origin of motion, without smoothing its existing relief or normals.
    """
    from scipy.sparse import coo_matrix, diags
    idx = np.flatnonzero(raw.max(0))
    weights = raw[:, idx].copy()
    i,j = np.vstack([f[:,[0,1]], f[:,[1,2]], f[:,[2,0]]]).T
    graph = coo_matrix((np.ones(len(i)), (i,j)), shape=(len(r),len(r))).tocsr()
    graph += graph.T
    graph = diags(1 / np.maximum(1,graph.sum(1).A1)) @ graph
    x,y,z = r.T
    sleeve = ramp((np.abs(x)-.098)/.074) * ramp((1.515-z)/.092)
    mix = ramp((z-.735)/.135) * ramp((1.518-z)/.064)
    blend = (.82 * mix * (1.-sleeve*ramp((1.008-z)/.099)))[:, None]
    blend[head]=0
    for _ in range(105):
        weights += blend * (graph @ weights - weights)
    out = np.zeros_like(raw)
    out[:, idx] = weights
    out[out < .00001] = 0
    out /= out.sum(1)[:,None]
    sparse = csr_matrix(out)
    sparse.dominant = out.argmax(1)
    return sparse
