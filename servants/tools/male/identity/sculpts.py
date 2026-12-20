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
 dx+=s*ear*k(-.026,.013,-.009,.023)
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
 # Redistribute volume around the mandibular angle without widening the throat.
 side=ease((y+.12)/.245)*ease((u-.18)/.164)
 angle=side*bell((z+.197)/.191)
 dx+=s*angle*k(.035,-.014,-.024,.006)
 dx+=x*g(.165,-.312,.19,.115)*k(.125,-.034,-.051,.039)
 dy+=g(.097,-.34,.183,.105)*k(-.020,.009,.023,.02)
 dz+=g(.025,-.37,.195,.101)*k(.01,-.011,-.013,.003)
 # A has a padded malar transition. C has high lateral prominence, with
 # more buccal hollow below than behind it. D carries lower cheek volume.
 pad=g(.29,-.031,.168,.18)
 crest=g(.325,.109,.117,.100)
 dx+=s*(pad*k(.012,.001,-.017,.005)+crest*k(-.009,0,.013,-.007))
 dy+=pad*k(.038,.003,-.017,.019)+crest*k(-.014,-.006,.002,-.017)
 dz+=crest*k(-.016,0,.012,-.019)+pad*k(.008,0,-.014,-.027)
 jowl=g(.282,-.185,.123,.119)
 dx+=s*jowl*k(.006,.002,-.008,.017)
 dz-=jowl*k(0,.004,.003,.031)*(1+.16*s)
 # Change vertical proportions between the orbital rim and lip line.
 mid=bell((z+.052)/.277)*ease((y-.058)/.31)
 dz+=mid*k(.018,-.006,-.039,-.001)
 dz+=eye*k(-.008,.006,.017,.006)
 # Tip, columella, bridge arch and alar furrow.
 cap=g(.012,.033,.075,.068)
 dy+=cap*k(-.021,.009,.044,-.013)+bridge*k(-.012,.012,.081,-.016)
 dz+=cap*k(.002,-.006,-.018,.011)
 dx+=x*bridge*k(.103,-.045,-.106,-.025)+cap*k(.003,-.005,.012,-.002)
 nares=g(.064,-.004,.026,.015)
 dy-=nares*.007+g(.103,.005,.017,.043)*.006
 dz+=nares*.007-g(.023,-.022,.02,.024)*.0035
 # Lift or hood the outer corners and contour both margins of the eyelid.
 t=(u-.192)/.096
 top=.239+.031*(1-t*t)-.003*t
 bottom=.239-.012*(1-t*t)-.002*t
 border=ease((1.2-abs(t))/.33)*f
 dz+=eye*((z-.249)*k(.115,.095,.075,-.014)+(u-.19)*k(-.03,.046,-.033,.032))
 dx+=eye*s*k(.009,-.009,-.013,.007)
 dy+=border*(.006*bell((z-top)/.014)+.004*bell((z-bottom)/.012)
             -.005*bell((z-top-.024)/.013)+.007*bell((z-.247)/.023)*bell(t/.64))
 dy+=eye*k(.012,.012,.004,.008)
 brow=g(.182,.325,.137,.077)
 dy+=brow*k(-.033,-.023,-.012,-.023)
 dz+=brow*(k(.003,-.004,.009,.006)+k(.015,.01,-.021,-.009)*(u-.18)/.16)
 dy+=g(.196,.189,.117,.042)*k(.006,.011,.009,.029)
 dy-=g(.177,.152,.097,.024)*k(.001,.003,.006,.014)
 dz-=g(.204,.207,.115,.054)*k(.001,.006,.007,.012)
 # Mouth corners, lip roll and asymmetric alar to cheek folds.
 dx+=x*lip*k(.143,-.041,.115,-.033)
 dy+=g(.06,-.161,.136,.038)*k(.008,.012,.016,.012)
 dy+=g(.052,-.195,.098,.022)*k(.005,.009,.006,.011)
 dz+=lip*(z+.17)*k(.14,.035,.106,.14)
 corner=g(.151,-.177,.038,.058)
 dy-=.010*corner
 dz+=corner*(k(.005,.007,.006,.009)+s*k(.002,-.004,.010,-.002))
 furrow=bell((u-.119+.38*z)/.021)*g(.161,-.106,.119,.109)
 dy-=furrow*k(.001,.004,.008,.012)*(1+.21*s)
 dx+=g(.032,-.337,.205,.126)*k(.004,0,-.011,-.005)
 dz+=brow*s*k(.003,-.005,.009,.002)+crest*s*k(-.003,0,.006,-.007)
 # Ease the working planes into the maxilla, round the nasal root.
 dy+=g(.088,-.093,.18,.132)*k(.002,.006,.014,.013)
 dy+=g(.041,.102,.075,.083)*k(.002,.004,.012,.002)
 dz+=g(.044,-.023,.067,.036)*k(-.005,-.003,-.006,0)
 dy+=g(.195,.113,.13,.102)*k(.006,.013,.008,.012)
 dx+=s*bell((u-.378)/.084)*bell((z+.03)/.14)*ease((y+.09)/.25)*k(.011,.005,-.004,.006)
 # Ear bowl, antihelix and lobe.
 pinna=bell((y+.004)/.137)*ease((u-.438)/.036)
 dx+=s*pinna*(.008*bell((z-.228)/.037)-.008*bell((z-.136)/.049)+.004*bell((z-.006)/.039))
 dz+=pinna*(k(.003,.002,-.009,-.018)+s*.004)
 # The lids turn into the bony rim. Adjust the depth of the orbital floor
 # separately so the pupil stays seated under the new upper lid.
 dy+=brow*k(.022,.009,.014,.018)+g(.048,.315,.084,.068)*k(.010,.004,.002,.009)
 dz+=brow*(k(-.010,-.003,-.006,-.004)+s*k(.003,.001,-.004,.003))
 dy+=eye*k(-.011,.007,-.002,-.003)
 dz+=eye*(z-.243)*k(-.154,-.053,.022,-.05)
 dy+=border*(bell((z-top)/.013)*.004-bell((z-top-.018)/.012)*.003)
 dy+=g(.19,.178,.097,.041)*k(.009,.012,.006,-.008)
 dy-=g(.173,.15,.085,.025)*k(.005,.004,.003,-.005)
 # Rebalance the projecting tip against a slightly fuller chin and upper lip.
 dy+=cap*k(.004,.005,-.025,.002)+bridge*k(.008,-.003,-.021,.004)
 dx+=x*cap*k(.057,.007,.029,-.018)
 dz+=cap*k(-.005,-.004,.012,.003)+nose*k(0,0,.006,0)
 dy+=g(.068,-.335,.137,.116)*k(.014,.011,.021,.016)
 dx+=x*g(.116,-.317,.165,.106)*k(.016,-.031,.082,.009)
 dz+=g(.031,-.36,.16,.101)*k(-.009,-.012,.004,-.005)
 dy+=g(.064,-.144,.143,.071)*k(-.002,.003,.007,.008)
 dz+=corner*k(-.008+.003*s,-.002+.004*s,.003-.004*s,.014+.001*s)
 dy+=crease13(x,y,z,i)
 dy+=crest*k(.008,.003,.005,.002)-pad*k(.015,.007,-.004,.006)
 dx+=s*pad*k(-.009,0,.003,-.003)
 dz+=jowl*k(-.005,-.004,.001,.015)
 return v+np.stack([dx,dy,dz],1)

