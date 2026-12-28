"""One fitted adult in the original local bind. All shaping happens before skinning."""
from stage07 import *
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.interpolate import LinearNDInterpolator
def ease(x):
 t=np.clip(x,0,1);return t*t*(3-2*t)
def g(x,m,w):return np.exp(-((x-m)/w)**2)
def norm(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-12)
def adj(f,n):
 a=f.ravel();c=np.roll(f,1,axis=1).ravel()
 Q=csr_matrix((np.ones(len(a)*2),(np.r_[a,c],np.r_[c,a])),shape=(n,n));return Q.multiply(1/np.maximum(Q.sum(1),1)).tocsr()
def smooth(x,f,n,weight=.55):
 q=adj(f,len(x))
 for _ in range(n):x=x+weight*(q@x-x)
 return x
def normals(p,f):
 q=p[f];a=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])
 return norm(np.stack([np.bincount(f.ravel(),np.repeat(j,3),minlength=len(p)) for j in a.T],1))
def rigid(x,name):
 i=b.index[name];return np.column_stack([x,np.full((len(x),2),i),np.ones(len(x))])
def weighted(x,n1,n2,w):
 i,j=b.index[n1],b.index[n2];w=np.clip(w,0.,1.)
 return np.column_stack([x,np.where(w==0,j,i),np.where(w==1,i,j),np.where(w==0,1.,w)])
def select(v,f,q,ok):
 f=f[ok[f].all(1)];q=q[(ok[q]|(q<0)).all(1)]
 use=np.unique(q[q>=0]);idx=np.full(len(v)+1,-1);idx[use]=np.arange(len(use))
 return v[use],idx[f],idx[q]
def faces(q):
 q=np.asarray(q,dtype='i');return np.concatenate([q[:,:3],q[q[:,3]>=0][:,[0,2,3]]])
def part(dest,name,v,f,q=None):
 np.savez(dest/(name+'.npz'),verts=v.astype('f4'),faces=f.astype('i'),quads=q if q is not None else np.empty((0,4)))
def anatomy(dest,L):
 # The adult body provides torso and limb support, including the hands.
 obj=np.load(base/'body.npz');raw=obj['v']*[-1,-1,1]
 x,y,z=raw.T;u=abs(x);s=np.sign(x)
 for side,j in SIDES:
    # Align the wrist-to-middle axis, then curl distal finger segments.
    a,f,q=select(raw,obj['f'],obj['quads'],(j*x>.292)&(z<.935))
    a[:,0]*=j
    fwd=unit(np.array([.052,.052,-.164]));across=unit(np.cross(fwd,[0,1,0]))
    local=(a-[.373,.063,.89])@np.array([across,np.cross(across,fwd),-fwd]).T
    h,k,l=local.T.copy()
    bend=ease((-l-.075)/.112)
    h-=.039*bend+(.010 if L else .004)*ease((-l-.125)/.055)
    l+=.007*bend
    k*=.90
    if L:
        # Knuckles stay broad, fingers draw into a relaxed parallel arc.
        w=ease((-l-.070)/.094)
        h=h*1.20+.031*w-.009*ease((-l-.136)/.035)
        k=k*(1-.40*w)-.006*w
        l=l-.004*w
    pos=np.stack([j*(.224+h*1.08),k-.024,l*.941+.928],1)
    if L>=2:
        w=ease((pos[:,2]-.911)/.057)
        pos[:,0]+=(j*.224-pos[:,0])*.82*w
        pos[:,1]+=(-.024-pos[:,1])*.82*w
        # Fold the trailing edge of the palm towards the thumb.
        pos[:,1]+=.007*ease((-pos[:,1]-.027)/.036)*ease((.863-pos[:,2])/.056)
    v=weighted(pos,'hand.'+side,'forearm.'+side,ease((.954-pos[:,2])/.052))
    part(dest,'Anatomical hand.'+side,v,f,q)
 # Bind stations from measurements of the CC0 arms, upper legs and spine.
 # Shoulder transition stays continuous where the sleeve turns onto the chest.
 arm=ease((u-(.241-.12*ease((z-1.04)/.30)))/.077)*ease((1.41-z)/.118)
 xx=np.interp(z,[.85,.99,1.10,1.22,1.32],[.39,.33,.283,.219,.17])
 yy=np.interp(z,[.85,.98,1.12,1.25],[.085,.018,-.005,.006])
 tx=x*1.07;ty=(y-.011)*1.12
 tz=np.interp(z,[0,.085,.474,.915,1.31,1.43],[0,.096,.547,.991,1.515,1.60])
 tx+=(s*(.224+(u-xx)*.99)-tx)*arm
 ty+=(-.024+(y-yy)*.9-ty)*arm
 tz+=(np.interp(z,[.88,1.095,1.314,1.41],[.914,1.215,1.515,1.58])-tz)*arm
 v,f,q=select(np.stack([tx,ty,tz],1),obj['f'],obj['quads'],(z<1.411)&(z>.110)&((u<.26)|(z>.905)))
 part(dest,'Support',v,f,q)
