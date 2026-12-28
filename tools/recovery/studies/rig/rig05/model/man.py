"""Body core, tailoring, hands and footwear. Same man for both configurations."""
from .form import *
from stage import R
import kinematics as K
BASE='05  /  Concealed • anatomy'
BODY='10  /  Vault 13 • uniform'
SKIN='11  /  Vault 13 • visible'
SHOES='12  /  Vault 13 • boots'
HEAD='13  /  Vault 13 • head'
def continuous(source,key):
 data=np.load(source/(key+'.npz'));v=data['verts'];faces=data['quads'] if 'quads' in data else data['faces']
 name='Body • neck to ankles' if key=='body' else 'Jumpsuit • continuous weave'
 if key=='buffer':name='Expansion gussets • knit return'
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(v[:,:3].tolist(),[],faces.tolist());mesh.update()
 mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
 m=mesh.attributes.new('stock','FLOAT_VECTOR','POINT')
 m.data.foreach_set('vector',data['drape'].ravel() if 'drape' in data else np.ascontiguousarray(v[:,:3]).ravel())
 if key=='cover':
    from .uniform import uv
    uv(mesh)
 ob=bpy.data.objects.new(name,mesh);group('32  /  Flexible inserts' if key=='buffer' else BASE if key=='body' else BODY).objects.link(ob);ob.parent=rig
 mat='seal' if key=='buffer' else 'skin' if key=='body' else 'cloth'
 mesh.materials.append(paints[mat]);ob['stock']=mat;ob['role']=key;ob['assembly']='Anatomy'
 for i,bone in enumerate(R):
    a=np.where(v[:,3]==i,v[:,5],0)+np.where(v[:,4]==i,1.-v[:,5],0)
    ids=np.flatnonzero(a>1e-6)
    if not len(ids):continue
    g=ob.vertex_groups.new(name=bone.name)
    g.add(np.where(a>=1-1e-6)[0].tolist(),1.,'REPLACE')
    for j in ids[a[ids]<1-1e-6]:g.add([int(j)],float(a[j]),'REPLACE')
 md=ob.modifiers.new('05 • bind','ARMATURE');md.object=rig
 return ob
def trim():
 # One belt, its high edge and the piping sewn just inside the seam.
 p=Part(BODY,'Waist','pelvis',origin=(0,0,0))
 def sag(x,y,z,u,v,i,t):
    return x,y,z-.007*max(0,v)**4+.002*cos(3*t)
 p.loft('Wrap',[(1.067,.171,.135,-.013),(1.069,.177,.141,-.013),(1.073,.18,.143,-.013),
         (1.091,.178,.141,-.011),(1.121,.174,.138,-.008),
         (1.141,.174,.137,-.005),(1.143,.172,.136,-.005),(1.145,.167,.132,-.005)],'ochre',72,.92,modify=sag)
 for i,m in enumerate([1.075,1.138]):
    p.loft('Bound edge',[(m-.002,.179-i*.005,.143-i*.006,-.013+.008*i),
       (m,.181-i*.006,.144-i*.006,-.013+.008*i),(m+.002,.179-i*.005,.143-i*.006,-.013+.008*i)],'braid',72,.92,modify=sag)
 p.skin('Overlap',[[(x,.1308+z*.003-.002*abs(x/.017)**2,1.065+.070*z) for x in [-.017,-.015,.013,.017]] for z in [0,.036,.964,1]],'braid',(0,-.009,0),bevel=.0015)
 c=Part(BODY,'Stand collar','neck',origin=(0,0,0))
 mix=('torso',lambda x,y,z:sm((1.642-z)/.077))
 def vcut(x,y,z,u,v,i,t):return x,y,z-.027*max(v,0)**4-.023
 c.loft('Knit facing',[(1.583,.14,.094,-.013),(1.608,.126,.105,-.011),
        (1.629,.091,.091,-.005),(1.653,.087,.087,-.004),(1.657,.084,.084,-.004)],'clothTrim',56,modify=vcut,mix=mix)
 c.loft('Neck welt',[(1.605,.128,.108,-.012),(1.608,.129,.109,-.012),(1.622,.112,.101,-.009),(1.625,.106,.098,-.009)],'clothTrim',56,modify=vcut,mix=mix)
 # Cuff hems gather over the hand, not the fingertip controls.
 for s,j in K.SIDES:
    p=Part(BODY,'Sleeve.'+s,'forearm.'+s,j)
    p.loft('Turnback',[(-.293,.037,.042,.002),(-.291,.042,.047,.002),(-.286,.043,.047,.002),
        (-.275,.043,.046,.002),(-.273,.040,.045,.002)],'clothTrim',36)
