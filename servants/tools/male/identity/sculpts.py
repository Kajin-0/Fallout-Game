"""Bind-space morph fields and independent, UV-registered skin plates."""
from model import *
from scipy.ndimage import distance_transform_edt
def ease(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
def bell(t):return np.exp(-t*t)
def sculpt(i,v=xyz):
 x,y,z=v.T;u=abs(x);s=np.sign(x);f=ease((y-.12)/.28)
 def g(a,b,c,d):return bell((u-a)/c)*bell((z-b)/d)*f
 def k(*values):return values[i]
 # Cranial vault, temporal hollow, individual plane of the forehead.
 dx=x*(k(-.035,.067,-.014,.025)*bell((z-.53)/.47)+k(-.054,.02,-.046,.019)*bell((z-.29)/.13))
 dy=y*(k(.035,-.037,.018,-.035)*bell((z-.48)/.54))+k(-.05,.016,-.022,-.042)*g(.08,.62,.4,.22)
 dz=k(.015,-.047,.04,-.014)*ease((z-.15)/.62)
 # Ear height, flare and free lobe.
 ear=ease((u-.415)/.068)*bell((z-.11)/.26)
 dx+=s*ear*k(-.034,.013,-.009,.023)
 dy+=ear*k(.021,.01,-.034,-.017)
 dz+=ear*(k(.024,-.02,.016,-.029)+k(-.07,-.12,.02,.115)*(z-.12))
 # Zygoma and buccal fat are separate controls.
 cheek=g(.292,.106,.147,.104)+.67*bell((u-.387)/.09)*bell((z-.094)/.16)*ease((y+.05)/.38)
 dy+=cheek*k(-.005,.014,.021,.004)+g(.264,-.088,.13,.135)*k(-.012,.024,.001,-.022)
 dx+=s*cheek*k(.007,.012,.013,-.006)
 dz+=cheek*k(.016,-.005,.012,-.019)
 # Orbital recess, brow, palpebral opening, canthal angle and eyelid shelf.
 eye=g(.19,.245,.148,.083);lid=g(.19,.281,.117,.033)
 dx+=s*eye*k(-.013,.019,.012,-.017)+eye*(u-.19)*s*k(.12,-.08,.16,-.095)
 dy+=eye*k(-.008,.007,.015,-.015)+lid*k(.004,-.004,.012,.011)+g(.20,.329,.195,.046)*k(.014,.008,-.005,.017)
 dz+=eye*(k(.006,-.012,.004,-.011)+(u-.19)*k(.013,-.06,.117,-.052)+(z-.25)*k(.09,-.07,-.133,-.086))
 dz+=lid*k(.004,-.004,-.005,-.007)+g(.213,.335,.17,.066)*k(.013,.011*s,.005,.010*s)
 dy-=g(.205,.184,.118,.026)*k(.004,.011,.006,.014)
 # Radix, dorsum, alae and tip, with a small noncentral deviation.
 nose=g(0,.027,.098,.088);bridge=g(0,.157,.069,.142);wing=g(.084,.002,.068,.057)
 dx+=x*(nose*k(-.175,.19,.052,.025)+wing*k(-.105,.157,.022,.045)+bridge*k(-.07,.19,.06,.16))
 dx+=nose*k(-.004,.009,-.003,.012)-bridge*k(0,.002,.002,.009)
 dy+=nose*k(.002,-.016,-.024,.026)+bridge*k(.014,-.032,-.032,.032)+wing*k(-.012,.005,-.014,.002)
 dz+=nose*k(.012,.017,.005,-.025)+wing*k(.013,.012,-.006,-.014)
 # Lip body, commissures, sublabial hollow and chin pad.
 lip=g(.076,-.167,.132,.082)
 dx+=x*lip*k(-.068,.161,-.065,.094)
 dy+=lip*k(-.009,.024,.002,-.014)-g(0,-.262,.15,.053)*k(.01,0,.014,.008)
 dz+=lip*((z+.17)*k(-.11,.24,-.06,-.23)+k(.007,.011,-.01,-.007))
 dz+=g(.143,-.174,.05,.045)*k(.01,.006,.001,-.009)*(1+.48*s)
 jaw=bell((z+.244)/.207)*ease((y+.22)/.54)
 dx+=x*jaw*k(-.106,.111,-.078,.039)+x*g(.136,-.35,.145,.117)*k(-.045,.026,-.079,.04)
 dz+=jaw*k(.011,.027,-.019,-.016)+g(.05,-.38,.24,.122)*k(.012,.012,-.004,.013)
 dy+=g(.055,-.36,.155,.118)*k(.035,-.013,.009,-.032)
 dx+=bell((z+.11)/.38)*k(-.004,.007,-.001,.007)
 dz+=s*bell((z+.06)/.225)*k(.003,.001,-.003,-.006)
 return v+np.stack([dx,dy,dz],1)
def fit(a):
 x,y,z=a.T
 # Tuck the lower neck inside the original collar. Blend with the neck bone below the jaw.
 t=ease((-.30-z)/.45)
 x=x*(1-.34*t)
 y=y*(1-.35*t)-.26*t
 return np.stack([x*.151-.002,y*.164+.025,z*.15+1.633],1)
def weights(v):
 x,y,z=v.T
 return ease((z+.645+.148*ease((y-.06)/.44))/.59)
def raster_uv(n):
 coord=np.c_[uv.reshape(-1,2)*[n,-n]+[-.5,n-.5],np.zeros(uv.size//2)]
 _,idx,b=surface(coord,np.arange(len(coord)).reshape(-1,3),n,n,True)
 pos=np.zeros((n,n,3),'f')
 for j in range(0,n,128):
  sl=slice(j,j+128);pos[sl]=np.einsum('ijk,ijkm->ijm',b[sl],xyz[faces[idx[sl]]])
 rem=idx<0
 pos[rem]=pos[tuple(distance_transform_edt(rem,return_distances=False,return_indices=True)[:,rem])]
 return pos
skin=np.array([[208,150,113],[119,72,51],[196,141,103],[157,98,68]],'f')
hair=np.array([[152,106,63],[32,23,20],[23,23,26],[55,46,43]],'f')
def pigment(i,xyz,base,noise):
 def k(*a):return a[i]
 x,y,z=xyz.transpose(2,0,1);u=abs(x);s=np.sign(x);f=ease((y-.13)/.24)
 def g(a,b,c,d):return bell((u-a)/c)*bell((z-b)/d)*f
 def mix(a,b,w):return a+(b-a)*np.clip(w,0,1)[...,None]
 # Separate pigment from the acquired highlights. Keep pore-scale variation.
 eye=g(.19,.248,.102,.038);l=base.mean(2)
 factor=np.clip(l/162,.58,1.11)
 old=base*np.array([1,1.04,1.06],'f')
 freckle=noise
 m=skin[i]*factor[...,None]+(old-old.mean(2,keepdims=True)-[35,-5,-27])*k(.51,.31,.33,.47)
 lip=g(.054,-.169,.115,.048)
 m=mix(m,skin[i]*[.94,.713,.82],.57*lip)
 m+=noise[...,None]*k(2.2,2.9,1.6,3.3)
 m+=g(.31,.093,.171,.14)[...,None]*np.array(k([10,-4,-6],[7,3,-1],[8,2,-1],[14,-1,-4]))
 m-=g(0,0,.059,.031)[...,None]*[7,10,8]
 # Eye aperture follows the UV eyelid loop. Separate cosmetics from lid shading.
 lid=.244-.065*(u-.19)
 t=(u-.19)/.091
 r=(z-lid)/.024
 a=ease((1.04-(t*t+r*r*.92))/ .3)*f
 m=mix(m,base*[.947,.921,.91],a)
 # Preserve anatomically occluded edge of the iris at the upper lid.
 iris=np.hypot(u-.19,z-.251)
 ring=ease((.036-iris)/.006)*a
 pigment=np.array(k([60,90,94],[72,46,29],[49,33,25],[102,68,36]))
 m=mix(m,pigment*(.52+.65*bell((iris-.023)/.009))[...,None],ring)
 m=mix(m,np.array([22,17,16]),a*ease((.017-iris)/.004))
 m=mix(m,np.array([240,233,205]),.74*g(.18,.261,.005,.004))
 line=.24+.031*(1-t*t)
 m*=1-(.37*f*ease((.11-abs(u-.19))/.02)*bell((z-line)/.006))[...,None]
 # Clean acquired brow pigment and replace with individual growth lines.
 browline=k(.321,.312,.319,.317)+k(.017,.012,.008,.024)*bell((u-k(.242,.201,.211,.177))/.084)-k(.029,.021,.014,.036)*ease((u-.28)/.081)
 browline+=s*k(-.004,.009,.002,.006)
 m=mix(m,skin[i]*.945,g(.19,.324,.181,.036)*.94)
 b=bell((z-browline)/(k(.019,.024,.015,.028)*(.83+.28*np.sin(u*11))))*ease((u-k(.064,.046,.063,.038))/.05)*ease((k(.37,.347,.374,.34)-u)/.067)*f
 scar=bell((x-.245+.37*(z-.326))/.007)*bell((z-.323)/.066)*f
 if i==2:b*=1-scar
 m=mix(m,hair[i]*k(.65,.78,.70,1.07),b*(1.14+.128*np.sin(457*u-312*z)+.14*noise))
 if i==2:m+=scar[...,None]*[30,28,19]
 # Local weathering and scar tissue. Fixed, continuous position field at UV islands.
 if i in (0,3):
  rng=np.random.default_rng(247+i)
  for _ in range(3):
   h=np.sin((x*121+y*73+z*34)*rng.uniform(.85,1.8))+np.sin((x*125-y*67-z*158)*rng.uniform(.76,1.35))+np.sin((z*137+y*158)*rng.uniform(.7,2))
   m-=(ease((h-2.35)/.62)*g(.26,.124,.31,.103))[...,None]*[46,39,32]
 if i==3:
  for j in range(3):
   path=.452+j*.064+.013*np.sin(13*x+j)+.017*x*x
   m-=(bell((z-path)/.004)*g(.108,.50,.25,.23))[...,None]*[27,20,17]
  for j in range(3):
   m-=(bell((z-.221+j*.025+(u-.31)*(.05+j*.43))/.005)*g(.329,.211,.049,.102))[...,None]*[29,21,19]
  m-=(bell((u-(.119-.41*z))/.009)*g(.184,-.119,.156,.133))[...,None]*[20,14,11]
 m*=1-(k(.054,.094,.065,.125)*g(.21,.186,.139,.046))[...,None]
 return np.clip(m,0,255).astype('uint8')
def skins(n=2048):
 pos=raster_uv(n);src=np.array(Image.open(O/'texture_0.png').convert('RGB').resize((n,n)),'f')
 for i in range(4):
  out=np.zeros((n,n,3),'uint8')
  rng=np.random.default_rng(931+i)
  for j in range(0,n,96):
   sl=slice(j,j+96)
   out[sl]=pigment(i,pos[sl],src[sl],rng.normal(size=src[sl].shape[:2]).astype('f'))
  Image.fromarray(out).save(O/f'skin{i}.png',compress_level=2)
def make(i):
 v=fit(sculpt(i));w=weights(xyz)
 return v,w
pivot=[-.002,.025,1.66]
def base_mesh(i):
 v,w=make(i)
 return meshprep(v-pivot,faces,uv,Image.open(O/f'skin{i}.png').convert('RGBA'))
if __name__=='__main__':
 if 'skin' in sys.argv:skins()
 for style in [0,1]:
  tiles=[]
  for a in [0,45,90]:
   for i in range(4):
    mesh=base_mesh(i)
    pix,_=draw(mesh,cam(a),1720,446,480,offset=[223,245,0],style=style)
    tiles.append(Image.fromarray(pix))
  board(tiles,4).save(O/f'face{style}.jpg',quality=96)
