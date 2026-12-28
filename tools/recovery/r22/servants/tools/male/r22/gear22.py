"""Bind-space controls for hard shells and the adjoining cloth and skin.
The metal shells are continuous with the body in the source topology. Their
cores follow a single rigid frame. Rivet margins meet a compliant transition.
"""
from motion22 import *
from cloth22 import ease,ramp,scale,smooth_field
from PIL import Image

def colour(q):
    tex=np.asarray(Image.open(O/(q.name+'.image')).convert('RGB'))
    u,v=q.uv.mean(1).T
    c=tex[((1-v)*(len(tex)-1)).astype(int),(u*(tex.shape[1]-1)).astype(int)].astype(float)
    count=np.maximum(1,np.bincount(q.faces.ravel(),minlength=len(q.v)))
    return np.array([np.bincount(q.faces.ravel(),x.repeat(3),minlength=len(q.v))/count for x in c.T])
def assign(w,t,target,value):
    a=np.array(value).ravel()[:,None]
    w[t]=mix(w[t],np.eye(20)[target],a[t] if len(a)>1 else a)
def knee(q,w):
    # Blend the thigh from the actual femoral heads. Cloth immediately
    # above and below the inseam follows the seat until the legs part.
    x,y,z=q.v.astype(float).T
    a=abs(x)
    u=ramp(a,.016,.152)
    hold=ramp(z,.768+.021*u,.927+.057*u)*ramp(z,1.082,1.019)
    leg=np.isin(w.argmax(1),[0,12,16])
    assign(w,leg&(a<.276)&(z>.752)&(z<1.079),0,hold*.87)
    return w