def crease13(x,y,z,i):
 u=abs(x)
 crease=bell((u-.13+.41*z)/.026)*bell((z+.109)/.106)
 fold=bell((u-.04+.17*(z-.34))/.017)*bell((z-.362)/.061)
 return ease((y-.30)/.15)*(-crease*[.009,.006,.002,.005][i]*(1+.25*np.sign(x))-.005*fold)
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
 # Retain the fine acquired surface without baking its orbital shadows into every face.
 l=base.mean(2)
 factor=np.clip(.983+(l-166)/310,.77,1.065)
 m=skin[i]*factor[...,None]+(base-l[...,None]-[33,-5,-28])*k(.44,.31,.34,.38)
 fleck=np.sin(x*81-y*47+z*88+i)+np.sin(x*49+y*73-z*54)+np.sin(x*31-y*43+z*42)
 m+=noise[...,None]*k(3.4,3.8,2.9,4.4)+fleck[...,None]*[1.1,.72,.47]
 m+=g(.31,.093,.173,.149)[...,None]*np.array(k([13,-3,-4],[10,4,1],[9,0,-2],[12,-1,-4]))
 m+=g(.006,.034,.096,.078)[...,None]*[8,-3,-3]
 m+=(ease((u-.423)/.07)*bell((z-.105)/.179)*bell((y+.02)/.125))[...,None]*[12,-4,-1]
 m-=g(.059,-.005,.023,.014)[...,None]*[59,43,33]
 # Vermilion edges, philtrum and lip contact with a soft broken highlight.
 edge=ease((.166-u)/.047)*f
 contact=-.169-.011*ease((u-.07)/.08)+.003*np.cos(x*49)
 width=.038-.01*bell(x/.028)-.021*ease((u-.066)/.09)
 red=ease((width+.009-abs(z-contact))/.018)*edge
 lip=skin[i]*np.array(k([.91,.72,.81],[1.12,.94,1.15],[.89,.714,.77],[.99,.78,.96]))
 m=mix(m,lip+noise[...,None]*3,red*.78)
 m+=g(.042,-.192,.092,.012)[...,None]*[18,14,13]
 m+=g(.05,-.122,.06,.014)[...,None]*[5,3,2]
 m*=1-(.34*edge*bell((z-contact)/.006)+.23*g(.148,-.177,.019,.014))[...,None]
 # The two margins share the orbital surface. The upper margin occludes the iris.
 t=(u-.191)/.094
 span=ease((1.10-abs(t))/.18)*f
 mask=ease((.154-abs(u-.19))/.055)*ease((.085-abs(z-.249))/.035)*f
 m=mix(m,skin[i]*[.951,.893,.873]+noise[...,None]*2,mask)
 canthus=.239+t*k(-.002,-.003,.001,-.003)+.0013*s
 arc=np.maximum(0,1-t*t)
 upper=canthus+arc*k(.024,.027,.027,.025)*(1-.165*t)
 lower=canthus-arc*k(.010,.011,.012,.012)
 crease=upper+k(.018,.020,.016,.016)+.005*t
 m*=1-((.21*bell((z-crease)/.005)+.105*bell((z-lower+.021)/.005))*span)[...,None]
 m+=(span*bell((z-lower+.008)/.006))[...,None]*[17,12,10]
 a=span*ease((z-lower+.002)/.005)*ease((upper-z+.002)/.005)
 sclera=np.array([193,177,157])*(.50+.31*arc-.14*bell((z-upper)/.014))[...,None]
 m=mix(m,sclera*k(.96,.81,.97,.95),a)
 du=u-k(.190,.19,.19,.189)+.0006*s;dv=z-k(.245,.246,.248,.246)
 iris=np.hypot(du,dv)
 spoke=np.arctan2(dv,du)
 fiber=.088*np.sin(27*spoke+2*np.sin(9*spoke)+174*iris)+.095*noise
 rim=ease((.037-iris)/.005)
 iriscolor=np.array(k([54,77,80],[81,51,33],[69,47,33],[95,63,39]))
 m=mix(m,iriscolor*(.35+(.77+fiber)*bell((iris-.023)/.0087)-.13*dv/.03)[...,None],a*rim)
 m=mix(m,[20,16,16],a*ease((.018-iris)/.005))
 m=mix(m,[49,30,24],span*bell((z-upper-.001)/.0048)*.92)
 m=mix(m,[89,50,40],span*bell((z-lower)/.0036)*.55)
 glint=bell((du-.009*s)/.0038)*bell((dv-.008)/.0045)
 m=mix(m,[255,250,233],np.minimum(1,glint*1.11)*a)
 # The hair grain turns with the brow arch. A small healed break belongs to C.
 browline=k(.304,.315,.309,.314)+k(.016,.014,.012,.019)*bell((u-k(.233,.202,.211,.174))/.089)-k(.029,.027,.020,.036)*ease((u-.269)/.096)
 browline+=s*k(-.002,.007,.003,.005)
 m=mix(m,skin[i]*.95,ease((.063-abs(z-.334))/.03)*ease((.204-abs(u-.202))/.062)*f*.92)
 grain=np.sin(370*u-250*z-360*(u-.143)**2+1.25*np.sin(121*u+32*z))
 thick=k(.023,.024,.020,.024)*(1-.46*ease((u-.18)/.15))
 b=bell((z-browline-.00125*grain)/thick)*ease((u-k(.047,.039,.057,.04))/.049)*ease((k(.37,.357,.366,.355)-u)/.057)*f
 scar=bell((x-.245+.37*(z-.326))/.006)*bell((z-.323)/.052)*f
 if i==2:b*=1-.84*scar
 m=mix(m,hair[i]*k(.49,.85,1.18,1.03),b*(1.13+.12*grain+.174*noise))
 if i==2:m+=scar[...,None]*[17,14,9]
 # Local weathering and scar tissue. Fixed, continuous position field at UV islands.
 if i in (0,3):
  rng=np.random.default_rng(247+i)
  for _ in range(3):
   h=np.sin((x*121+y*73+z*34)*rng.uniform(.85,1.8))+np.sin((x*125-y*67-z*158)*rng.uniform(.76,1.35))+np.sin((z*137+y*158)*rng.uniform(.7,2))
   m-=(ease((h-2.35)/.62)*g(.26,.124,.31,.103))[...,None]*[46,39,32]
 if i in (0,1,2,3):
  age=k(.38,.45,.52,.73)
  for j in range(3):
   path=.431+j*.054+.009*np.sin(13*x+j)+.006*np.sin(31*x+3*j)+.084*x*x+.002*fleck
   m-=(bell((z-path)/.004)*g(.088,.50,.229,.23)*age)[...,None]*[19,15,11]
  for j in range(3):
   m-=(bell((z-.221+j*.025+(u-.31)*(.05+j*.43))/.005)*g(.329,.211,.059,.086)*age)[...,None]*[24,17,16]
  m-=(bell((u-(.119-.41*z))/.009)*g(.184,-.119,.156,.133)*age)[...,None]*[20,14,11]
 m*=1-(k(.073,.086,.098,.13)*g(.21,.186,.139,.046))[...,None]
 # Weathering follows the exposed central planes, with a broken shadow
 # around the muzzle and natural pigmentation at the edges of the cheek.
 sun=g(.159,.071,.249,.18)+.62*g(.139,.484,.204,.133)
 m+=sun[...,None]*[6,-2,-3]
 m+=(g(.257,.041,.146,.146)*noise)[...,None]*[3,3,3]
 m-=g(.187,.179,.114,.031)[...,None]*np.array(k([18,18,12],[5,4,3],[16,14,9],[5,5,4]))
 m-=g(.055,.34,.081,.067)[...,None]*[11,9,7]
 ridge=bell((u-.038+.14*(z-.347)+.002*fleck)/.006)*g(.035,.361,.062,.052)
 m-=ridge[...,None]*[19,16,13]
 stubble=ease((-.018-z-.098*bell(u/.196)+.011*fleck)/.145)*ease((z+.48)/.13)*ease((y-.036)/.31)
 stubble*=1-.98*red
 m=mix(m,m*[.67,.73,.8],stubble*(k(.42,.43,.48,.39)+.074*noise+.17*(noise>1.52)))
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
