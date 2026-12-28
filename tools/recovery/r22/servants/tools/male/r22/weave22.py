"""Fabric and skin at a joined armhole. Use anatomical distances on
the source garment for the two sides, with optional attached equipment.
The neutral texture and topology stay in their own material space.
"""
from cloth22 import *
from gear22 import colour,assign,knee

def arms(q,w,g,j):
    x,y,z=q.v.astype('d').T
    a=x*(1 if j==5 else -1)
    rest=np.linalg.inv(q.bind)[:,:3,3]
    # The sleeve touches the inner seam in this bind. Proportion the
    # field by a harmonic extension from known shirt and arm surfaces.
    # Identify the cuff-side component below the true attachment. This
    # excludes the flank even where its surface lies next to an elbow.
    height=1.244 if j==5 else 1.224
    if q.name=='Leather':height=1.266
    ids=np.flatnonzero((z<height)&(z>.86))
    _,part=connected_components(g[ids][:,ids],directed=False)
    mark=part[(a[ids]>.284)&(z[ids]>.983)&(z[ids]<1.074)]
    group=np.bincount(mark).argmax()
    fix=np.zeros(len(a),bool)
    fix[ids[part==group]]=True
    assert a[fix].min()>.115
    limb=fix&(z>1.089)
    body=(~fix)&(z>1.102)&(z<height)
    raw=ramp(a,.167,.247)
    arm=np.maximum(ramp(a,.197,.295)*ramp(z,1.50,1.388),raw*ramp(z,1.35,1.192))
    skin=0.
    if q.name=='Jacket' and j==5:
        # Riveted hard shoulder shield and exposed arm below short sleeve.
        r,b=q.pigment[0],q.pigment[2]
        skin=ramp(r-b,25.,64.)*ramp(a,.158,.199)*ramp(z,1.407,1.338)
        arm*=ramp(z,1.438,1.328)
        arm=np.maximum(arm,skin)
    target=np.where(fix,1.,np.where(body,0.,arm))
    domain=(a>.122)&(z>height-.001)&(z<1.536)&~fix
    alpha=smooth_field(g,target,domain,7.5+19.*skin+z*0)
    alpha=ramp(alpha,.086,.934)
    alpha=np.maximum(alpha,ramp(a,.198,.254)*ramp(z,1.310,1.222))
    alpha=np.maximum(alpha,ramp(a,.259,.287)*ramp(z,1.276,1.191))
    alpha[fix]=1
    alpha[body]=0
    # The layer of skin below a bracer rotates with the forearm.
    bis=unit(unit(rest[j+1]-rest[j])+unit(rest[j+2]-rest[j+1]))
    d=(q.v-rest[j+1])@bis
    fore=ramp(d,-.075,.076)
    clav=ramp(a,.115,.211)*ramp(z,1.241,1.436)
    out=np.zeros_like(w)
    out[:,1]=(1.-alpha)*(1.-clav)
    out[:,j-1]=(1.-alpha)*clav
    out[:,j]=alpha*(1.-fore)
    out[:,j+1]=alpha*fore
    fade=ramp(a,.094,.156)*ramp(z,1.565,1.493)
    fade*=np.maximum(ramp(a,.213,.259),ramp(z,1.115,1.192))
    fade*=ramp(z,.869,.909)
    fade[limb]=1.
    return mix(w,out,fade[:,None])
def rails(q,w,g):
    for j in (5,9):w=arms(q,w,g,j)
    x,y,z=q.v.T
    # Preserve the rigid head above the collar. Never pull on a lip or
    # a cheek when a sleeve flips forward over the shoulder girdle.
    face=ramp(z,1.526,1.594)*ramp(abs(x),.130,.086)
    face=np.maximum(face,ramp(z,1.551,1.592))
    w=mix(w,np.eye(20)[3],face[:,None])
    for j,s in [(12,1),(16,-1)]:
        cross=ramp(-s*x,.002,.045)
        w[:,0]+=cross*w[:,j]
        w[:,j]*=1.-cross
    return w
def finish(q,w,g):
    w[q.fixed]=np.eye(20)[w[q.fixed].argmax(1)]
    d=dijkstra(g,directed=False,indices=np.flatnonzero(q.fixed),min_only=True)
    q.edge_falloff=ramp(d,0.,.046)
    return w
def jacket(q,w,g):
    q.pigment=colour(q)
    w=rails(q,w,g)
    x,y,z=q.v.T
    a=abs(x)
    # Shield underside slopes upward at its innermost opening.
    lower=1.414+np.clip(-y-.081,0,.164)*.146
    shield=(x>.194)&(z>lower)
    assign(w,shield,4,1.)
    shins=(z<.365)&(z>.215)
    for j,s in [(13,1),(17,-1)]:
        force=ramp(z,.465,.365)*ramp(z,.145,.215)
        assign(w,(s*x>0)&(force>0),j,force)
        assign(w,shins&(s*x>0),j,1.)
    # The metal buckle at the hem originally shared two opposing bends.
    # Hold the face together. Give the adjoining leather room to slide.
    buckle=ramp(abs(x+.001),.122,.054)*ramp(z,1.0,1.062)*ramp(z,1.203,1.145)*ramp(y,.035,.074)
    q.buckle=buckle>.9999
    pressure=np.array([.51,.49]+[0.]*18)
    w=mix(w,pressure,buckle[:,None])
    q.fixed=shield|shins|q.buckle
    q.plate_frames='jacket'
    w=finish(q,w,g)
    w[q.buckle]=pressure
    return w
