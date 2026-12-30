"""Corrective hand surfaces. Coordinates in metres. +Y distal, +Z radial
(index side), -side*X volar. Both wrists retain positive-determinant frames."""
from functools import lru_cache
import numpy as np
from math import pi
A=np.array
kinds=['rest','open','spread','brace','trigger','rail','under','over','wrap','fore','haft','reverse','lift']
kinds += [k+suffix for k in ('under','over','trigger') for suffix in ['-','+']]
# Degrees of closure along the four finger arcs and opposition of the thumb.
inspection={'part':(.27,.25),'comb':(.87,.76),'lifted':(.51,.48),'action':(.97,.94),'slide':(.74,.82),'returning':(.63,.54)}
kinds+=list(inspection)+['wipe','loose','sidearm','sidearm+','sidearm-']
kinds+=['stock','stock-','stock+','catch','transfer','scoop']
def size(skin):return 1.28 if skin=='T51b' else 1.05 if skin in ['Combat','Leather'] else 1.
def axis(a):
 return a/max(1e-9,np.linalg.norm(a))
def plane(v,h):
 d=v-h*(v@h)
 if np.linalg.norm(d)<1e-5:d=np.cross(h,np.eye(3)[np.argmin(abs(h))])
 return axis(d)
def frame(y,x):
 y=axis(y);x=plane(x,y)
 return np.array([x,y,np.cross(x,y)]).T
def roll(v,axis,a):
 return v*np.cos(a)+np.cross(axis,v)*np.sin(a)+axis*(v@axis)*(1-np.cos(a))
def spec(skin,side,kind):
 catch=kind=='catch'
 kind=kind.replace('sidearm','trigger').replace('stock','trigger').replace('catch','over+').replace('transfer','over+').replace('scoop','under-')
 s=size(skin)
 # Grip centre from the wrist. Bias along the shaft distinguishes an
 # overhand thrust from a crosswise handhold without shearing the gun.
 suffix=kind[-1];kind=kind.rstrip('+-')
 r={'trigger':.0255,'rail':.020,'under':.046,'over':.044}.get(kind,.0185)
 a={'fore':.62,'haft':1.15,'reverse':-1.15,'lift':-.63,'under':.64,'over':-.36}.get(kind,0)
 if suffix in '-+':a+=(-1 if suffix=='-' else 1)*(.46 if kind!='under' else .39)
 if catch:a=.56
 off=A([-side*(r+.020*s),s*.081*np.cos(a),s*.081*np.sin(a)])
 return r,off,a
