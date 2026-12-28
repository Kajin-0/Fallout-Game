"""Render modifier on the original brow, eyelids, cheeks and lip surface.

Split triangles barycentrically (interpolate UV per corner, share midpoints),
apply a small three-dimensional orbital relief. Parent cage remains reversible,
including vertex groups, wound geometry and the original UV layer.
"""
from anchor22 import *
from scipy.ndimage import gaussian_filter,map_coordinates

def refine(v,f,tex,n=3):
    for _ in range(n):
        count=len(v)
        edge=np.stack([f,np.roll(f,-1,axis=1)],axis=-1).reshape(-1,2)
        val,inv=np.unique(edge.min(1)*np.int64(count)+edge.max(1),return_inverse=True)
        v=np.vstack((v,(v[val//count]+v[val%count])*.5))
        split=np.hstack([f,count+inv.reshape(-1,3)])
        indices=np.array([0,3,5,3,1,4,5,4,2,3,4,5])
        f=split[:,indices].reshape(-1,3).astype('i')
        tex=np.concatenate([tex,(tex+np.roll(tex,-1,axis=1))*.5],axis=1)[:,indices].reshape(-1,3,2)
    return v,f,tex
def detail(q,v,subdiv=3):
    center=v[q.faces].mean(1)
    # Outside this selection the field vanishes. Border interpolation is
    # linear, so leaving the adjacent plates at full triangle size is exact.
    keep=(center[:,1]>.037)&(center[:,2]>1.567)&(center[:,2]<1.745)
    include=np.unique(q.faces[keep])
    vv,f,tex=refine(v[include],np.searchsorted(include,q.faces[keep]).astype('i'),q.uv[keep],subdiv)
    # Smooth fitted brow profile at 0.25 mm. Linear interpolation applies
    # in actual metres, including corrected lateral distances on both sides.
    def project(p):
        return np.c_[500+p[:,0]*4000,400+(1.666-p[:,2])*4000,p[:,1]]
    height,ix,_=surface(project(v),q.faces,1000,800)
    screen=project(vv)[:,:2].T[::-1]
    field=gaussian_filter(np.where(ix>=0,height,.06),14.)
    smooth=map_coordinates(field,screen,order=1)
    other=map_coordinates(field,[screen[0],976-screen[1]],order=1)
    x,y,z=vv.T;u=abs(x+.003)
    gate=ease((y-.064)/.023)*ease((z-1.587)/.021)*ease((1.723-z)/.014)
    gate*=ease((.069-u)/.018)
    # Relax the ledge, paying particular attention to the outer corner.
    wide=map_coordinates(gaussian_filter(np.where(ix>=0,height,.06),27.),screen,order=1)
    smooth+=(wide-smooth)*.87*bell((u-.054)/.012)*bell((z-1.694)/.016)
    target=smooth+.29*(other-smooth)*bell((z-1.681)/.039)*ease((.052-u)/.018)
    diff=(target-y)*(.87+.085*bell((z-1.69)/.022))
    diff*=1-.92*bell(u/.019)*bell((z-1.64)/.033)
    diff*=1-.55*bell(u/.025)*bell((z-1.613)/.014)
    # A small residual against the original surface preserves local
    # planes while removing the rigid step above the eye.
    t=(x+.003)/.161;h=(z-1.681)/.154+.243
    r,up,lo=eyelid(4,t,h)
    line=.241+.002*r
    globe=.1046-.0034*r*r-.0025*r-.00165*((h-line)/.056)**2
    w=ease((1.45-abs(r))/.91)*ease((h-.093)/.115)*ease((.352-h)/.085)
    diff+=.83*w*(globe-y-diff)
    # Fitted upper and lower margins, lash roll and a soft crease.
    span=ease((1.17-abs(r))/.29)
    diff+=span*(.00132*bell((h-up-.004)/.012)+.00054*bell((h-lo+.004)/.011)
              -.00067*bell((h-up-.022)/.011)-.00027*bell((h-lo+.022)/.012)
              +.00035*bell((h-lo+.043)/.020))
    diff+=.0025*bell((u-.033)/.022)*bell((z-1.658)/.019)
    diff+=.00094*bell((u-.038)/.016)*bell((z-1.678)/.023)
    diff+=.0014*bell((u-.016)/.012)*bell((z-1.679)/.021)
    diff-=.0025*bell((u-.047)/.019)*bell((z-1.694)/.009)
    diff+=.0013*bell((u-.027)/.021)*bell((z-1.701)/.01)
    diff+=.0016*bell((u-.052)/.012)*bell((z-1.688)/.007)
    # Soften the mouth corners and restore volume at the lip roll.
    seam=-.199+.003*np.cos(t*48)-.009*ease((abs(t)-.08)/.07)
    diff+=(.00095*bell((h-seam+.019)/.013)-.00085*bell((h-seam)/.008)
        +.00056*bell((h-seam-.013)/.011))*ease((.17-abs(t))/.076)
    diff*=gate
    # Soft limit near the pre-existing left socket hollow and at eye corners.
    diff=.007*np.tanh(diff/.007)
    new=vv.copy();new[:,1]+=diff
    dot=np.einsum('ij,ij->i',normals(vv,f),normals(new,f))
    # Back-facing strips keep the donor if the graph overhangs. Interpolate
    # the displacement along the faces, avoiding a smooth-to-sharp transition.
    adj=adjacency(vv,f)
    for _ in range(3):
        diff+=gate*(adj@(y+diff)-(y+diff))*.42
    new[:,1]=y+diff
    dot=np.einsum('ij,ij->i',normals(vv,f),normals(new,f))
    for j in range(4):
        weak=dot<.152
        if not np.any(weak):break
        gain=np.zeros(len(new))
        gain[f[weak].ravel()]=1
        for _ in range(2):gain=np.maximum(gain,(adj@gain)*.90)
        diff+=gain*((adj@diff)-diff)*.76
        new[:,1]=vv[:,1]+diff
        dot=np.einsum('ij,ij->i',normals(vv,f),normals(new,f))
    # For a displacement along y, oriented triangle area is affine in
    # the three offsets. Project failing triangles onto that half-space.
    a,b,c=vv[f].transpose(1,0,2)
    n=np.cross(b-a,c-a)
    gb=np.einsum('ij,ij->i',np.cross([0,1,0],c-a),n)
    gc=np.einsum('ij,ij->i',np.cross(b-a,[0,1,0]),n)
    G=np.stack([-gb-gc,gb,gc],1)
    A=(n*n).sum(1)
    for _ in range(80):
        deficit=-.68*A-np.einsum('ij,ij->i',G,diff[f])
        sel=np.flatnonzero(deficit>1e-4*A)
        if not len(sel):break
        ids=f[sel].ravel()
        base=G[sel]
        proposed=(deficit[sel]/(base*base).sum(1))[:,None]*base
        norm=np.maximum(np.bincount(ids,minlength=len(vv)),1)
        diff+=np.bincount(ids,proposed.ravel(),minlength=len(vv))/norm
    new[:,1]=vv[:,1]+diff
    dot=np.einsum('ij,ij->i',normals(vv,f),normals(new,f))
    assert dot.min()>0
    print('detail triangles',len(f),'turned',int((dot<=0).sum()),round(dot.min(),4),'displacement',np.round(np.percentile(diff,[0,2,50,98,100])*1000,2))
    # The interior original vertices are part of the refined surface.
    out=np.vstack((v,new[len(include):]))
    out[include]=new[:len(include)]
    remap=np.r_[include,np.arange(len(v),len(out))]
    f=np.vstack([q.faces[~keep],remap[f]]).astype('i')
    uv=np.vstack([q.uv[~keep],tex]).astype('f')
    return out,f,uv
if __name__=='__main__':
    from types import SimpleNamespace
    q=actor('Vault')
    v=adjust(q)
    a,f,t=detail(q,v)
    obj=SimpleNamespace(faces=f,uv=t)
    np.savez(O/'vault-detail.npz',v=a.astype('f'),f=f,uv=t)
    preview(obj,a,Image.open(O/'vault-tone.png'),'detail'+sys.argv[1])