def guard(q,t):
    # Follow the acromion around its inner strap. Permit elevation under
    # a rising deltoid, but keep the edge off the ear.
    R=t[1,:3,:3]
    rest=np.linalg.inv(q.bind[5])[:3,3]
    f=R.T@(q.p[6]-q.p[5])/q.L[5]
    shift=R.T@(q.p[5]-t[1,:3,3])-rest
    elevation=ramp(f[2],-.84,.25)
    open_seam=ramp(f[2],.18,.68)
    roll=.27*(f[0]-.35)+.22*elevation+.195*open_seam
    travel=f[1]+.22
    C=Rot.from_rotvec([.31*travel,-roll,.205*travel]).as_matrix()
    pivot=np.array([.176,-.074,1.456])
    move=np.array([.009*elevation,.017*travel,.080*elevation+.029*ramp(f[2],-.05,.53)+.038*open_seam])+.64*shift
    t[4,:3,:3]=R@C
    t[4,:3,3]=t[1,:3,3]+R@(pivot-C@pivot+move)
    scapula(q,t,9,.29)
    from gear22 import flexguard
    for j in [12,16]:flexguard(q,t,j,.365,.242,66.,139.)
    return t
def drape(q,v):
    import fold22
    fixed=v.copy()
    if not hasattr(q,'rolls'):
        q.rolls=[fold22.Crease(q,5),fold22.Crease(q,9)]
        q.lapels=[fold22.Pad(q,j)for j in (12,16)]
    fold22.folds(q,v)
    for c in q.lapels:c.apply(q,v,.082,.037,1.22,53,124,.024,.20)
    v[:]=mix(fixed,v,q.edge_falloff[:,None])

def scapula(q,t,j,portion):
    # A sliding fabric cap bridging clavicle and upper arm. The skin
    # frame rotates around the moving glenoid, without altering FK.
    C=t[j-1,:3,:3];H=t[j,:3,:3]
    pivot=np.linalg.inv(q.bind[j])[:3,3]
    v=t[j-1,:3,3]+C@pivot
    rise=(q.d[1].T@(q.p[j+1]-q.p[j]))[2]/q.L[j]
    f=portion*(.23+.77*ramp(rise,-.83,.41))
    D=turn(C,H,f)
    t[j-1,:3,:3]=D
    t[j-1,:3,3]=v-D@pivot
def correct(q,v,last=False):
    from seam22 import Patch
    if not hasattr(q,'outer'):
        q.outer=[]
        for s in [1,-1]:
            q.outer.append(Patch(q,s,[.196,-.087,1.256],[.088,.159,.121],.95,.33,amount=.56))
        q.outer.append(Patch(q,-1,[.212,-.016,1.334],[.088,.124,.128],.955,.42,amount=.5,minimum=.69))
        q.outer.append(Patch(q,-1,[.284,-.041,1.182],[.106,.093,.129],.98,.37,amount=.63,minimum=.66))
    for i,r in enumerate(q.outer):
        if i==3:
            f=angle(q.p[10]-q.p[9],q.p[11]-q.p[10])
            amount=ramp(f,40.,76.)
        else:
            j=5 if i==0 else 9
            u=q.d[1].T@(q.p[j+1]-q.p[j])/q.L[j]
            amount=max(ramp(u[1],.08,.61),ramp(u[2],-.71,.03))
        r.apply(v,amount*(.36 if last else 1.))
    seams(q,v,last)

def seams(q,v,last):
    from seam22 import Patch
    if not hasattr(q,'lining'):
        q.lining=[
            Patch(q,1,[.257,-.098,1.194],[.057,.082,.082],.91,.38,amount=.42,minimum=.72),
            Patch(q,1,[.191,-.143,1.297],[.058,.108,.081],.9,.23,amount=.42),
            Patch(q,-1,[.212,-.042,1.287],[.099,.152,.114],.94,.58,amount=.62,minimum=.75),
            Patch(q,-1,[.240,-.111,1.391],[.103,.172,.145],.96,.47,amount=.73,minimum=.66),
            Patch(q,-1,[.260,-.170,1.403],[.101,.082,.114],.87,.26,amount=.55,minimum=.73),
            Patch(q,-1,[.304,-.034,1.201],[.098,.081,.119],.85,.38,amount=.53,minimum=.69)]
    left=q.d[1].T@unit(q.p[10]-q.p[9])
    right=q.d[1].T@unit(q.p[6]-q.p[5])
    r=angle(q.p[6]-q.p[5],q.p[7]-q.p[6])
    v1=ramp(left[2],.03,.43)
    v2=ramp(left[2],.56,.86)
    amounts=(ramp(r,67,90)*ramp(right[0],.44,.87),ramp(right[1],.12,.48),
             max(v1,.48*ramp(left[1],.18,.59)),v2,v1,ramp(left[2],.24,.51)*ramp(-left[0],.45,.8))
    for p,a in zip(q.lining,amounts):p.apply(v,a*(.33 if last else 1.))
