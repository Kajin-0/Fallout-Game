"""Continuous palms and individually articulated fingers. Build once per local grip.
Millimetres internally. Project the soft pads on the actual weapon, never displace it.
"""
import ctypes as C
from functools import lru_cache
import numpy as np
from scipy.sparse import csr_matrix
from motion22 import *
from contact22 import solid,ptr,whole,real

dll=C.CDLL(str(O/'pads22.so'))
def surface(chains,pitch):
    parts=[];end=[0]
    for a in chains:
        for p,r in a:parts.extend(np.column_stack((p[:-1],p[1:],r[:-1],r[1:])))
        end.append(len(parts))
    a=real(parts);ends=whole(end)
    points=a[:,:6].reshape(-1,3)
    margin=a[:,6:].max()+pitch*3
    origin=np.floor((points.min(0)-margin)/pitch)*pitch
    dim=whole(np.ceil((points.max(0)+margin-origin)/pitch))
    n=44000
    vertices=np.empty((n,3));triangles=np.empty((3*n,3),'i');g=np.empty(n,'i')
    nf=dll.contour(ptr(origin),ptr(dim),C.c_double(pitch),ptr(ends),ptr(a),n,ptr(vertices),ptr(g),ptr(triangles))
    assert nf>0,(nf,dim)
    f=triangles[:nf].copy()
    nv=f.max()+1
    return vertices[:nv].copy(),f,g[:nv].copy()

def spherefit(chains,item):
    # Solve along each phalanx centreline, with a curvature penalty that
    # spreads a local contact to its neighbours. Keep the wrist anchors.
    points=[t for a in chains for t in a]
    lengths=np.asarray([len(p) for p,_ in points])
    n=lengths.sum();i=np.arange(n)
    ids=np.cumsum(lengths)-1
    e=np.delete(i,ids);t=e[np.isin(e-1,e)]
    p=np.vstack([p for p,r in points]);orig=p.copy();r=np.hstack([r for p,r in points])
    D=np.eye(n);L=D[e+1]-D[e];B=D[t+1]+D[t-1]-2*D[t]
    anchor=np.ones(n)*.024
    anchor[0:2]=[7.,2.]
    solve=np.linalg.inv(D+np.diag(anchor)+.42*L.T@L+.28*B.T@B)
    for k in range(8):
        m=item.measure(.001*p)
        depth=r+.58-1000*m[:,0]
        dp=np.clip(depth,0,14.)[:,None]*m[:,1:4]
        p=orig+solve@(p-orig+dp)
    for (curve,rad),piece in zip(points,np.split(p,ids[:-1]+1)):curve[:]=piece

def finish(v,f,g,item):
    edges=f[:,[0,1,1,2,2,0]].reshape(-1,2)
    a,b=edges.T
    adj=csr_matrix((1/np.maximum(1,np.bincount(a)[a]),(a,b)),shape=(len(v),)*2)
    for step in [.42,-.28,.41]:
        v+=step*(adj@v-v)
    if item:
        # Residual compressible pad and web contact, in the same local frame
        # as the rigid model. Do not move isolated samples with no support.
        neighbors=np.arange(len(v))
        for step in range(7):
            m=item.measure(v[neighbors]*.001)
            deep=.41-m[:,0]*1000
            dv=np.zeros_like(v)
            dv[neighbors]=np.clip(deep,0,2.2)[:,None]*m[:,1:4]
            region=np.zeros(len(v),bool)
            region[neighbors[deep>-4.1]]=True
            faces=f[region[f].any(1)]
            if not len(faces):break
            if step>=1:
                # A projecting corner can catch a face between vertices.
                links=faces[:,[0,1,1,2,2,0]].reshape(-1,2)
                links=links[links[:,0]<links[:,1]]
                centers=np.concatenate([v[links].mean(1),v[faces].mean(1)])
                h=item.measure(.001*centers)
                correction=np.clip(.38-h[:,0]*1000,0,2.25)[:,None]*h[:,1:4]
                for ids,val in [(links,correction[:len(links)]),(faces,correction[len(links):])]:
                    for row in ids.T:
                        use=mag(dv[row])<mag(val)
                        dv[row[use]]=val[use]
                if mag(dv).max()<.04:break
            v+=.40*dv+.52*(adj@dv)+.23*(adj@(adj@dv))
            neighbors=np.flatnonzero(region)
        # Close any cuts through sub-millimetre ridges missed by the
        # quadrature above. Keep all displacement on the yielding skin.
        from probe22 import Surface
        if not hasattr(item,'index'):item.index=Surface(1000*item.v,item.f)
        hand=Surface(v,f)
        for i in range(5):
            ids,n=hand.intersected(item.index)
            if not n:break
            ix=f[ids]
            a,b,c=v[ix].transpose(1,0,2)
            normal=norm(np.cross(b-a,c-a))
            dv=np.zeros_like(v)
            for row in ix.T:np.add.at(dv,row,-normal)
            dv=.49*norm(dv)
            v+=.52*dv+.40*(adj@dv)+.31*(adj@(adj@dv))
            hand.update(v)
    return v