@lru_cache(None)
def geometry(skin,side,kind):
 pistol=kind.startswith('sidearm')
 rifle=kind.startswith('stock')
 catch=kind=='catch'
 release=kind in ('transfer','scoop')
 contour=skin=='Vault' and (pistol or rifle or kind.rstrip('+-') in ('over','under') or release or catch)
 loose=kind=='loose'
 kind=kind.replace('sidearm','trigger').replace('stock','trigger').replace('catch','over+').replace('transfer','over+').replace('scoop','under-')
 v=[];tri=[];cols=[];groups=[]
 s=size(skin);heavy=skin=='T51b'
 leather=skin in ('Leather','Combat','Jacket')
 base=A([123,127,121] if heavy else [62,53,45] if leather else [194,143,107] if skin!='Peasant' else [172,119,85])
 if skin=='Vault':base=A([168,112,79] if (loose or pistol or kind=='wipe') else [190,128,90])
 def tube(points,widths,depths,up,group,n=10,tint=1):
  P=A(points);off=len(v)
  # Parallel transport a section vector along each phalanx.
  d=np.gradient(P,axis=0)
  angles=np.arange(n)*(2*pi/n)
  for l,(c,normal) in enumerate(zip(P,d)):
   normal=axis(normal);up=plane(up,normal);other=np.cross(up,normal)
   ring=c+np.cos(angles)[:,None]*up*widths[l]+np.sin(angles)[:,None]*other*depths[l]
   v.extend(ring);groups.extend([group]*n)
  def face(ids,m):
   tri.append([off+i for i in ids]);cols.append([*(base*m*tint).clip(0,250).astype(int),48 if heavy else 15])
  for l in range(len(P)-1):
   for i in range(n):
    a=l*n+i;b=l*n+(i+1)%n
    m=(.78 if l in (1,3) else 1) if group>0 else (.89 if l==0 else 1)
    face([a,b,b+n],m);face([a,b+n,a+n],m)
  z=n*(len(P)-1)
  for i in range(2,n):
   face([0,i,i-1],.89);face([z,z+i-1,z+i],1.)
 r,c,bias=spec(skin,side,'catch' if catch else kind)
 kind=kind.rstrip('+-')
 if skin=='Vault' and kind=='under':r=.0385
 closed=kind not in ('rest','open','spread','brace','wipe','loose') and kind not in inspection
 # A continuous thenar pad flares from the cuff into the knuckle row.
 if closed:
  x=side*(r+.019*s)
  kn=c+[x,.008*s,0]
  P=[A([0,-.023*s,0]),A([0.,0,0]),.42*kn,.77*kn,kn,kn+[0,.012*s,0]]
  if abs(bias)>.46:P[0]=-.32*kn
  if skin=='Vault' and kind=='trigger':
   P[-2]=kn-[0,.012,0];P[-1]=kn-[0,.004,0]
 else:
  P=[A([0,y,0])*s for y in [-.027,-.005,.016,.048,.074,.091]]
 # For a longitudinal hold, stack the cross sections along the handle
 # before turning the fingertips. Keep a round wrist in every shape.

 tube(P,A([.032,.033,.039,.047,.048,.041])*s,A([.028,.029,.025,.021,.017,.012])*s,A([0.,0,1]),0,16)
 if loose or kind=='wipe':
  for a in v:
   a[2]*=.90 if loose else .94
   a[0]*=.91
 if closed:
  for a in v:a[0]=side*max(side*a[0],side*c[0]+r+.0002)
 if contour:
  for a in v:
   # Thenar pad flattens against the outside face, rounding toward the cuff.
   sidewall=.028 if kind=='over' else .023
   falloff=np.exp(-((a[1]-c[1])/.044)**2)
   if kind!='under':
    a[0]-=side*(r-sidewall)*falloff
 for f in range(4):
  z=(.0325-.0217*f)*s
  thick=(.0107-.00048*f)*s
  if kind=='trigger' and skin=='Vault':thick*=1.08
  if kind in inspection:
   # Pad across the upper bevel. Flex the distal two joints around
   # the outer edge, index less than the remaining three digits.
   u=inspection[kind][0]*(.89+.04*f)
   lengths=A([.013,.014,.012,.011,.009,.009,.008])*s*[.98,1.1,1,.86][f]
   angles=np.deg2rad(A([3,9,30,69,101,124,141])*u)
   px=np.r_[0,np.cumsum(-side*lengths*np.sin(angles))]
   py=.078*s+np.r_[0,np.cumsum(lengths*np.cos(angles))]
   path=np.stack([px,py,z+np.linspace(0,.002*(1.5-f)*s,8)],1)
  elif closed:
   a=np.deg2rad([0,20,45,71,92,116,139,153] if f<3 else [0,19,37,59,77,97,118,130])
   if kind=='over':a*=.53
   if kind=='under':a*=.69
   if kind=='trigger' and f==0:a*=.74
   if kind=='rail':a*=.75+.031*f
   R=r+thick+.0012
   path=c+np.stack([side*R*np.cos(a),R*np.sin(a),z-.002*s*np.sin(a)],1)
  else:
   part=[.074,.083,.078,.065][f]*s
   t=A([0,.16,.34,.49,.62,.78,.93,1])
   flex={'loose':1.01,'wipe':.42,'rest':1.23,'open':.43,'spread':.17,'brace':.08}[kind]*(.89+f*.09)
   spread={'loose':.043,'wipe':.041,'rest':.05,'open':.14,'spread':.25,'brace':.17}[kind]
   if skin=="Vault" and kind=="rest":flex*=.66
   path=np.stack([-side*part*(1-np.cos(t*flex))/flex,.078*s+part*np.sin(t*flex)/flex,z+part*t*spread*(1.5-f)],1)
  if skin=='Vault' and kind=='wipe':
   path[:,1]+=np.linspace(0,[.014,.018,.017,.012][f],8)
   path[:,2]+=np.linspace(0,.003*(1.5-f),8)
   path[:,2]*=.89
  if skin=='Vault' and kind=='trigger':
   path[:3,0]+=side*A([.010,.007,.004])
   if f==0:path[:,1]+=(.016 if pistol else .019)*np.sin(np.linspace(0,2.37,8))
  if contour:
   t=np.linspace(0,1,8)
   path[:,2]+=s*np.array([.0025,.0003,-.0002,-.001])[f]*np.sin(2.8*t)
   if kind=='over':
    # Stagger distal joints and wrap beneath the lower chamfer.
    path[:,1]+=np.array([.0008,.001,.003,.0025])[f]*t**2
    path[:4,0]-=side*np.array([.012,.009,.005,.002])
    if not (catch or release) and f>=2:path[:,0]+=side*.00145*t
   if kind=='trigger':
    if rifle and f==2:path[:,2]-=.00155*np.sin(2.6*t)
    if f==0:
     path[:,2]+=.002*t
     path[:,1]+=np.array([0,0,.001,.002,.002,.001,0,-.001])
    else:
     path[:,0]+=side*np.array([0,0,.001,-.001])[f]*np.sin(t*np.pi)
     if f==3:path[:,1]-=.002*t
   if release:
    path[:,0]+=side*(.004+.029*t*t)
    path[:,1]+=.008*t
  if loose or kind=='wipe':
   path[:,2]*=.9 if loose else 1.03
   path[:,1]+=np.linspace(0,[.004,.009,.004,-.002][f],8)
   path[:,0]+=-side*np.array([0,0,-.002,-.003,-.003,.000,.003,.004])*(1 if loose else .6)
  radii=thick*A([1.12,1.08,.99,1.03,.935,.96,.82,.49])
  if loose or kind=='wipe' or pistol:
   radii*=A([1.1,1.08,.96,1.,.95,.93,.84,.75])
  tube(path,radii,radii*.89 if loose or kind=='wipe' else radii*.98,A([0.,0,1]),1+f,9,1.04 if f<2 else 1.)
 if kind in inspection:
  u=inspection[kind][1]
  tip=A([.021,.029,.035,.045,.054,.061,.065])*(1-u)+A([.021,.027,.031,.032,.035,.04,.045])*u
  path=s*np.stack([-side*A([0,.005,.013,.022,.032,.042,.05])*u,tip,A([.014,.028,.043,.053,.058,.058,.055])],1)
 elif closed:
  angle=np.deg2rad([-29,-48,-69,-92,-113,-128,-138])
  if skin=='Vault' and kind=='under':
   angle=np.deg2rad([-29,-47,-65,-81,-96,-107,-115])
  radius=r+.0185*s
  path=c+np.stack([side*radius*np.cos(angle),radius*np.sin(angle),s*A([.022,.033,.039,.036,.028,.021,.016])],1)
  path[0]=c+[side*(r+.021*s),-.016*s,.017*s]
 else:
  spread=.039 if kind in ('spread','brace') else .024
  path=A([[0,.02,.014],[-side*.012,.032,.031],[-side*.018,.045,.04],[-side*.019,.058,.032+spread*.54],[-side*.021,.07,.036+spread*.81],[-side*.02,.079,.035+spread],[-side*.019,.084,.035+spread]])*s
 if pistol:
  # Sweep the thumb behind the tang and meet the grip below the slide.
  path[:,2]-=A([.001,.008,.013,.013,.008,.004,.001])
  path[:,1]+=A([0,-.001,-.002,-.001,.001,.002,.002])
  path[:,0]+=side*A([0,-.001,-.002,-.002,-.001,0,.001])
 if rifle:
  path[:,2]-=A([0,.005,.009,.008,.004,.002,0])
  path[:,1]-=A([0,.001,.002,.002,.001,0,0])
 if release:
  path[:,0]+=side*np.linspace(0,.024,len(path))
 if loose:
  path[:,0]*=1.55;path[:,1]+=np.linspace(0,.009,len(path))
 if kind=='wipe':path[:,2]*=.88
 radii=s*A([.021,.019,.015,.014,.013,.012,.007])
 tube(path,radii,radii,A([0.,0,1]),5,10)
 return A(v,'f'),A(tri,'i'),A(cols,'uint8'),A(groups)
