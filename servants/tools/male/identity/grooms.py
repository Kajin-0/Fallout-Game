"""Rooted tapered locks, swept guards, coils and face growth. No scalp replacement."""
from sculpts import *
from scipy.spatial import cKDTree
def groom(i,face=False,fine=False):
 rng=np.random.default_rng(81+i+10*face)
 def choose(*a):return a[i]
 v=sculpt(i);n=normal(v,faces)
 a,b,c=xyz[faces].transpose(1,0,2)
 area=np.linalg.norm(np.cross(b-a,c-a),axis=1)
 # Stratify on polygon area with low discrepancy barycentric locations.
 count=(88500 if face else (29200 if i==1 else 23700))*(2 if fine else 1)
 ix=np.searchsorted(np.cumsum(area)/area.sum(),(np.arange(count)+rng.random(count))/count)
 w=rng.exponential(size=(count,3));w/=w.sum(1,keepdims=True)
 def sample(field):return np.einsum('ij,ijk->ik',w,field[faces[ix]])
 x,y,z=sample(xyz).T;u=abs(x);s=np.sign(x)
 root=sample(v);N=unit(sample(n))
 # Fractional density at every boundary produces short, scattered edge growth.
 jitter=.005*np.sin(78*x+24*y)+.006*np.sin(55*z+26*x)+.003*np.sin(115*y+35*z)
 if face:
  # Taper from the helix to the jaw and around the mouth. The philtrum
  # contributes fewer roots and the outer guard hairs turn down at the lip.
  cheek=-.263+.355*ease((u-.135)/.32)+choose(-.023,-.022,-.087,.020)
  beard=ease((cheek-z+jitter+.033)/.095)*ease((z+.491-.202*ease((u-.06)/.35))/.058)
  beard*=ease((y-.078)/.078)*ease((.466-u)/.048)
  beard*=ease((-.181+.271*ease((u-.127)/.247)-z)/.046)
  side=ease((y-.115)/.052)*ease((.353-y+.12*(.074-z)+jitter)/.093)
  side*=ease((u-.3)/.081)*ease((.473-u)/.034)*ease((.347-z)/.103)*ease((z+.209)/.13)
  chin=ease((.21-u)/.085)*ease((-.233-z+.008*np.sin(x*73))/.063)*ease((z+.472)/.066)*ease((y-.274)/.15)
  if i==1:
   side*=ease((y-.127+.009*np.sin(z*77))/.083)
   beard*=ease((y-.101+jitter)/.081)
  beard=np.maximum.reduce([side,beard,chin])
  turn=ease((u-.04)/.15)
  top=-.048-.054*turn-.012*bell(u/.021)+.003*np.sin(43*x)
  bottom=-.145-.056*turn+.006*bell(u/.025)
  lip=ease((top-z+.006)/.032)*ease((z-bottom)/.021)*ease((choose(.15,.196,.187,.21)-u)/.046)*ease((y-.405)/.04)
  lip*=1-choose(0,.055,.134,.015)*bell(u/.012)
  patch=ease((.099-.056*ease((z+.348)/.103)-u+jitter)/.032)*ease((-.217-z)/.027)
  patch*=ease((z+.391)/.055)*ease((y-.388)/.057)
  if i==2:
   patch*=.65+.35*ease((-.236-z)/.053)
   beard=.158*beard*ease((.428-u)/.14)
   patch*=.87+.13*np.sin(71*x+23*z)
  density=np.maximum.reduce([patch,lip,beard])
  if i==0:density*=.39
  if i==1:density*=.92+.08*np.cos(x*27+z*36)
  use=rng.random(count)<np.sqrt(density)
  lip=lip>0
 else:
  # Place short transition hairs below the fuller quiff, with a higher
  # recession on one temple and uneven thinning along the crown.
  line=choose(.623,.605,.635,.733)+choose(.063,.026,.058,.129)*ease((u-.138)/.196)
  line+=.018*np.cos(13*x+2*i)+.009*np.sin(54*x)+.008*s*np.sin(24*x+5*i)+jitter
  if i==0:line+=.024*np.sin(23*x+12*y)-.03*bell((x-.052)/.072)
  if i==2:line+=.057*bell((x+.178)/.092)-.024*bell((x-.216)/.091)
  line-=choose(.228,.217,.211,.242)*ease((.408-y)/.229)
  line=np.where(y<.304,.321+.068*ease((y-.154)/.13)+.008*np.sin(37*y)+(line-.389)*ease((y-.222)/.082),line)
  line-=.474*ease((-.085-y)/.323)
  line=np.where(y<-.328,-.10-.104*ease((-y-.33)/.15),line)
  margin=choose(.102,.121,.074,.108)
  density=ease((z-line+.51*margin)/margin)*ease((.494-u)/.025+.98*ease((z-.302)/.031))
  # Avoid putting roots inside the ear itself.
  jaw=choose(.138,.044,.119,.127)+.43*(.242-y)+.012*s
  sd=ease((u-.358)/.053)*ease((.47-u)/.023)*ease((y-.165)/.057)
  sd*=ease((.277+.092*ease((z-.15)/.264)-y+jitter)/.055)*ease((z-jaw)/.095)*ease((.51-z)/.08)
  density=np.maximum(density,sd)
  if i==1:density=np.minimum(1,density*1.18)
  use=rng.random(count)<np.sqrt(density)
  lip=np.zeros_like(use)
 root,N,x,y,z,u,s,lip,density=[a[use] for a in (root,N,x,y,z,u,s,lip,density)]
 count=len(x)
 if not count:return np.empty((0,3)),np.empty((0,3),'i'),np.empty((0,3))
 def vec(x,y,z):return np.stack(np.broadcast_arrays(x,y,z),1)
 def vecmul(v,t):return v*t[:,None]
 rnd=rng.normal(size=count)
 phase=rng.uniform(0,2*np.pi,count);lit=rng.uniform(.72,1.21,count)
 steps=5 if not fine else 8
 t=np.linspace(0,1,steps+1)[None,:,None]
 # Related direction, length and value over a patch. Avoid one curl frequency.
 cluster=np.sin(24*x+18*y+15*z+.71*np.sin(33*y))+np.cos(37*x-25*y+28*z)
 if face:
  flow=vec(-s*.15+lip*s*(.17+.62*ease(u/.089)-.47*ease((u-.097)/.078))+.116*rnd,
           -.19-.09*rnd+.27*lip,-1+lip*.40+.14*cluster)
  length=choose(.016,.036,.053,.087)*(1+.224*rnd+.089*cluster)
  if i==3:length*=1-.32*ease((u-.08)/.245)
  length*=1-.56*ease((z+.146)/.36)
  length=np.where(lip,choose(.014,.032,.035,.052)*(1+.17*rnd+.12*cluster),length)
  rise=choose(.008,.013,.01,.03)*(1-.64*lip)
  radius=choose(.0065,.0073,.0058,.009)
  wave=choose(.003,.005,.003,.008)
  silver=.059+.047*ease((.275-u)/.26)+.035*cluster
 else:
  crown=ease((z-.35)/.34);top=ease((z-.61)/.30)
  part=ease((x+choose(.186,.10,.18,.08)+y*.036+.01*cluster)/.041)*2-1
  pull=choose(.98,.10,.76,.60)*part
  flow=vec((pull+.15*cluster)*crown+.068*rnd,-.88-.3*top+.095*cluster,
           -.85+crown*1.04+.225*ease((y-.12)/.39)+.151*cluster+.035*rnd)
  if i==0:
   # Disrupt the part with loose, forward turning clumps.
   tuft=bell((x-.064)/.178)*ease((y-.22)/.18)*crown
   flow+=vec(.56*cluster*crown+.205*rnd,.32*cluster+1.52*tuft,-.85*tuft+.15*rnd)
  if i==1:flow=vec(.19*np.cos(phase),-.32,-.65+top)
  length=choose(.096+.232*crown,.022+.013*crown,.155+.315*crown,.106+.173*crown)*(1+.137*rnd+.108*cluster)
  rise=choose(.019+.061*crown,.004+.051*crown,.021+.056*crown,.024+.036*crown)
  rise*=1+(.29 if i==0 else .18)*cluster
  radius=choose(.016,.027,.018,.015)
  wave=choose(.014,.012,.004,.014)
  silver=.034+.27*ease((u-.3)/.147)*ease((.6-z)/.26)+.05*cluster
  if i==1:
   fade=.42+.58*ease((z-.237)/.409)
   length*=fade;rise*=fade
  if i==3:rise*=.67+.25*ease((.38-y)/.51)
 # Narrow tapered ends and occasional longer guard hairs.
 fringe=rng.random(count)<(.136 if face else .134)
 length*=np.where(fringe,1.19,1)*(.21+.79*density)
 if not face:
  # Leave space around the helix and keep long swept locks on the cranium.
  length=np.minimum(length,.155+.406*ease((z-.42)/.36))
  length*=1-.54*bell((z-.32)/.102)*bell((y-.112)/.164)
 rise*=np.where(fringe,1.26,1)*(.13+.87*density)
 radius*=np.where(fringe,.39,1)*(.15+.85*density)
 radius*=np.clip(1+.12*cluster,.75,1.25)
 wave=(wave*(.88+.24*cluster)*(.14+.86*density))[:,None,None]
 grey=(i==3)&(rng.random(count)<silver)
 tangent=unit(flow-vecmul(N,np.sum(N*flow,1)))
 cross=unit(np.cross(N,tangent))
 p=root[:,None,:]+vecmul(tangent,length)[:,None,:]*t
 if not face and i!=1:
  # Project each station to a local tangent plane of the sculpt.
  skull=(xyz[:,2]>.307)|((xyz[:,1]<-.14)&(xyz[:,2]>-.20))|((xyz[:,1]>.126)&(xyz[:,2]>0)&(abs(xyz[:,0])<.474))
  cloud=v[skull];kn=n[skull]
  d,j=cKDTree(cloud).query(p,k=4)
  knorm=unit(kn[j].mean(2))
  ref=cloud[j].mean(2)
  p-=np.sum((p-ref)*knorm,2,keepdims=True)*knorm*ease(t*4)
  off=p-ref
  p-=off*ease((np.linalg.norm(off,axis=2,keepdims=True)-.057)/.102)*ease(t*3)
 else:knorm=N[:,None,:]
 # A buried root and an arcing crest, with splitting tips.
 rootshape=np.sin(np.pi*t*.91)**.74-.18*(1-t)**4
 p+=knorm*(rise*(1+.133*rnd))[:,None,None]*rootshape
 if face:p+=N[:,None,:]*.017*t*t*(i==3)*density[:,None,None]
 phase=phase[:,None,None]+t*np.pi*((3.6 if i==1 else 1.66)+.422*cluster[:,None,None])
 p+=wave*np.sin(phase)*cross[:,None,:]*ease(t*4)
 p+=wave*.56*np.cos(phase)*knorm*ease(t*4)
 col=np.tile(hair[i],(count,1));col[grey]=[137,130,122]+np.clip(rng.normal(0,20,(grey.sum(),1)),-35,50)
 if i==0:col+=np.array([17,20,21])
 if i==2:col+=np.array([8,5,3])
 if i==3:
  col[~grey]+=[8,9,8]
  col+=np.clip(12*cluster[:,None],-18,17)
  if face:col-=8
 if i==1:col+=np.array([4,4,5])
 if face:
  col*=.91
  col+=np.maximum(0,(.88-density))[:,None]*skin[i]*.36
  if i==2:col+=np.array([8,7,6])
 col*=1+.04*cluster[:,None]
 if face and i==2:col+=np.array([6,4,3])
 if i==1 and not face:
  lit*=.95+.18*ease((z-.2)/.23)
  radius*=1.14-.14*ease((z-.27)/.15)
 if fine:radius*=.66
 width=radius*np.clip(1+.14*rnd,.71,1.48)
 width=width[:,None,None]*((.28+.81*ease(6*t))-.47*t+.19*np.sin(np.pi*t))*(1-.987*t**2)
 # Oval faceted sections rather than alpha cards.
 sections=4 if fine else 3
 ring=np.arange(sections)*np.pi*2/sections
 perp=unit(np.cross(knorm,cross[:,None,:]))
 second=unit(np.cross(cross[:,None,:],perp))
 path=np.stack([p+width*(np.sin(ang)*cross[:,None,:]+np.cos(ang)*.62*second) for ang in ring],2)
 ix=np.arange(count*(steps+1)*sections).reshape(count,steps+1,sections)
 a=ix[:,:-1];b=np.roll(a,-1,2);c=a+sections;d=b+sections
 triangles=np.stack([a,b,d,a,d,c],3).reshape(-1,3)
 # Outward normals for the perimeter of each lock.
 pp=path.reshape(-1,3);test=pp[triangles[:1]][0]
 if np.cross(test[1]-test[0],test[2]-test[0])@(test.mean(0)-p[0,:2].mean(0))<0:triangles=triangles[:,::-1]
 color=col*lit[:,None]
 shades=np.tile(1.0-.18*(np.arange(steps)<2)+.051*(np.arange(steps)==steps-1),count)
 color=np.repeat(np.repeat(color,steps,axis=0)*shades[:,None],sections*2,axis=0)
 return fit(pp),triangles.astype('i'),color