def posture(x):
    # Straight along the side while carrying. Only take up the trigger
    # during the last part of a raise, clear it again after recoil.
    if hasattr(x,'indexArc'):return x.indexArc
    if x.clip.startswith('Fire'):return 1.
    if x.weapon=='pistol':
        if x.clip=='High':return (0.,0.,.10,1.,1.,.94,.44,.04,0.)[x.i]
        if x.clip=='ArcHigh':return (0.,0.,.36,.74,.72,.21,0.)[x.i]
        if x.clip=='Low':return (0.,.03,1.,1.,.92,.25,0.)[x.i]
        if x.clip=='ArcLow':return (0.,.34,.70,.62,.04)[x.i]
    if x.weapon=='smg10':
        if x.clip.startswith('Raise'):return (0.,.03,.56,1.)[x.i]
        if x.clip.startswith('LinkRaise'):return (.22,.87)[x.i]
    if x.weapon=='huntingRifle':
        if x.clip.startswith('Raise'):return (0.,0.,.44,1.,1.)[x.i]
        if x.clip.startswith('Lift'):return (0.,0.,.76,1.)[x.i]
    return 0.

def triggerfinger(kind,scale,F,curl=1.):
    smg=kind=='trigger'
    rifle=kind.startswith('stock')
    # Index curls into the guard. The other three wrap below the bow.
    index=np.array([[38,1,27],[39,18,26],[34,36,27],[25,50,28],[14,56,28],[5,57,29],[-4,57,30],[-11,54,31]],'d')
    if rifle:index[:,1]+=np.clip(F[0,1]*np.linspace(-26,-1,8),-12,16)
    if smg:index[:,1]+=[0,0,0,1,2,2,2,2]
    # Curl the phalanges at constant segment length. The fingertip
    # descends along the outside of the receiver before turning inwards.
    if curl<1.:
        line=np.array([[38,1,27],[39,16,35],[39,32,44],[38,46,52],
                       [37,57,59],[36,66,65],[35,76,69],[32,85,71]],'d')
        if smg:line[:,0]+=np.linspace(0,11,8)
        A=np.diff(line,axis=0);B=np.diff(index,axis=0)
        direction=(1.-curl)*norm(A)+curl*norm(B)
        direction[:,0]+=.40*np.sin(np.pi*curl)*np.linspace(.4,1.,7)
        direction[:,2]-=.19*np.sin(np.pi*curl)
        index[1:]=index[:1]+np.cumsum(norm(direction)*mag(B)[:,None],0)
    out=[index]
    for f in range(3):
        a=np.deg2rad(np.array([-6,9,29,54,83,108,133,149])*(1-f*.042))
        R=31.6+(3. if smg else 0)+.52*(2-f)+8.5*(scale-1)
        if rifle:a+=np.arctan2(F[1,0],F[0,0])*np.linspace(.50,.11,8)
        z=np.linspace(5.8-f*20*scale,-31.-f*18.9*scale,8)
        z+=np.array([0,-2,-6,-12,-9,-5,0,2])*(1.-.36*f)
        if f==0:
            z-=[.4,1.3,5,7,5,1,0,0]
            if smg:z-=[0.,.4,3.,5.,6.,4.,1.,0.]
        y=R*np.sin(a)+np.maximum(z*.32,-24)
        if not smg:
            z+=np.linspace(0,[2.,5.,9.][f]+(2. if rifle and f==2 else 0.),8)
            y-=np.linspace(0,f*2.,8)
        if f==2 and not smg:z+=np.array([0,0,0,.2,.4,.9,1.,1.])
        out.append(np.stack([R*np.cos(a)+np.linspace(5.,0,8),y,z],1))
    thumb=np.array([[40,-25,10],[30,-28,24],[15,-30,34],[-2,-30,34],[-18,-24,30],[-28,-11,26],[-33,4,19]],'d')
    if smg:thumb[:,2]+=3
    out.append(thumb)
    return out