def digits(s,j,gloved=False):
 sec='22  /  Gauntlets' if gloved else SKIN
 p=Part(sec,('Glove.' if gloved else 'Hand.')+s,'hand.'+s,j)
 g=gloved;mat='gunmetal' if g else 'skin'
 k=1.13 if g else 1.
 mx=('forearm.'+s,lambda x,y,z:sm((z+.032)/.05))
 def palm(x,y,z,u,v,i,t):
    return x*k-.004*max(-u,0)*max(v,0),k*y,z*(.98 if g else 1)
 p.loft('Palm',[
   (-.102,.012,.029,-.003,-.003),(-.094,.019,.039,.002,-.002),
   (-.082,.024,.044,.003,.001),(-.059,.028,.044,.002,.002),
   (-.039,.028,.042,.004,.001),(-.021,.025,.036,0,.001),
   (-.010,.026,.033,0,0),(.012,.030,.035,0,0),(.027,.031,.036,0,0)],mat,36,.82,modify=palm,mix=mx)
 # Tapered elliptical sweeps. Path angles are cumulative at the two bends.
 # The outer two fingers relax further into the palm.
 def finger(label,curve,radii,thumb=False):
    points=spline(curve,3);rr=np.interp(np.linspace(0,len(radii)-1,len(points)),np.arange(len(radii)),radii)
    rows=[]
    for i,o in enumerate(points):
        t=norm(points[min(i+1,len(points)-1)]-points[max(0,i-1)])
        x=norm(t.cross(Vector((0,1,.03))));y=t.cross(x)
        rows.append([o+(float(rr[i])*cos(a*tau/16))*x+(float(rr[i])*1.04*sin(a*tau/16))*y for a in range(16)])
    p.rings(label,rows,mat)
    if not g:
        # Small keratin plate follows the distal segment on the dorsal side.
        t=norm(points[-2]-points[-6])
        dorsal=norm(t.cross(Vector((0,1,.03))))*(-1 if thumb else 1)
        m=Matrix((dorsal,t.cross(dorsal),t)).transposed()
        p.sphere(label+' • nail',points[-5]+dorsal*.0063,(.00155,.0058,.0063),'nail',14,8,matrix=m)
 for i,label in enumerate(('Index','Middle','Ring','Little')):
    a=(.035,.012,-.010,-.029)[i]*k
    z=(-.075,-.079,-.077,-.069)[i]
    d=(.09,.098,.092,.082)[i]*k
    base=(.0116,.0118,.011,.0098)[i]*k
    f=i*.004+(.009 if g else 0)
    curve=[]
    for l,dx,dy in zip([0,.16,.42,.53,.71,.79,.89,.97,1.],
                       [.002,.004,.003,-.001,-.011,-.017,-.025,-.032,-.033],
                       [0,0,.003,.004,.005,.005,.004,.001,0]):
        x=dx*k-f*l*l
        y=a+dy*(1-i*.57)
        curve.append((x,y,z-d*(l-.108*l*l)))
    finger(label,curve,[base*v for v in (1.05,1.04,.91,.99,.82,.85,.77,.58,.24)])
    if g:
        p.block(label+' • cap',(.025,a,z+.002),(.023,.023,.034),'iron',.005)
 p.sphere('Thenar pad',(-.013*k,.024*k,-.051),(.021*k,.025*k,.031*k),mat,22,12)
 finger('Thumb',[(-.009*k,.024*k,-.034),(-.017*k,.038*k,-.051),(-.026*k,.049*k,-.069),
              (-.037*k,.053*k,-.077),(-.046*k,.054*k,-.094),(-.047*k,.052*k,-.104),(-.047*k,.051*k,-.108)],
              [k*v for v in (.019,.018,.014,.014,.012,.009,.003)],True)
 if g:
    p.loft('Metacarpal guard',[(-.097,.024,.047,0,.007),(-.089,.030,.052,0,.007),
        (-.062,.032,.056,0,.005),(-.038,.031,.055,0,.005),(-.026,.031,.049,0,.004)],'iron',24,.7,bevel=.0016)
    p.loft('Joint seal',[(-.04,.032,.048),(-.03,.042,.057),(-.012,.046,.060),(.021,.042,.056)],'seal',24,.8,mix=mx)