def features(dest,L):
 src=np.load(base/'head.npz')
 def shape(a):
    x,y,z=(a*[-1,-1,1]).T
    # Chin, masseter and nose. The eye assembly follows the same transform.
    t=ease((z-.13)/.061);front=ease((y-.025)/.07)
    width=.929+.104*g(z,.212,.046)+.027*g(z,.31,.045)
    X=x*width*(.72+.28*t)
    Y=y*.963-.010+.006*g(z,.195,.031)*front+.002*g(z,.326,.018)*front
    Y+=.005*g(z,.271,.021)*g(x,0,.022)*front
    Z=1.601+(z-.172)*.922
    if L>=1:
        X*=1+.114*g(z,.213,.046)+.026*g(z,.265,.037)
        Y+=.008*g(z,.202,.023)*front-.003*g(z,.27,.028)*front
        Y+=.004*g(z,.327,.013)*front*g(abs(x),.032,.039)
        Z-=.0025*g(z,.314,.009)*g(abs(x),.035,.023)*front
        Y-=.006*ease((z-.324)/.06)*front
    if L>=2:
        # Deep-set eyes and a longer, square lower face.
        Y+=.003*g(z,.210,.025)*front-.002*g(z,.238,.017)*front
        Z-=.006*g(z,.206,.04)*front
        X*=1+.051*g(z,.223,.032)*front
    if L==3:
        # Glabella, cheek planes, nasolabial groove and squared menton.
        Y+=front*(.0024*g(z,.32,.019)*g(abs(x),.02,.022)
          -.003*g(z,.305,.014)*g(abs(x),.032,.021)
          -.0031*g(z,.247,.023)*g(abs(x),.029-.41*(z-.236),.0048)
          +.0022*g(z,.272,.016)*g(abs(x),.043,.021)
          -.006*g(z,.225,.02)*g(x,0,.034))
        X*=1-.045*g(z,.244,.028)*front
    return np.stack([X,Y,Z],1)
 v,f,q=select(shape(src['v']),src['f'],src['quads'],src['v'][:,2]>.127)
 w=weighted(v,'head','neck',ease((v[:,2]-1.57)/.043))
 part(dest,'Portrait',w,f,q)
 for side,j in SIDES:
    for name in ['sclera','iris']:
        a=np.load(base/('head.'+name+'.'+side+'.npz'))
        tr=np.linalg.inv(src['world'])@a['world']
        p=shape(a['v']@tr[:3,:3].T+tr[:3,3])
        if name=='iris':
            # Fit iris to the convex front of the supplied eyeball.
            p[:,1]+=.00365
        part(dest,name+'.'+side,rigid(p,'head'),a['f'],a['quads'])
    x,y,z=v.T
    # Eyebrow follows the curved supraorbital ridge.
    p=v[(z>1.712)&(z<1.78)&(y>.057)]
    tree=cKDTree(p[:,[0,2]])
    frontmap=LinearNDInterpolator(p[:,[0,2]],p[:,1])
    pts=[];qs=[]
    for i,t in enumerate(np.linspace(0,1,36)):
        X=j*(.009+.056*t);Z=1.741+.006*np.sin(np.pi*t)-.003*t**3
        if L:Z+=.0015+.002*t
        for l in range(8):
            a=l*np.pi/4
            h=Z+(.0045-.0035*t**3)*np.sin(a)
            dist,idx=tree.query([X,h],7)
            Y=np.average(p[idx,1],weights=1/(dist+.001)**2)
            if L:Y+=.0019
            if L>=2:
                h-=.0035*(1-t)
                var=frontmap([X,h]).item()
                if np.isfinite(var):Y=var+.0005
            if L==3:
                Y+=.00135
                h+=.00095*np.sin(a)
            pts.append([X,Y+(.00235 if L==3 else .00105 if L>=2 else .0024)*np.cos(a),h])
            if i:qs.append([(i-1)*8+l,(i-1)*8+(l+1)%8,i*8+(l+1)%8,i*8+l])
    Q=np.array(qs)[:,::j];part(dest,'Brow.'+side,rigid(np.array(pts),'head'),faces(Q),Q)
 # Fitted cap. Sample the actual scalp in spherical coordinates and comb
 # curved raised locks up and away from the part, tapering into the nape.
 center=np.array([0,.009,1.741])
 u=v-center
 good=(v[:,2]>1.633)&(abs(v[:,0])<.0805)&((v[:,1]<.075)|(v[:,2]>1.740))
 radius=np.linalg.norm(u[good],axis=1);tree=cKDTree(norm(u[good]))
 n,h=240,58
 a,t=np.meshgrid(np.linspace(-np.pi,np.pi,n,endpoint=False),np.linspace(0,1,h))
 flank=np.abs(a)
 line=np.interp(flank,[0,.33,.74,1.03,1.17,1.28,1.45,1.69,1.92,2.23,2.55,3.15],[1.77,1.775,1.771,1.747,1.706,1.737,1.748,1.741,1.701,1.66,1.649,1.648])
 if L:
    line+=.011*ease((1.17-flank)/.34)+.008*g(flank,.80,.17)-.005*g(a,-.14,.23)+.003*np.sin(3*a)+.002*np.sin(27*a)
    line-=.006*g(flank,1.19,.066)
 theta=(np.arccos(np.clip((line-center[2])/.112,-1,1)))*(1-t)+.002
 az=a+.52*t**.8+.10*np.sin(2*a)*np.sin(np.pi*t)
 if L:az+=.64*g(a,.41,.68)*np.sin(t*3.6)-.23*g(a,-.59,.57)*np.sin(np.pi*t)
 unitv=np.stack([np.sin(az)*np.sin(theta),np.cos(az)*np.sin(theta),np.cos(theta)],2)
 d,id=tree.query(unitv,12)
 r=np.average(radius[id],axis=2,weights=1/(d+.03)**2)
 r=nd.gaussian_filter(r,(1.65,2.5),mode=('nearest','wrap'))
 front=np.clip(np.cos(a),0,1)
 r+=.008+.010*front*g(t,.32,.32)+.004*g(t,.75,.36)
 r+=np.sin(theta)*(.0018*np.sin(41*a+np.cos(a*4))+ .001*np.sin(97*a)-.005*g(a,-.42,.067))
 r-=.014*(1-ease(t/.085))
 if L:
    r+=.0028*np.sin(a*17+t*5+np.cos(a*6))*g(flank,.73,1.3)*g(t,.31,.25)
    r-=.006*g(t,.44,.45)*ease((flank-.77)/.55)
    r+=.004*g(a,.44,.47)*g(t,.33,.27)-.005*g(a,-.43,.056)*g(t,.32,.31)
 xyz=unitv*r[:,:,None]+center
 xyz[:,:,0]+=.006*t;xyz[:,:,2]+=.011*t**1.8
 if L:
    xyz[:,:,2]-=.010*ease((xyz[:,:,2]-1.819)/.057)
    xyz[:,:,2]+=.006*g(a,.26,.51)*g(t,.35,.26)
    xyz[:,:,1]-=.012*ease((xyz[:,:,1]-.048)/.067)*ease((xyz[:,:,2]-1.745)/.044)
 if L>=2:
    # Keep the swept ridges above the temporal and occipital scalp.
    high=ease(t/.074)*ease((flank-.56)/.38)
    xyz+=unitv*(high*(.0055+.0032*g(flank,2.05,.59)))[:,:,None]
    xyz[:,:,2]+=.003*ease(t/.38)
    xyz[:,:,1]+=.006*g(t,.21,.21)*g(a,.27,.84)
 if L==3:
    xyz[:,:,2]+=.0032*np.sin(a*7+t*6)*g(t,.26,.24)*g(a,0,.98)
    xyz[:,:,2]-=.004*ease((t-.60)/.4)
    xyz[:,:,1]+=.003*ease(np.cos(a))*g(t,.34,.24)
 ring=xyz.reshape(-1,3);pts=np.vstack([ring,xyz[-1].mean(0)])
 q=[[i*n+k,(i+1)*n+k,(i+1)*n+(k+1)%n,i*n+(k+1)%n] for i in range(h-1) for k in range(n)]
 q.extend([[(h-1)*n+k,len(ring),(h-1)*n+(k+1)%n,-1] for k in range(n)])
 Q=np.array(q)
 part(dest,'Swept crop',rigid(pts,'head'),faces(Q),Q)