def receiver(scale,Y):
    # Stay on the outside cheek of the action during both the suspended
    # carry and turn. Fingers clear the trigger frame and upper grip.
    out=[]
    for f in range(4):
        p=np.column_stack(([40,39,38,37,34,30,24,14],
                           Y+np.linspace(1.,1.04,8)*(32.6-f*21.8)*scale,
                           [111,99,89,78,68,60,53,51]))
        p[:,2]+=np.linspace(0,[.5,0,.4,4][f],8)
        p[-2:,0]+=[1.,3.8] if f>=2 else [0,0]
        out.append(p)
    out.append(np.array([[48,-15,117],[42,0,139],[32,11,150],[17,23,157],[1,29,159],[-16,32,155],[-28,32,144]],'d')+[0,Y,0])
    return out

def phalanges(name,side,kind,w,o,F,curl=1.):
    s=hands.size(name)
    thick=1+.65*(s-1.)
    # The support fingers encircle the same measured fore-end. The old
    # outfit socket used a 46 mm radius around a 38.5 mm support, leaving
    # air under the rifle when the trigger hand released for the action.
    # Register the finger paths to the handhold. Keep the glove thickness,
    # palm, receiver, cuff and wrist frame specific to the wearer.
    under=w=='huntingRifle' and kind.startswith('under')
    template='Vault' if under else name
    v,f,c,g=hands.geometry(template,side,'loose' if '@' in kind else kind)
    origin=o*1000
    def move(a):return origin+(a*1000)@F.T
    classic=[move(v[g==i].reshape(-1,10 if i==5 else 9,3).mean(1)) for i in range(1,6)]
    sock=move(hands.spec(name,side,kind)[1])
    if w in ('pistol','smg10','huntingRifle') and kind.startswith(('sidearm','stock','trigger')):
        pts=triggerfinger(kind,thick,F,curl)
    elif kind=='saddle' or kind.startswith(('turn@','ready@')):
        pts=[]
        for i in range(4):
            y=(1.5-i)*22.5*thick
            p=np.column_stack(([19,28,34,37,37,36,35,33],
                               np.linspace(1.,1.04,8)*y+np.array([-8,2,10,14,17,19,21,21]),
                               [151,144,135,122,109,98,90,85]))
            p[:,0]-=np.linspace(4.5,1.,8)*(1.5-i)
            p[:,2]+=np.linspace(1.,.6,8)*y*.37
            pts.append(p)
        pts.append(np.array([[-45,-36,149],[-44,-13,145],[-43,6,141],
                             [-42,21,133],[-40,35,127],[-39,45,118],[-37,52,109]],'d'))
        from receiver22 import saddle,regrasp
        if '@' in kind:
            k,v=kind.split('@')
            guides=lambda a:saddle([p.copy() for p in pts],a)
            pts=regrasp(thick,k,origin,F,float(v),guides)
        else:pts=saddle(pts,origin)
    elif kind=='fist':
        pts=[]
        for i in range(4):
            z=(1.5-i)*20.6
            t=np.deg2rad([0,30,65,100,142,172,195,218])
            p=np.stack([side*(19*np.cos(t)-18),74+19*np.sin(t),z+np.sin(t)*(i-1.)],1)
            pts.append(p*s)
        p=np.array([[-6,22,14],[-19,38,30],[-31,50,38],[-41,62,39],[-47,72,30],[-49,75,15],[-48,74,6]],'d')
        pts.append(p*[side,1,1]*s)
    elif w=='huntingRifle' and (kind=='catch' or kind.startswith('over')):
        from receiver22 import rail
        aim=F@rot(np.degrees(hands.spec(name,side,kind)[2]))[:,1]
        pts=rail(thick,origin[1]+(aim[1]*82),origin,F,kind)
    else:
        pts=classic
        if kind.startswith('under'):
            for p in pts:
                p[:,0]*=np.linspace(1.,.83,len(p))
    chains=[[]for i in range(6)]
    # Palm cross section fans into the four metacarpals. Offset roots,
    # rounded fingertips, thenar eminence and hypothenar all join.
    center=np.mean([p[0] for p in pts[:4]],axis=0)
    across=unit(pts[0][0]-pts[3][0])
    forward=unit(center-origin)
    for i,p in enumerate(pts[:4]):
        rel=(1.5-i)
        root=origin+rel*12*s*across
        a=p[0]
        pad=np.array([root-forward*14*s,root,
                      mix(root,a,.42),mix(root,a,.78),a])
        pad[2:4]+=side*np.array([1.9,1.2])[:,None]*F[:,0]
        depth=np.array([15,18.,19.3,16.4,12.8])*thick
        if i in (1,2):depth*=[1.45,1.48,1.18,1.08,1.]
        chains[0].append((pad,depth))
        radii=(10.63-.47*i)*thick*np.array([1.06,1.017,.976,1.,.918,.93,.836,.68])
        chains[i+1].append((p,radii))
    roots=np.array([curve[0] for curve in chains[0]])
    for i in [0,1,2]:
        chains[0].append((.5*(roots[i]+roots[i+1]),thick*np.array([20.,23.,22.,18.,12.1])*(1.13 if i==1 else 1.)))
    p=pts[-1]
    root=origin+across*12*s
    chains[0].append((np.array([root, mix(root,p[0],.57),p[0]]),thick*np.array([19.,19.5,16.8])))
    chains[-1].append((p,thick*np.array([18,15.9,13.9,12.8,11.4,10.9,9.35])))
    if name=='Metal':
        # Bridge the wrist to the inset end of the bracer. Use a
        # proximal oval rather than a ball at the wrist pivot.
        for i in (-1,0,1):
            chain=np.array([[0,-42.,i*10.],[0,-15.,i*10.],[0,4.,i*9.]])
            chains[0].append((origin+chain@F.T,np.array([28.,24.2,22.])-2*abs(i)))
    return chains