def boots(s,j):
 # Lengthwise station lines, running from heel to toe. Soft flex between the
 # flat heel and the front rocker, then full weight on the metatarsal bone.
 p=Part(SHOES,'Boot.'+s,'foot.'+s,j)
 def bend(x,y,z):return sm((y-K.BALL+.021)/.042)
 mx=('toe.'+s,bend)
 # y, width, offset across, top. Bottom seam just above the rand.
 form=[(-.078,.009,.003,-.044),(-.073,.034,.003,-.018),(-.062,.046,.003,.02),
       (-.042,.051,.003,.046),(-.021,.052,.002,.06),(.011,.053,.001,.061),
       (.041,.051,.000,.050),(.066,.05,-.005,.022),(.084,.055,-.007,.005),
       (.105,.060,-.008,-.011),(.128,.062,-.009,-.014),(.15,.06,-.010,-.014),
       (.171,.054,-.011,-.016),(.19,.044,-.011,-.021),(.202,.027,-.011,-.029),(.206,.006,-.011,-.041)]
 def sole(y):
    return -.089+.009*sm((-.062-y)/.016)+.014*sm((y-.178)/.024)+.005*sm((y-.009)/.035)*sm((.119-y)/.051)
 def lay(name,set,material):
    rows=[]
    for y,w,x,h in form:
        r=sole(y)
        rows.append([(x+w*c,r+t*(h-r) if t>0 else r-d) for c,t,d in set])
    return p.rings(name,[[(u,form[i][0],z) for u,z in row] for i,row in enumerate(rows)],material,mix=mx,sharp=39)
 lay('Leather sole',[(-.88,0,0),(.88,0,0),(1,0,-.002),(1.015,0,-.014),(.97,0,-.021),(-.97,0,-.021),(-1.015,0,-.014),(-1,0,-.002)],'heel')
 lay('Welt',[(-1,0,-.014),(1,0,-.014),(1.025,0,-.016),(1.016,0,-.021),(.98,0,-.023),(-.98,0,-.023),(-1.016,0,-.021),(-1.025,0,-.016)],'welt')
 lay('Quarter and vamp',[(-.89,0,-.016),(.89,0,-.016),(.984,0,-.020),(.967,.611,0),(.86,.76,0),(.63,.90,0),(.28,.987,0),
                 (0,1,0),(-.26,.987,0),(-.58,.92,0),(-.83,.77,0),(-.953,.62,0),(-.984,0,-.020)],'boot')
 p.loft('Shaft',[(-.04,.052,.064,-.004),(.006,.054,.065,-.006),(.029,.051,.061,-.007),(.054,.045,.051,-.006),(.069,.04,.045,-.005)],'boot',36,.88,
        mix=('shin.'+s,lambda x,y,z:sm((z+.022)/.087)))
 # Cap seam, throat and flat laces.
 for si in [-1,1]:
    p.line('Storm seam',[(x+si*w,y,sole(y)+.021) for y,w,x,h in form],.0018,'welt',6,mix=mx)
    q=[(si*.031,.052,.063),(si*.032,.058,.046),(si*.032,.067,.03),(si*.034,.085,.006),(si*.037,.102,-.007)]
    p.line('Facing',spline(q,3),.0035,'welt',8)
 p.skin('Tongue', [[(q*.031,y+.002*(1-q*q),z) for q in (-1,-.7,0,.7,1)] for y,z in [( .052,.06),(.054,.054),(.06,.038),(.07,.021),(.083,.007),(.104,-.009)]],'boot',(0,-.016,-.014),bevel=.0017)
 for i in range(5):
    t=i/4
    y=.054+.048*t**1.5;z=.055-.061*t
    for sign in [-1,1]:
        o=(sign*.028,y+.005,z)
        p.disc('Eye',o,(0,1,.6),.004,.005,'bronze',.0007,10)
        b=[o,(0,y+.009,z-.0005),(-o[0],y+.008,z-.005)]
        p.line('Lace',b,.0016,'lace',6)
 p.line('Cap seam',[(u*.06-.009,.143-.012*u*u,-.013-.038*abs(u)**2.8) for u in np.linspace(-1,1,19)],.00165,'welt',7,mix=mx)
def build(source):
 continuous(source,'body');continuous(source,'cover');trim()
 for s,j in K.SIDES:digits(s,j);boots(s,j)
 from .portrait import portrait
 portrait(HEAD)
