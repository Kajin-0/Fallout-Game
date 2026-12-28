"""Project the fitted body into its own UVs. No lighting or pose in the maps."""
from bake import *
from scipy.ndimage import gaussian_filter, distance_transform_edt
def arms(x,y,z):
 return (abs(x)>.24-.14*np.clip((z-1.27)/.27,0,1))&(z>.88)&(z<1.55)
def expose(x,y,z,name):
 return arms(x,y,z)&(name in ('Metal','Leather') or (name=='Jacket')&(x>0)&(z<1.364))
def cloth(q,name,N=2048):
 def read(n):return np.array(Image.open(R/'surfaces'/(n+'.png')).resize((N,N)))
 p=np.zeros((N,N,3),'f')
 lib.unwrap(ptr(q.v),ptr(q.faces),ptr(q.uv),len(q.faces),N,ptr(p))
 hit=p[:,:,2]!=0
 x,y,z=p[hit].T;u=abs(x)
 a=read('albedo')[:,:,:3].copy();code=read('material')
 relief=read('relief').astype('f')
 rnd=np.random.default_rng(197)
 old=a[hit].astype('f')
 rgb=np.empty_like(old);ids=code[hit].copy()
 fabric={'Metal':[89,70,52],'Leather':[70,72,42],'Jacket':[46,44,42],'Combat':[104,79,53]}[name]
 shirt={'Metal':[78,55,41],'Leather':[103,58,39],'Jacket':[44,42,41],'Combat':[51,51,43]}[name]
 arm=arms(x,y,z)
 rgb[:]=fabric
 rgb[(z>1.)|arm]=shirt
 rgb[z<.418]=[39,34,33]
 ids[:]=203
 val=rnd.normal(0,3,len(x)).astype('f')
 val+=5*np.sin(35*z+6*np.sin(23*x)+6*y)+4*np.sin(65*x+26*z+8*np.cos(17*y))
 # Worn leather, oblique compression folds, double stitched saddle seams.
 t=z+np.sign(y)*.45*(u-.17)+.08*y
 g=lambda h,w:np.exp(-(h/w)**2)
 val+=g(z-.882,.092)*(10*np.sin(t*122)+5*np.sin(t*239))
 val+=g(z-.515,.092)*(9*np.sin(168*z+26*x-16*y))
 val+=np.clip((old.mean(1)-65)*.15,-10,9)
 leg=(z<.967)&(z>.418)&~arm
 if name=='Leather':
  val*=.75
  field=np.sin(z*64+4*np.sin(y*31+x*23))+np.cos(y*88+1.5*np.cos(z*73))+np.cos(x*46)
  rgb[leg&(field>.74)]=[88,82,42];rgb[leg&(field<-.8)]=[61,68,31]
 edge=(y+.015-.06*(1-z))
 val+=leg*(15*g(edge,.003)-20*g(edge-.005,.004))
 if name=='Metal':
  # Ribbed thigh inserts and floating knee patch on canvas backing.
  for mask,r,s in [(leg&(u>.205)&(z>.645)&(z<.885),(y-.003)*.86,.067),(leg&(y>.065)&(z>.46)&(z<.598),u-.208,.06)]:
   a1=(z-.46+.025*np.sin(y*12+x*17))%.037
   sel=mask&(np.abs(r)<s)
   val+=sel*(9+14*g(a1-.006,.004)-29*g(a1-.011,.004)-17*g(abs(r)-s+.005,.004))
 if name=='Jacket':
  val*=.71
  chest=(y>.06)&(z>1.19)&(u<(z-1.19)*.36)
  rgb[chest]=[69,57,49];val+=16*g(x,.004)*(z>1.02)*(y>.13)
  val+=g(z-1.212,.103)*(12*np.sin(z*119+18*y+14*x))*arm
  val+=g(z-1.077,.082)*(10*np.sin(z*99+20*x+9*y))
 # Subtle warm-cool variation around the unarmored elbow and triceps.
 skin=expose(x,y,z,name)|((abs(x)<.096)&(z>1.532))
 rgb[skin]=[178,119,83];ids[skin]=70
 val[skin]=val[skin]*.67-15*g(z[skin]-1.203,.035)+8*g(z[skin]-1.332,.078)
 rgb+=val[:,None]
 head=(z>1.556)&(u<.123)
 head&=~((z<1.605)&((old[:,2]>old[:,0])|(code[hit]==10)))
 rgb[head]=old[head];ids[head]=code[hit][head]
 rel=relief[hit]
 relief[hit]=np.where(head,rel,128+(rel-128)*np.where(skin,.12,.41)+val*.27)
 a[hit]=np.clip(rgb,0,255);code[hit]=ids
 tex=np.dstack((a,code));grad=np.zeros_like(tex)
 gap=~hit
 row,col=distance_transform_edt(gap,return_distances=False,return_indices=True)[:,gap]
 tex[gap]=tex[row,col];relief[gap]=relief[row,col]
 for i in range(2):grad[:,:,i]=(128+.62*(np.roll(relief,-1,1-i)-np.roll(relief,1,1-i))).clip(0,255)
 return np.concatenate([tex,grad])
def tailor(q,name):
 # Relax fabric ridges around the exposed arms, add the biceps belly,
 # preserve wrist articulation and keep the original leg correctives.
 x,y,z=q.v.T;u=abs(x)
 arm=arms(x,y,z)
 f=q.faces.ravel();t=np.roll(q.faces,1,1).ravel()
 total=np.maximum(1,np.bincount(f,minlength=len(x)))
 for _ in range(4):
  mean=A([np.bincount(f,c[t],minlength=len(x))/total for c in q.v.T]).T
  q.v[arm]+=.52*(mean[arm]-q.v[arm])
 fore=np.exp(-((z-1.10)/.09)**2);upper=np.exp(-((z-1.31)/.087)**2)
 bare=expose(x,y,z,name)
 dy=bare*(upper*(.009*np.tanh(25*(y+.062))-.003)+fore*.008*np.tanh(20*(y+.11)))
 y+=dy
 x+=np.sign(x)*arm*(.005*upper+.003*fore)
 if name in ('Jacket','Combat'):
  mask=arm&~bare
  t=z[mask]
  fold=.0035*np.sin(159*t+28*x[mask]+17*y[mask])*np.exp(-((t-1.2)/.09)**2)
  x[mask]+=np.sign(x[mask])*(.006+fold)
  y[mask]+=np.tanh(30*(y[mask]+.078))*(.006+fold)
if __name__=='__main__':
 q=Rig('Vault');name=sys.argv[1];tailor(q,name);np.save(O/(name+'-tex.npy'),cloth(q,name))