def hue(name,kind,side,v,f,g,chains):
    # Follow the palette of the registered hands and the authored gloves.
    heavy=name=='T51b';glove=name in ('Leather','Combat','Jacket')
    skin=np.array([123,127,121] if heavy else [65,53,42] if glove else
                  [177,119,82] if name=='Peasant' else [185,127,92] if name=='Vault' else [194,143,107])
    if name=='Leather':skin=np.array([47,45,43])
    pts=v[f].mean(1);group=g[f[:,0]]
    shade=np.ones((len(f),3))
    for i in range(1,6):
        ax=np.flatnonzero(group==i)
        p,r=chains[i][0]
        # A low, narrow occlusion crease at each flexor joint.
        q=pts[ax]
        for j in [2,4]:
            u=unit(p[j+1]-p[j-1])
            shade[ax]*=(1.-(.128 if heavy else .076)*np.exp(-(((q-p[j])@u)/1.63)**2))[:,None]
        if not heavy and not glove:
            u=unit(p[-1]-p[-3]);bend=hands.plane(unit(p[-3]-p[-5]),u)
            a=q-p[-1]
            nail=((a@u+2.)/6.7)**2+((a@np.cross(u,bend))/4.98)**2<1.
            shade[ax[nail & (a@bend>3)]]*=[1.057,1.116,1.148]
            shade[ax]*=np.array([1.012,1.,.993])
    c=np.empty((len(f),4),'uint8')
    c[:,:3]=np.clip(skin*shade,0,250).astype('uint8');c[:,3]=48 if heavy else 12
    return c

@lru_cache(256)
def mesh(name,side,kind,w,rel,curl=1.):
    a=np.array(rel)
    o=a[:3];F=orth(a[3:].reshape(3,3))
    paths=phalanges(name,side,kind,w,o,F,curl)
    if w:
        item=solid(w)
        spherefit(paths,item)
    else:item=None
    v,f,g=surface(paths,2.85*hands.size(name))
    v=finish(v,f,g,item)
    c=hue(name,kind,side,v,f,g,paths)
    p=(v*.001-o)@F
    return p,f,c,g

def shape(q,j):
    side=1 if j==5 else -1
    kind=q.shapes[j]
    if q.sample.k in ('classic/punch','classic/kick','body/Drive') and kind=='wrap':kind='fist'
    neutral=(0.,)*3+tuple(np.eye(3).ravel())
    if q.prop is not None and kind not in ('rest','loose','open','wipe','brace','spread','scoop','transfer'):
        w,p,D=q.prop
        vec=np.r_[D.T@(q.p[j+2]-p),(D.T@q.frames[j]).ravel()]
        curl=posture(q.sample) if side==1 and kind.startswith(('trigger','stock','sidearm')) else 1.
        # At the projecting corner of the action, the enlarged glove
        # can bridge the ridge between vertices. Keep the wrist transform
        # exact through the final triangle test, down to the cache key.
        key=vec if kind=='saddle' and hands.size(q.name)>1. else vec.round(5)
        hand=mesh(q.name,side,kind,w,tuple(key),curl)
    else:hand=mesh(q.name,side,kind,'',neutral)
    if q.name=='Metal':
        from cloth22 import ramp
        v,f,c,g=hand
        y=q.frames[j].T@unit(q.p[j+2]-q.p[j+1])
        axis=np.cross([0.,1.,0.],y)
        rot=Rot.from_rotvec(unit(axis)*np.arccos(np.clip(y[1],-1.,1.))).as_matrix() if mag(axis)>1e-6 else np.eye(3)
        v=mix(v,v@rot.T,(ramp(v[:,1],.013,-.030)*(g==0))[:,None])
        return v,f,c,g
    return hand