def metal(q,w,g):
    x,y,z=q.v.astype(float).T
    a=abs(x)
    t,s,b=colour(q)
    p=np.linalg.inv(q.bind)[:,:3,3]
    # The two sleeve openings are separate geodesic regions under a
    # single spiked shell. Use the unlit leather/skin boundary only in
    # the narrow band near each insertion.
    flank=ramp(a,.189,.255)
    limb=ramp(a,.180,.243)*ramp(z,1.39,1.251)
    skin=ramp(t-b,40.,71.)*ramp(a,.190,.252)*ramp(z,1.437,1.339)
    init=np.maximum(skin,limb)
    area=(a>.114)&(z>1.162)&(z<1.511)
    alpha=smooth_field(g,init,area,4.+8.*skin)
    arm=ramp(alpha,.05,.96)
    arm=np.maximum(arm,ramp(a,.219,.256)*ramp(z,1.31,1.208))
    cap=ramp(a,.112,.202)*ramp(z,1.247,1.403)
    cap=np.maximum(cap,ramp(a,.105,.140)*ramp(z,1.425,1.530))
    head=ramp(z,1.502,1.588)*ramp(a,.137,.091)*ramp(y,-.145,-.089)
    head=np.maximum(head,ramp(z,1.568,1.62)*ramp(a,.14,.116))
    neck=ramp(z,1.463,1.558)*ramp(a,.131,.098)*ramp(y,-.135,-.091)
    # Start with the spine. A hard belt sits on the bottom of the
    # breastplate. Allow the gap of canvas directly below it to flex.
    belt=ramp(z,1.019,1.108)
    for j,sign in ((5,1),(9,-1)):
        u=x*sign
        mask=(u>=0)&(z>.89)&((a>.246)|(z>1.009))
        plate=ramp(z,1.014,1.094)
        bis=unit(unit(p[j+1]-p[j])+unit(p[j+2]-p[j+1]))
        d=(q.v-p[j+1])@bis
        fore=ramp(d,-.083,.072)
        out=np.zeros_like(w)
        out[:,0]=(1-arm)*(1-belt)
        out[:,1]=(1-arm)*belt*(1-cap)*(1-neck)*(1-head)
        out[:,2]=(1-arm)*belt*(1-cap)*neck*(1-head)
        out[:,3]=(1-arm)*belt*(1-cap)*head
        out[:,j-1]=(1-arm)*cap*belt
        out[:,j]=arm*(1-fore)
        out[:,j+1]=arm*fore
        fade=np.maximum(plate,ramp(a,.233,.258))
        w[mask]=mix(w[mask],out[mask],fade[mask,None])
    # Greave and sabaton are separate rigid regions. The toe lever
    # turns under the stitched part of the forefoot.
    for j,sign in ((13,1),(17,-1)):
        # Use a continuous toe lever at the ball of the foot. Ankle and
        # toe are the only transforms below the welt. Sparse shin weights
        # on a spike tip used to drag its neighbours in different directions.
        u=unit((p[j+2]-p[j+1])*[1,1,0])
        r=(q.v-p[j+2])@u
        toe=ramp(r,-.084,.078)
        shin=ramp(z,.123,.192)*np.maximum(ramp(r,.18,.078),ramp(z,.157,.192))
        shin*=1.-ramp(y,.113,.187)*ramp(z,.183,.151)
        sole=(x*sign>0)&(z<.199)
        weight=np.column_stack([shin,(1.-shin)*(1.-toe),(1.-shin)*toe])
        w[sole]=0
        w[sole,j:j+3]=weight[sole]
        assign(w,(x*sign>0)&(z>=.199)&(z<.525),j,ramp(z,.525,.440))
    q.plate_frames='metal'
    q.plantar=(z<.123)|((y>.158)&(z<.175)&((w[:,15]+w[:,19])>.997))
    # Lock continuous areas of the guard to their rigid body, while the
    # inset at the joint is an elastic connection. The solver can only
    # move the short transition across this material boundary.
    q.fixed=((a>.205)&(z>1.470))|((a<.100)&(z>1.185)&(z<1.414))|((a>.262)&(z>.965)&(z<1.112))|((z>.195)&(z<.435))
    # Keep the entire inner spike rigid. Its base has a wider elastic
    # flange, while all joints above the rim follow the guard as a unit.
    q.fixed|=(a>.120)&(z>1.589)
    q.fixed|=(z>1.109)&(z<1.438)&(a<.148)&(w[:,1]>.92)
    q.fixed&=(w.max(1)>.92)
    from scipy.sparse.csgraph import dijkstra
    d=dijkstra(g,directed=False,indices=np.flatnonzero(q.fixed),min_only=True)
    q.edge_falloff=ramp(d,0.,.046)
    q.rims={side:q.v[(x*side>.119)&(x*side<.222)&(z>1.512)&(w[:,joint]>.48)].astype(float)
            for side,joint in ((1,4),(-1,8))}
    w[q.fixed]=np.eye(20)[w[q.fixed].argmax(1)]
    w=knee(q,w)
    assert np.all(w[q.fixed].max(1)==1.)
    return w
