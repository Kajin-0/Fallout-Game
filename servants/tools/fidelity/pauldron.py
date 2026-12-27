"""Pose-space body correction for Metal's right shoulder at full extension."""
import numpy as np
from PIL import Image
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import factorized
from scipy.spatial.transform import Rotation
from project_rig import LockedRig


def regions(q):
    # Work in the induced body submesh. Albedo is read only on those
    # triangles. The rim and the arm meet in one fused surface on this fit.
    lut=np.full(len(q.source.v),-1,int)
    lut[q.source.body]=np.arange(len(q.v))
    body=lut[q.faces]
    inside=body.min(1)>=0
    tri=body[inside]
    face=tri.reshape(-1)
    with Image.open(q.source.albedo) as tex:
        image=np.array(tex)
        uv=q.uv[inside].reshape(-1,2)
        c=image[((1-uv[:,1])*tex.height).astype(int).clip(0,tex.height-1),
                (uv[:,0]*tex.width).astype(int).clip(0,tex.width-1),:3].astype(float)
    warm=np.bincount(face,c[:,0]-c[:,2],minlength=len(q.v))/np.maximum(1,np.bincount(face,minlength=len(q.v)))
    edge=np.sort(np.column_stack((face,np.roll(tri,1,axis=1).reshape(-1))),axis=1)
    return warm,np.unique(edge,axis=0)


def socket(q,pose,amount):
    v=q.v.astype(float)
    p=q.neutral[5,:3,3]
    x,y,z=v.T
    warm,edges=regions(q)
    # The existing shoulder joint is the hinge. Follow the chest in yaw
    # and roll, independently of the twist of the arm about the blade.
    zone=(x>.128)&(z>1.187)
    zone[q.collar]=False
    link=edges[zone[edges].any(1)]
    i,j=link.T
    rim=zone&(x>.203)&(z>1.385)&(warm<35)
    arm=zone&(x>.224)&(warm>52)&(z>1.242)&(z<1.410)
    move=q.matrices() @ q.bind
    aim=move[1,:3,:3] @ Rotation.from_euler('x',amount,degrees=True).as_matrix()
    center=q.p[5]+move[1,:3,:3] @ np.array([.0,.008,.023])
    goal=pose.astype(float)
    goal[rim]=(v[rim]-p) @ aim.T+center
    goal[arm]=(v[arm]-p) @ move[5,:3,:3].T+q.p[5]
    # Preserve cuff, inner seam and torso. Constrain the outer cap exactly.
    free=zone & ~rim & (x>.146)&(z>1.212)
    stiff=np.full(len(v),.022)
    stiff[arm]=.8*np.clip((x[arm]-.224)/.032,.03,1)
    stiff[x<.185]=.18
    stiff[z<1.246]=.65
    dst=goal.copy()
    wr=v[i]-v[j]
    D=csr_matrix((np.r_[np.ones(len(i)),-np.ones(len(i))],
                  (np.r_[np.arange(len(i)),np.arange(len(i))],np.r_[i,j])),shape=(len(i),len(v)))
    weights=(.011/np.clip(np.linalg.norm(wr,axis=1),.0015,.055))**2
    B=abs(D).T @ diags(weights)
    W=D.T @ diags(weights)
    mat=W @ D+diags(stiff)
    solve=factorized(mat[free][:,free].tocsc())
    fix=stiff[free,None]*goal[free]-mat[free][:,~free] @ goal[~free]
    ids=np.unique(link)
    # Local/global as-rigid-as-possible solve only at the join. Weight
    # edge differences by rest length so short seams are not free to tear.
    for _ in range(13):
        S=(B[ids] @ ((dst[i]-dst[j])[:,:,None]*wr[:,None,:]).reshape(-1,9)).reshape(-1,3,3)
        u,_,vt=np.linalg.svd(S)
        u[:,:,2]*=np.linalg.det(u @ vt)[:,None]
        t=np.zeros((len(v),3,3))
        t[ids]=u @ vt
        aim=np.einsum('ijk,ik->ij',.5*(t[i]+t[j]),wr)
        dst[free]=solve(W[free] @ aim+fix)
    assert not np.any(dst[~zone]!=pose[~zone])
    assert not np.any(q.source.keep[q.source.body[zone]])
    q.socket_info={'cap':int(rim.sum()),'skin':int(arm.sum()),'angle':amount}
    for key,mask in [('surface',zone),('plate',rim),('muscle',arm)]:
        l=np.linalg.norm(wr,axis=1)
        k=mask[i]&mask[j]&(l>.003)
        q.socket_info[key]=[np.percentile(np.linalg.norm(h[i[k]]-h[j[k]],axis=1)/l[k],[2,50,98,100]).round(4).tolist() for h in [pose,dst]]
    if not (rim.sum()==1661 and arm.sum()==631):
        raise ValueError('Check shoulder registration on this source')
    if not np.isfinite(dst).all() or q.socket_info['plate'][1]!=[1.]*4:
        raise ValueError('Non-rigid shoulder guard')
    return dst


class ShellRig(LockedRig):
    """Keep the accepted track in every bone and apply a pose corrective
    to the body surface alone. Event IDs survive sparse pilot bakes."""
    extending=False

    def restore(self,key,index,m,row):
        super().restore(key,index,m,row)
        self.extending=(self.name=='Metal' and key=='knife/Thrust' and
                        row.get('event')=='impact')

    def skin(self):
        raw=super().skin()
        if not self.extending:
            return raw
        if not self.prop or self.prop[0]!='knife' or self.prop[1][1]<.65:
            raise ValueError('Review Metal shoulder clearance at contact')
        return socket(self,raw,38)