def build(i,fine=False):
 vs=[make(i)[0]];fs=[faces];cs=[np.zeros((len(faces),3))]
 for k in range(2):
  v,f,c=groom(i,k,fine)
  if fine:np.savez(O/f'groom{i}-{k}.npz',v=v,f=f,c=c)
  fs.append(f+sum(map(len,vs)));cs.append(c);vs.append(v)
 v=np.vstack(vs)-pivot;f=np.vstack(fs);c=np.vstack(cs)
 tex=Image.open(O/f'skin{i}.png').convert('RGBA')
 if not fine:tex=tex.resize((768,768))
 return meshprep(v,f,uv,tex,c)
if __name__=='__main__':
 fine='fine' in sys.argv
 tiles=[]
 for i in range(4):
  mesh=build(i,fine)
  print(i,len(mesh[0]),len(mesh[2]),flush=True)
  for d in [0,43,90,146,-34]:
   scale=2 if fine else 1
   center=330 if d not in [43,90] else 314
   a,_=draw(mesh,cam(d,22 if d==-34 else 0),2590*scale,680*scale,780*scale,[center*scale,425*scale,0])
   tiles.append(Image.fromarray(a).resize((680,780),Image.Resampling.LANCZOS))
  if fine:board(tiles[-5:-2],3).save(F/('ABCD'[i]+'.jpg'),quality=96)
 tiles=[tiles[j*5+k] for k in range(5) for j in range(4)]
 board(tiles,4).save(O/('fine.jpg' if fine else 'hair.jpg'),quality=95)
 if fine:board(tiles[:12],4).save(F/'portraits.jpg',quality=96)