def pauldron(q,t,j):
    # Travel at the acromion and humerus direction drive a floating
    # guard about its inner rivet. Limit inward swing at the ear.
    s=1 if j==5 else -1
    R=t[1,:3,:3]
    rest=np.linalg.inv(q.bind[j])[:3,3]
    forward=R.T@(q.p[j+1]-q.p[j])/q.L[j]
    shift=R.T@(q.p[j]-t[1,:3,3])-rest
    lift=np.clip(forward[2]+.90,0,1.)
    a=np.clip((forward[1]+.20)*.32,-.23,.40)
    b=np.clip((s*forward[0]-.29)*.23+lift*.062,-.083,.146)
    delta=Rot.from_rotvec([a,-s*b,s*(forward[1]+.20)*.16]).as_matrix()
    pivot=np.array([s*.140,-.041,1.408])
    rel=pivot-delta@pivot+.49*shift+np.array([s*.008*lift,.023*(forward[1]+.20),.036*lift])
    # The inner spike can hit the temple on a high shot. Fit the plate
    # to the moving cranial volume in head space. Roll away from the ear
    # at the hinge and permit a small slide along the supporting strap.
    # Open the lower rim before the biceps sweeps across it. Anterior
    # elevation opens towards the back, abduction rolls out at the strap.
    fx,fy,fz=forward
    width=ramp(s*fx,-.04,.86)
    upper=ramp(fz,-.49,.40)
    front=ramp(fy,-.28,.62)
    shoulder=rest+shift
    P=shoulder+[s*.012,-.010,-.012]
    swing=upper*np.array([-15+front*31,-s*(17+7*width),s*(-5+front*6)])
    liftV=upper*.001*np.array([s*3.,30.-front*66.,71.])
    L=Rot.from_rotvec(np.radians(swing)).as_matrix()
    rel=P+L@(rel-P)+liftV
    delta=L@delta
    pivot0=rel+delta@pivot
    size=np.array([.121,.148,.148])
    center=t[3,:3,3]+t[3,:3,:3]@np.array([.004,.034,1.679])
    to_head=t[3,:3,:3]/size
    right=s*R[:,0]@to_head
    for _ in range(3):
        cloud=q.rims[s]@delta.T+rel
        vals=(cloud@R.T+t[1,:3,3]-center)@to_head
        h=vals@right
        delta2=h*h+(1.-(vals*vals).sum(1))*(right@right)
        req=(np.sqrt(np.maximum(delta2,0.))-h)/(right@right)
        k=np.where(delta2>0,req,0).argmax()
        if delta2[k]<=0 or req[k]<.0001:break
        need=min(.051,req[k]+.001)
        ang=min(.130,.76*need/max(.12,cloud[k,2]-pivot0[2]))
        slide=max(.003,need-ang*(cloud[k,2]-pivot0[2]))
        D=Rot.from_rotvec([0.,s*ang,0.]).as_matrix()
        rel=pivot0+D@(rel-pivot0)+[s*slide,0.,0.]
        delta=D@delta
    # At near-horizontal abduction the front loop on each guard
    # tightens. The two loops are stitched at different points in
    # the source. The left strap turns inward as the arm sweeps forward.
    strap=ramp(s*fx,.51,.773)*ramp(fz,-.246,.012)
    if strap:
        if s>0:
            angles=[0.,-8.,0.]
            slide=[.001,-.008,0.]
        else:
            strap*=ramp(fz,.16,.318)*ramp(shift[2],-.036,-.015)
            draw=ramp(fy,.12,.455)
            angles=[0.,0.,-12.*draw]
            slide=[.014+.011*draw,.014+.008*draw,.0065*ramp(fy,-.10,.23)]
        L=Rot.from_rotvec(np.radians(angles)*strap).as_matrix()
        rel=shoulder+L@(rel-shoulder)+strap*np.array(slide)
        delta=L@delta
    t[j-1,:3,:3]=R@delta
    t[j-1,:3,3]=t[1,:3,3]+R@rel
def flexguard(q,t,j,depth,roll,begin,end):
    # The shell can rock on its lower strap. The boot and the anatomical
    # shin remain on their original solution. The upper edge opens away
    # from the thigh (or elbow) only where the limb closes against it.
    z=q.p[j+1]
    u=unit(z-q.p[j]);w=unit(q.p[j+2]-z)
    strength=ramp(angle(u,w),begin,end)
    if strength==0:return
    pivot=z+depth*q.scale*w
    L=Rot.from_rotvec(unit(np.cross(u,w))*strength*roll).as_matrix()
    t[j+1,:3,:3]=L@t[j+1,:3,:3]
    t[j+1,:3,3]=pivot+L@(t[j+1,:3,3]-pivot)
def wearable(q,t):
    if getattr(q,'plate_frames','')=='leather':
        from leather22 import guard
        return guard(q,t)
    if getattr(q,'plate_frames','')=='jacket':
        from weave22 import guard
        return guard(q,t)
    if getattr(q,'plate_frames','')=='metal':
        for j in (5,9):
            pauldron(q,t,j)
            flexguard(q,t,j,*getattr(q,'elbow',(.258,.09,76,135)))
        for j in (12,16):
            # As the heel tucks under the seated knee the lower strap
            # takes the load. Avoid pulling the rigid shell off the welt.
            close=ramp(angle(q.p[j+1]-q.p[j],q.p[j+2]-q.p[j+1]),103.,126.)
            flexguard(q,t,j,*getattr(q,'greave',(.344+.059*close,.358-.056*close,59,134)))
        from trim22 import sole
        sole(q,t)
    return t