def clothing(dest,L):
 obj=np.load(base/'human.npz');v=obj['verts'].copy();F=obj['faces'];tags=read(base/'human-objects.json')
 selectname=lambda n:n.startswith(('Waist','Jumpsuit','Sleeve','Stand collar','Boot.'))
 for name,l,r,bones,role in tags:
    if not selectname(name):continue
    p=v[l:r,:3].astype(float);x,y,z=p.T.copy();u=abs(x);s=np.sign(x)
    if role=='cover':
        ids=(F[:,0]>=l)&(F[:,0]<r);f=F[ids]-l
        # Drape around the anatomical form. Smooth the old muscular ridges.
        n=normals(p,f)
        w=v[l:r];ix=np.where(w[:,5]>.5,w[:,3],w[:,4]).astype(int)
        arm=np.array([b.names[k].startswith(('arm','forearm')) for k in ix])
        arm=smooth(arm.astype(float),f,12)
        torso=(1-arm)*ease((z-1.055)/.12)*ease((1.6-z)/.075)
        relax=smooth(p,f,15)-p
        p+=relax*(.77*arm+torso*.9+g(z,.17,.061)*.48)[:,None]
        parting=np.sign(y)
        p[:,1]+=(.013*g(x,0,.082)*g(z,1.379,.102)+.004*g(z,1.25,.115))*torso*ease(y/.084)
        p[:,0]+=s*(.0065*g(z,1.203,.077)*torso-.004*g(z,1.53,.058)*g(u,.223,.067))
        # Support in the chest, biceps and calves comes from the fitted adult.
        core=np.load(dest/'Support.npz')['verts']
        dist,near=cKDTree(core).query(p)
        push=((core[near]-p)*n).sum(1)
        gather=(1-ease(dist/.055))*np.clip(push+.012,0,.013)
        p+=n*smooth(gather,f,11)[:,None]*.52
        # Sleeve at elbow, trouser knee, diagonal tension toward the belt.
        seam=g(z,1.192+.29*y,.043)*np.sin(187*(z-.29*y)-2)*arm*.0038
        seam+=g(z,.535-.28*y,.058)*np.sin(157*(z+.22*y)+u*21)*.0028
        seam+=g(z,1.20,.066)*np.sin(149*(z+.33*u-.3*y))*torso*.003
        seam+=g(z,.21,.042)*np.sin(149*(z-.37*y))*.0023
        if L:
            seam*=.22+.38*ease((.054-y)/.086)
            seam+=.0025*g(z,1.199+.37*y,.041)*np.sin(139*z-57*y+73*u)*arm
            seam+=.002*g(z,.51-.17*y,.051)*np.sin(130*z-72*u-28*y)*ease(-y/.046)
            seam+=.0023*np.sin(101*z-56*u+18*y)*g(z,1.192,.049)*torso
            p[:,1]+=.004*ease((y-.057)/.04)*g(z,1.405,.105)*torso
        # Full-height side seams, pieced yoke and curved armscye
        along=g(y,-.006,.0045)*(ease((u-.117)/.053)*ease((.918-z)/.09)+arm)
        arc=g(u,.189+.33*(z-1.48)+.33*y*y,.005)*g(z,1.505,.10)
        stitch=along+arc+g(z,1.493-.175*u,.0035)*ease(-y/.052)*torso
        if L>=2:
            # Pocket mouths run down the lateral front of the hip.
            stitch+=g(z,.987-.89*(u-.123),.0045)*g(u,.125,.068)*ease(y/.051)
            stitch+=g(u,.139+.115*(z-.73),.004)*g(z,.825,.15)*ease(y/.058)
            stitch+=g(x,0,.004)*g(z,1.01,.09)*ease(y/.061)
            p[:,0]+=s*.0028*g(z,.975,.081)*arm*ease((u-.211)/.042)
        p+=n*(seam+.00185*stitch)[:,None]
        p[:,2]-=.009*g(z,.186,.055)
        np.save(dest/'weave.npy',np.clip(stitch,0,1).astype('f4'))
    elif name.startswith('Boot'):
        p[:,0]+=.003*np.sign(x-s*.121)*g(y,.129,.103)*ease((z-.025)/.048)
        p[:,1]+=.006*g(y,.178,.079)*ease((z-.026)/.043)
    elif name.startswith('Stand collar'):
        if L==3:
            w=ease((y-.017)/.056)
            p[:,1]+=.012*w*g(z,1.552,.045)-.003*ease(-y/.063)
            if 'welt' in name:
                p[:,0]+=.0018*s*ease(u/.068)
                p[:,1]+=.0026*np.sign(y)*ease(abs(y)/.062)
                p[:,2]+=.002
        elif L>=2:
            w=ease((y-.014)/.056)
            p[:,1]+=.011*w*g(z,1.552,.045)-.003*ease(-y/.063)
            p[:,2]+=.001
        elif L:
            p[:,1]+=.012*ease((y-.016)/.058)*g(z,1.553,.045)-.006*ease(-y/.063)
            p[:,2]+=.002
        else:p[:,2]-=.008*ease((z-1.552)/.056)
    v[l:r,:3]=p
 keep=[r for r in tags if selectname(r[0])]
 np.save(dest/'shell.npy',v)
 save(dest/'pieces.json',keep)
def combine(dest):
 v=[];f=[];tags=[];i=0
 for file in sorted(dest.glob('*.npz')):
    if file.stem in ['Support','human','Core']:continue
    q=np.load(file);n=len(q['verts']);v.append(q['verts']);f.append(q['faces']+i);tags.append([file.stem,i,i+n]);i+=n
 p=np.load(dest/'shell.npy');t=np.load(base/'human.npz')['faces']
 for name,l,r,*_ in read(dest/'pieces.json'):
    v.append(p[l:r]);f.append(t[(t[:,0]>=l)&(t[:,0]<r)]-l+i);tags.append([name,i,i+r-l]);i+=r-l
 np.savez(dest/'human.npz',verts=np.concatenate(v).astype('f4'),faces=np.concatenate(f).astype('i'))
 save(dest/'groups.json',tags)
 import shutil
 shutil.copyfile(base/'bind.json',dest/'bind.json')
if __name__=='__main__':
 dest=Path(sys.argv[1]);L=int(dest.name[-1]);dest.mkdir(exist_ok=True,parents=True)
 anatomy(dest,L);features(dest,L);clothing(dest,L);combine(dest)
