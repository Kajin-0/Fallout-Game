"""UV paint on the undeformed character. No camera, pose or image-space features."""
from bake import *
from sculpt8 import bump as B,ease as E
from scipy import ndimage as nd

maps=R/'surfaces'
def paint(p,source,smooth):
 x,y,z=p.T*1000;a=abs(x)
 r,g,b=source.T
 albedo=smooth.copy()
 height=np.zeros_like(x)
 ids=np.zeros(len(x),'B')
 def tint(mask,col,weight):
  w=np.broadcast_to(weight,x.shape)[mask,None]
  albedo[mask]+=(A(col)-albedo[mask])*w
 def change(mask,value):
  albedo[mask]*=value[mask,None]
 # Gold thread within the original UV islands. Restore the thin dark
 # edge along the placket and the plies of the belt.
 band=(r>b+12)&(z>1010)&(z<1560)&(g>87)
 cuff=(z<978)&(z>891)&(a>262)
 skin=((z>1495)&(r>b-9)&~band)&~cuff
 hair=skin&(((z>1723)&(r<135))|((z>1630)&(y<64)&(r<83))|((y<0)&(z>1602)&(r<77)))
 # Two tapered strands follow the curl over the right temple.
 lock=(x-30-.68*(1730-z))
 hair|=skin&(y>91)&(z>1705)&(z<1740)&((abs(lock)<.12*(z-1704))|((z>1709)&(abs(lock-7)<.112*(z-1708))))
 skin&=~hair
 leather=(z<185)&((r>b-10)|(z<125))
 cloth=~(skin|hair|leather|band)
 ids[cloth]=10;ids[hair]=40;ids[skin]=70;ids[band]=100;ids[leather]=130
 # Somber indigo canvas, broken by broad tension ridges, top-stitch
 # and cuff welt. Reduce the overscale knitted texture at source.
 clothV=(smooth[:,2]-94)*.65+(b-smooth[:,2])*.12
 albedo[cloth]=[37,61,96]+clothV[cloth,None]*[.72,.88,1.13]
 albedo[cuff]=[30,50,75]
 belly=E((220-a)/65)*E((y-8)/92)
 side=E((a-130)/50)
 chest=belly*B((z-1299-.0018*(a-76)**2)/16)
 folds=chest*-.99
 for h,slope,weight,width in [(1181,-.26,.77,9),(1245,-.12,.52,14),(1167,.21,.48,9)]:
  t=z-h-a*slope
  folds+=weight*(.69*B((t-12)/width)-B(t/width))*belly*E((a-17)/50)
 folds+=.49*B((z-1160+.16*x)/12)*E((-y-40)/70)
 # Wrinkles fan towards the side seam at the knee, hip and hem.
 seam=np.interp(z,[100,560,840,1050],[338,249,181,122])
 u=a-seam
 for h,k,width in [(192,-.34,6),(223,.19,9),(499,.35,8),(535,-.34,7),(577,.39,9),(901,-.32,8),(956,.13,8)]:
  t=z-h-u*k+np.sin(.031*y)*7
  folds+=(.35 if h in (901,956) else 1)*(.61*B((t+12)/width)-B(t/width))*(.45+.49*E(-y/30))*B((u+13)/89)
 seamMask=E((z-205)/24)*E((1078-z)/17)*E((y-13)/41)*E((242-a+.17*(800-z))/35)
 welt=(B(u/3.1)-B((u+4)/2)*.53)*seamMask
 folds+=.7*welt
 folds+=side*E((a-221)/36)*B((z-1200)/42)*np.sin((z+abs(y+100)*.57)*.257+.38*np.sin(.042*y))*.18
 folds-=.78*B((z-1150)/8)*E((221-a)/43)
 folds-=.8*B((z-951-4*np.sign(x))/6)*cuff
 change(cloth,1+.31*folds)
 height[cloth]=(.48*folds+.21*welt+.0028*(b-smooth[:,2]))[cloth]
 # Separate the softer double-cloth rise from side folds and piping.
 from r15.form import cloth as panel
 fade=panel(x,y,z)*cloth
 height*=1-.77*fade
 albedo+=fade[:,None]*(.58*(smooth-albedo)+np.array([1.,2.,3.]))
 # Stitched bands, centre closure, fine highlight on woven border.
 stripe=band&(z>1141)&(y>60)&(a<36)&(z<1492)
 belt=band&(z<1144)
 pattern=-.38*B((a-1)/3.8)+.22*B((a-6)/2.3)-.32*B((a-23)/2.4)+.22*B((a-26)/2.1)
 pattern+=.13*np.sin(z*.91)*B((a-20)/2.8)
 buckle=E((y-48)/70)*(-.46*B((a-59)/4)+.24*B((a-54)/3))
 ridge=-.28*B((z-1082)/3)-.29*B((z-1134)/3)+.37*B((z-1141)/4)+.21*B((z-1076)/4)
 goldV=.0023*(smooth[:,1]-192)+.00068*(g-smooth[:,1])
 relief=np.select([stripe,belt],[pattern,buckle+ridge],default=.16*B((z-1467)/18))
 albedo[band]=[191,157,71]*(1+goldV+relief)[band,None]
 neck=band&(z>1486)
 albedo[neck]=[159,139,86]
 change(neck,.91+.27*B((z-1506+.33*y)/15))
 height[band]=(.55+.66*relief)[band]
 # Soft brown leather with a rolled quarter, cord and heel. Suppress
 # the stippled reflection in the inherited map. Keep the lace pattern.
 laces=leather&(z>54)&(r>105)&(y>15)
 val=(smooth[:,0]-57)*.44+(r-smooth[:,0])*.13
 albedo[leather]=[59,47,39]+val[leather,None]*[1,.94,.87]
 albedo[laces]=[100,79,62]+.43*val[laces,None]
 height[leather]=np.clip(val[leather]*.016,-.34,.5)
 tread=leather&(z<23+.026*y)
 albedo[tread]=[29,23,21]+val[tread,None]*.28
 # Angled brow follows the actual socket. Existing lip and eyes supply
 # pigment. The relief stays in bind space through every head turn.
 albedo[skin]=(.60*source+.40*smooth)[skin]*[.98,.966,.955]
 def face(X,Y,Z,r,d,h):return B((a-X)/r)*B((y-Y)/d)*B((z-Z)/h)
 socket=face(32,107,1667,22,22,8)
 brow=face(35,109,1676,28,21,6)
 cheek=face(41,104,1634,23,26,18)
 mouth=face(9,119,1606,22,16,5)
 jaw=face(34,58,1567,64,70,13)
 nose=face(10,122,1630,11,13,5)
 change(skin,1-.18*socket-.14*brow-.195*mouth-.37*jaw-.36*nose)
 tint(skin,[176,78,53],.18*cheek)
 lid=B((z-1666-.063*(a-35))/2.4)*B((a-34)/17)*B((y-109)/20)
 shadow=B((z-1679+.064*(a-35))/4.3)*B((a-35)/24)*B((y-108)/20)
 tint(skin,[145,99,79],.29*socket+.34*brow+.27*mouth)
 tint(skin,[164,114,86],.31*face(14,115,1598,29,21,17))
 change(skin,1-.09*face(18,116,1607,28,25,2.8)-.11*face(63,33,1642,20,35,15))
 change(skin,1-.41*lid-.13*shadow+.03*cheek)
 height[skin]=(.20*brow-.28*socket-.18*mouth-.07*lid)[skin]
 # Sweep and part across the crown and into the nape. Resolve the lock
 # down to the forehead and keep the nape distinct from neck shadow.
 arc=z-(1734+.0023*(y-36)**2+.00067*x*x)
 flow=np.sin(.55*arc-.08*x)+.41*np.cos(.96*arc-.13*x)
 part=B((x+43+.14*(y-25))/4)*E((z-1745)/43)
 strand=(smooth[:,0]-47)*.22+flow*2.55-part*10
 albedo[hair]=[37,31,27]+strand[hair,None]
 height[hair]=(.24+.032*flow-.17*part)[hair]
 # Limit the gold piping to the raised collar wall. The nearly flat
 # neighbouring top of the suit must keep its navy pigment.
 radius=np.hypot(x,y+24)
 neckline=np.interp(np.arctan2(a,y)*57.296,[0,22,38,55,72,90,110,142,180],[1503,1508,1515,1520,1526,1535,1545,1549,1549])
 gap=z-neckline
 neckArea=(radius<111)&(z>1490)&(abs(gap)<21)&~hair
 border=neckArea&(gap<16)&((a>32)|(gap>0))
 navy=border&~band
 albedo[navy]=[37,57,85]
 ids[navy]=10
 cord=border&band
 albedo[cord]=[158,141,93]*(1+.13*B((gap[cord,None]-4)/3))
 height[border]=.15+.14*B(gap[border]/7)
 # Quiet the glint along the top edge of the belt and keep the join.
 albedo[belt]*=.965
 height[belt]*=.85
 return albedo,ids,height