def posed(q,j):
 if q.prop is not None and q.prop[0]=='huntingRifle':
  hold=getattr(q,'rifle_hold',{}).get(str(j))
  if hold:
   from rifle_pose import posed as contact_pose
   return contact_pose(q,j,hold)
 s=1 if j==5 else -1
 v,t,c,groups=geometry(q.name,s,q.shapes[j])
 return v@q.frames[j].T+q.p[j+2],t,c,groups
def combine(q):
 verts=[];indices=[];colors=[]
 for j in (5,9):
  if j==5 and q.blood and q.blood[0]=='Chunk':continue
  v,f,c,_=posed(q,j)
  indices.append(f+sum(map(len,verts)));colors.append(c);verts.append(v)
 return np.vstack(verts),np.vstack(indices),np.vstack(colors)
def prepare(skin,v,w,tri,uv,bind,zero):
 # Rest-space alignment of the original distal sleeves to their registered
 # joint. The combat left cuff is especially far in front of the wrist.
 v=v.copy();w=w.copy();keep=np.ones(len(v),bool);ends=[]
 for j in (5,9):
  hand=j+2;fore=j+1
  wrist=zero[hand,:3,3];u=axis(wrist-zero[fore,:3,3])
  # Measured neutral centres, excluding the hand mesh.
  x=(v-bind[hand,:3,3])@(zero[fore,:3,:3]@bind[fore,:3,:3].T).T
  dist=x@u
  mask=w[:,fore]+w[:,hand]>.45
  band=mask&(abs(dist+.012)<.018)
  center=np.median(x[band],axis=0)
  lateral=center-u*(u@center)
  blend=np.clip((dist+.21)/.19,0,1)
  v-=np.outer((w[:,fore]+w[:,hand])*blend,lateral@zero[fore,:3,:3]@bind[fore,:3,:3].T)
  # Feather into the generated hand and keep the proximal cuff.
  cut=mask & (dist>.005)
  keep &= ~cut
  ends.append((fore,cut,bind[hand,:3,3]))
  w[:,fore]+=w[:,hand];w[:,hand]=0
  radial=x-np.outer(dist,u)-lateral
  shrink=1-np.minimum(1,(.044*size(skin))/np.maximum(.001,np.linalg.norm(radial,axis=1)))
  v-=(radial@zero[fore,:3,:3]@bind[fore,:3,:3].T)*(mask*shrink*np.clip((dist+.057)/.050,0,1))[:,None]
 valid=keep[tri].all(1)
 # Seal each actual cut with a weighted fan, using the incident face UVs.
 faces=[tri[valid]];tex=[uv[valid]]
 for fore,cut,pos in ends:
  edge=cut[tri].sum(1)==1
  idx=np.flatnonzero(edge)
  if not len(idx):continue
  col=np.argmax(cut[tri[idx]],axis=1)
  t=tri[idx].copy();t[np.arange(len(t)),col]=len(v)
  v=np.vstack([v,pos.astype('f')]);w=np.vstack([w,np.eye(20,dtype=w.dtype)[fore]])
  faces.append(t);tex.append(uv[idx])
 tri=np.vstack(faces);uv=np.vstack(tex)
 remap=np.full(len(v),-1,'i');used=np.unique(tri);remap[used]=np.arange(len(used))
 return v[used],w[used],remap[tri],uv
