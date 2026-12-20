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
 count=(63500 if face else 19000)*(2 if fine else 1)
 ix=np.searchsorted(np.cumsum(area)/area.sum(),(np.arange(count)+rng.random(count))/count)
 w=rng.exponential(size=(count,3));w/=w.sum(1,keepdims=True)
 def sample(field):return np.einsum('ij,ijk->ik',w,field[faces[ix]])
 x,y,z=sample(xyz).T;u=abs(x);s=np.sign(x)
 root=sample(v);N=unit(sample(n))
 if face:
  # Progress from sideburn to the jawline. Leave the mouth and the philtrum open.
  cheek=-.25+.30*ease((u-.10)/.3)
  edge=(-.17-.051*ease((u-.1)/.10))
  base=((z<cheek+choose(0,-.031,-.10,.065))&(z>-.45+.20*ease((u-.04)/.37))&(z<edge+.37*ease((u-.145)/.28))&(y>.098)&(u<.433))
  base|=((y>.125)&(y<.30)&(u>.322)&(z<.294)&(z>-.154)&(u<.46))
  base|=((u<.162)&(z<-.26)&(z>-.48)&(y>.33))
  lip=(z<-.064-.047*ease((u-.056)/.089))&(z>-.128-.045*ease((u-.070)/.072))&(u<choose(.14,.157,.149,.18))&(y>.428)
  lip &= ((u>.004)|(i!=2))
  dot=(u<.078-.046*ease((z+.31)/.095))&(z<-.235)&(z>-.381)&(y>.39)
  use=(lip|dot) if i==2 else (base|lip|dot)
  if i==0:use&=False
 else:
  # Front line, recessed temples, ear clearance and tapered nape.
  line=choose(.618,.595,.675,.86)+choose(.053,.009,.024,.172)*ease((u-.14)/.20)
  line+=.015*np.cos(14*x+2*i)+.006*np.sin(68*x)+.006*rng.normal(size=count)
  line-=.222*ease((.405-y)/.225)
  line=np.where(y<.24,.32+.067*ease((y-.14)/.10),line)
  line-=.474*ease((-.085-y)/.323)
  line=np.where(y<-.328,-.100-.104*ease((-y-.33)/.15),line)
  use=(z>line)&((z>.32)|(u<.472))
  side=(u>.383)&(u<.462)&(y>.172)&(y<.247)&(z<.493)&(z>choose(.184,.084,.168,.145))
  use|=side
  lip=np.zeros_like(use)
 root,N,x,y,z,u,s,lip=[a[use] for a in (root,N,x,y,z,u,s,lip)]
 count=len(x)
 if not count:return np.empty((0,3)),np.empty((0,3),'i'),np.empty((0,3))
 def vec(x,y,z):return np.stack(np.broadcast_arrays(x,y,z),1)
 def vecmul(v,t):return v*t[:,None]
 rnd=rng.normal(size=count)
 phase=rng.uniform(0,2*np.pi,count);lit=rng.uniform(.72,1.21,count)
 steps=5 if not fine else 8
 t=np.linspace(0,1,steps+1)[None,:,None]
 if face:
  flow=vec(s*(.64*lip-.13),-.29-.1*rnd,-1+lip*.5)
  length=choose(.092,.037,.055,.138)*(1-.35*lip)*(1+.16*rnd)
  length*=1-.42*ease((z+.16)/.32)
  rise=choose(.03,.016,.012,.047)*(1-.49*lip)
  radius=choose(.015,.012,.007,.015)
  wave=[0,.007,.002,.011][i]
  grey=(i==3)&(rng.random(count)<(.18+.41*ease((.28-u)/.23)+.09*lip))
 else:
  crown=ease((z-.35)/.34);top=ease((z-.61)/.30)
  part=ease((x+choose(.20,.10,.238,.08)+y*.036)/.034)*2-1
  pull=choose(1.65,.10,.42,.58)*part
  flow=vec(pull*crown+.035*rnd,-.86-.34*top,-.88+crown*1.04+.26*ease((y-.12)/.39))
  if i==1:flow=vec(.19*np.cos(phase),-.32,-.65+top)
  # Separate the two comb directions. Fold long locks onto a sampled scalp shell.
  length=choose(.093+.318*crown,.021+.01*crown,.16+.314*crown,.101+.125*crown)*(1+.122*rnd)
  rise=choose(.018+.091*crown,.004+.050*crown,.028+.065*crown,.027+.049*crown)
  radius=choose(.023,.029,.026,.024)
  wave=choose(.005,.013,.002,.025)
  grey=(i==3)&(rng.random(count)<(.16+.46*(1-top)))
  if i==1:
   fade=.18+.82*ease((z-.265)/.39)
   length*=fade;rise*=fade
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
 else:knorm=N[:,None,:]
 # A buried root and an arcing crest, with splitting tips.
 rootshape=np.sin(np.pi*t*.91)**.74-.18*(1-t)**4
 p+=knorm*(rise*(1+.133*rnd))[:,None,None]*rootshape
 if face:p+=N[:,None,:]*.031*t*t*(i==3)
 phase=phase[:,None,None]+t*np.pi*(3.55 if i==1 else 2.0)
 p+=wave*np.sin(phase)*cross[:,None,:]*ease(t*4)
 p+=wave*.56*np.cos(phase)*knorm*ease(t*4)
 col=np.tile(hair[i],(count,1));col[grey]=[133,122,107]
 if i==0:col+=np.array([12,13,12])
 if i==2:col+=np.array([6,4,3])
 if i==3:col[~grey]+=[14,13,11]
 if i==1:col+=np.array([4,4,5])
 if face:col*=.91
 if i==1 and not face:lit*=.92+.18*ease((z-.2)/.23)
 if fine:radius*=.68
 width=radius*np.clip(1+.14*rnd,.71,1.48)
 width=width[:,None,None]*(1.05-.44*t+.23*np.sin(np.pi*t))*(1-.987*t**2)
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
 shades=np.tile(1.0-.23*(np.arange(steps)==0)+.10*(np.arange(steps)==steps-1),count)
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
   a,_=draw(mesh,cam(d,22 if d==-34 else 0),2590,680,780,[330 if d not in [43,90] else 314,425,0])
   tiles.append(Image.fromarray(a))
  if fine:board(tiles[-5:-2],3).save(F/('ABCD'[i]+'.jpg'),quality=96)
 tiles=[tiles[j*5+k] for k in range(5) for j in range(4)]
 board(tiles,4).save(O/('fine.jpg' if fine else 'hair.jpg'),quality=95)
 if fine:board(tiles[:12],4).save(F/'portraits.jpg',quality=96)