def main():
 maps.mkdir(exist_ok=True)
 q=Rig('Vault');N=4096
 src=A(Image.open(O/'Vault.image').convert('RGB'))
 assert src.shape[:2]==(N,N)
 soft=nd.gaussian_filter(src,(3.8,3.8,0))
 xyz=np.zeros((N,N,3),'f')
 lib.unwrap(ptr(q.basis),ptr(q.faces),ptr(q.uv),len(q.uv),N,ptr(xyz))
 mask=np.max(abs(xyz),2)>0
 rgb=src.copy();height=np.full((N,N),128,'B');mat=np.zeros((N,N),'B')
 for j in range(0,N,128):
  region=np.s_[j:j+128]
  m=mask[region]
  v,c,h=paint(xyz[region][m],src[region][m].astype('f'),soft[region][m].astype('f'))
  rgb[region][m]=np.clip(v,5,253);height[region][m]=np.clip(127.5+113*h,0,255)
  mat[region][m]=c
 # Feather fine neck and collar edges across neighbouring texels.
 neck=(xyz[:,:,2]>1.482)&(xyz[:,:,2]<1.565)&(np.abs(xyz[:,:,0])<.15)
 rgb[neck]=nd.gaussian_filter(rgb,(1.6,1.6,0))[neck]
 # Extrude into the UV gutters for bilinear samples and small mips.
 for k in range(6):
  edge=nd.binary_dilation(mask)&~mask
  i,j=np.nonzero(edge);direction=np.argmax([mask[(i+a)%N,(j+b)%N] for a,b in [(0,-1),(0,1),(-1,0),(1,0)]],0)
  r=(i+A([0,0,-1,1])[direction])%N;c=(j+A([-1,1,0,0])[direction])%N
  for t in [rgb,height,mat]:t[i,j]=t[r,c]
  mask|=edge
 for name,pix in [('albedo',rgb),('relief',height),('material',mat)]:
  Image.fromarray(pix).save(maps/(name+'.png'),compress_level=2)
if __name__=='__main__':main()
