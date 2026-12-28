"""Head controls in the supplied neutral space. All alterations are relative to the
archived fitted basis. Preserve vertex order, expression topology, UVs and neckline.
"""
from functools import lru_cache
from scipy.sparse import csr_matrix
from scipy.spatial import cKDTree
from model import *
import sculpts as prior
from sculpts import bell,ease,fit,pivot,skin,hair
import grooms

def adjacency(v,f):
    a,b=f.ravel(),np.roll(f,1,axis=1).ravel()
    a,b=np.r_[a,b],np.r_[b,a]
    w=1/np.maximum(np.linalg.norm(v[a]-v[b],axis=1),1e-6)
    return csr_matrix((w/np.bincount(a,w,minlength=len(v))[a],(a,b)),shape=(len(v),)*2)

def eyelid(i,x,z):
    # Lateral fissure and corneal apex in unaltered surface coordinates.
    k=lambda *a:a[i]
    s=np.sign(x)
    u=np.abs(x)
    r=(u-.191)/k(.096,.098,.095,.092,.097)
    h=.241+k(.003,.004,.004,.002,.002)*r+k(.0008,.0003,.0015,-.0005,.0007)*s
    d=np.maximum(0,1-r*r)**.82
    return r,h+d*k(.024,.024,.024,.023,.026)*(1-.184*r),h-d*k(.015,.015,.016,.016,.016)

def sculpt(i):
    x,y,z=xyz.T
    k=lambda *w:w[i]
    s=np.sign(x);u=abs(x);front=ease((y-.07)/.25)
    def g(a,b,c,d):return bell((u-a)/c)*bell((z-b)/d)*front
    def central(a,b,c,d):return g(a,b,c,d)*ease((.42-u)/.10)
    # Retain the separation of the established profiles. Relax stacked axial
    # offsets at the bridge, buccal hollow and slant of the eyes.
    dx,dy,dz=(prior.sculpt(i)-xyz).T
    dx*=k(.69,.83,.80,.75)
    dy*=k(.67,.61,.50,.61)
    dz*=k(.71,.74,.78,.66)
    eye=g(.19,.249,.14,.073)
    dx+=s*(eye*k(.014,.001,.018,.012)+g(.262,.217,.093,.13)*k(.002,0,.001,.007))
    dz+=eye*((z-.242)*k(.045,.061,.102,.099)+k(.001,-.002,.003,.000))
    # Supraorbital ridge, temporal hollow and frontal slope.
    brow=g(.179,.332,.237,.067)
    dy-=brow*k(.017,.008,.012,.012)+g(.062,.381,.184,.096)*.008
    dy-=g(.015,.236,.074,.146)*k(.023,.013,.019,.018)
    dy+=g(.35,.248,.08,.09)*.009
    dz+=brow*(k(.008,.014,.006,.004)+k(.003,.005,-.003,.004)*s)
    # The surface across the exposed eye and lids follows the globe. Slow
    # blend at the outer canthus under the temporal rim. No detached eyewhite.
    r,up,lo=eyelid(i,x,z)
    radius=bell(r/1.14)
    span=ease((1.49-abs(r))/.74)*front
    transition=ease((z-.154)/.066)*ease((.323-z)/.053)
    apex=k(.514,.511,.524,.502)
    depth=apex-.031*r*r-.017*((z-.245)/.076)**2
    depth+=.003*s-.004*r
    dy+=(depth-y-dy)*(span*transition*.255)+eye*k(.009,.005,.003,.006)
    dy+=span*(.005*bell((z-up)/.015)+.003*bell((z-lo)/.015)
            -.003*bell((z-up-.022)/.015)+.004*bell((z-lo+.026)/.018))
    # The malar pad turns below the eye instead of a crease through the cheek.
    dy+=g(.212,.163,.115,.072)*k(.026,.024,.014,.034)
    dy+=g(.308,.087,.114,.157)*k(.013,.013,.014,.016)
    dy+=g(.236,-.067,.147,.161)*k(.013,.009,.017,.006)
    dy-=g(.329,.115,.088,.087)*k(.003,0,.017,.004)
    dx-=s*g(.316,.126,.104,.084)*k(0,.001,.010,.002)
    # Different radix heights. Keep C's convex profile but less projected tip.
    bridge=g(.009,.114,.075,.12)
    tip=g(.018,.025,.082,.069)
    dy+=bridge*k(-.006,-.014,-.009,-.004)+tip*k(-.011,-.010,-.009,-.002)
    dy-=.006*g(.083,.023,.044,.049)
    dy+=.003*g(.059,.004,.029,.026)
    dz+=tip*k(.004,.001,-.005,-.002)
    dx+=s*g(.082,.02,.06,.078)*k(.005,.012,-.001,.001)
    dx+=bridge*k(.002,-.004,.007,-.003)
    # Less acutely angled lower face, relaxed mouth, slight asymmetry.
    corner=g(.15,-.172,.043,.066)
    dz+=corner*(k(.004,.005,.006,.003)+s*k(.002,.003,-.004,.005))
    lip=g(.067,-.172,.115,.073)
    dy+=lip*k(-.005,-.002,-.005,-.006)
    dy-=g(.057,-.124,.133,.036)*.006
    dz+=lip*(z+.17)*k(.105,.056,.104,.123)
    dx+=x*g(.152,-.163,.080,.052)*k(.026,.013,.048,.007)
    # Keep the broad lower face for A and B, preserve C's taper.
    jaw=ease((y+.15)/.41)*ease((u-.098)/.235)*bell((z+.22)/.17)
    dx+=s*jaw*k(.010,.003,-.007,.007)
    dz+=jaw*k(-.012,-.019,.003,-.013)
    dy+=g(.056,-.335,.145,.113)*k(.017,.011,.013,.022)
    dz-=g(.082,-.34,.203,.128)*k(.012,.011,.002,.007)
    v=np.stack([x+dx,y+dy,z+dz],1)
    adj=adjacency(xyz,faces)
    soften=.27*front+.10
    soften+=.19*g(.285,.049,.14,.211)+.14*g(0,.095,.118,.207)
    soften-=.28*g(.188,.247,.137,.054)+.23*g(.063,-.175,.117,.057)
    soften*=ease((z+.51)/.13)
    for _ in range(3):v+=soften[:,None]*(adj@v-v)
    return v
def normals(v,faces):
    x,y,z=v[faces].transpose(1,0,2)
    return unit(np.cross(y-x,z-x))
def stats(i,v):
    src=fit(xyz)
    a=fit(v)
    dot=np.einsum('ij,ij->i',normals(src,faces),normals(a,faces))
    def pt(x,z):
        t=xyz[:,1]>.27
        d,j=cKDTree(xyz[t,::2]).query([x,z],6)
        return np.average(a[t][j],axis=0,weights=1/(d+.005)**2)*1000
    def width(z,r=.024):
        t=(abs(xyz[:,2]-z)<r)&(xyz[:,1]>.108)&(abs(xyz[:,0])<.45)
        return np.ptp(a[t,0])*1000
    eye=pt(.192,.247)
    brow=pt(.192,.329)
    return dict(face='ABCD'[i],inversions=int((dot<=0).sum()),minDot=round(float(dot.min()),3),
        ipd=round(float(eye[0]-pt(-.192,.247)[0]),1),overhang=round(float(brow[1]-eye[1]),1),
        malar=round(float(width(.1)),1),jaw=round(float(width(-.208)),1),nasal=round(float(pt(0,.028)[1]-eye[1]),1),
        middle=round(float(eye[2]-pt(0,-.169)[2]),1),lower=round(float(eye[2]-pt(0,-.44)[2]),1))
def mix(a,b,w):return a+(b-a)*np.clip(w,0,1)[...,None]
def orbital(i,x,y,z,ref,noise):
    k=lambda *w:w[i]
    u=abs(x);s=np.sign(x)
    r,up,lo=eyelid(i,x,z)
    # Maintain an asymmetric, alert neutral gaze. Same target for both eyes.
    du=u-.191+.0004-.002*s;dv=z-.247+.001*k(-.4,.2,.7,-.5,.1)
    radius=np.hypot(du,dv)
    sclera=ease((1.05-abs(r))/.12)*ease((z-lo+.002)/.005)*ease((up-z+.002)/.0045)
    span=ease((1.21-abs(r))/.32)
    base=ref+noise[...,None]*1.8
    base=base*np.array([.96,.91,.895])
    fold=up+k(.019,.020,.018,.017,.020)+.005*r
    base*=1-((.235*bell((z-fold)/.006)+.103*bell((z-lo+.022)/.006))*span)[...,None]
    base+=(span*bell((z-lo+.009)/.006))[...,None]*[16,13,11]
    base-=(bell((z-.217)/.026)*bell(r/1.2))[...,None]*[9,8,6]
    white=np.array([188,169,156])*(.54+.20*bell(r/.87)-.18*bell((z-up)/.012))[...,None]
    white=np.maximum(white*k(.93,.65,.94,.76,.87),base*.46)
    col=mix(base,white,sclera)
    a=np.arctan2(dv,du)
    fibril=.079*np.sin(32*a+np.sin(12*a)+radius*150)+.068*noise
    iris=np.array(k([56,73,76],[80,51,36],[72,47,36],[94,65,43],[58,74,85]))
    iris=iris*(.42+(.76+fibril)*bell((radius-.025)/.0091)-.19*dv/.036)[...,None]
    col=mix(col,iris,sclera*ease((.0415-radius)/.0045))
    col=mix(col,[17,14,14],sclera*ease((.0205-radius)/.0045))
    # The lash root and tear line sit on the now rounded surface.
    col=mix(col,[57,32,26],span*bell((z-up-.002)/.0052)*.90)
    col=mix(col,[89,49,37],span*bell((z-lo)/.0035)*.52)
    col+=((.31*bell((z-lo-.003)/.0025))*span*bell(r/.86))[...,None]*[71,58,47]
    glint=bell((du-.009*s)/.0053)*bell((dv-.007)/.0056)
    glint+=.27*bell((du+.008*s)/.0036)*bell((dv+.010)/.0038)
    return mix(col,[255,248,228],glint*k(.80,.61,.79,.68,.83)*sclera)
def brow_guide(i,x):
    u=abs(x);s=np.sign(x);k=lambda *a:a[i]
    rim=ease((u-k(.036,.040,.038,.037))/.065)*ease((k(.368,.367,.359,.365)-u)/.084)
    line=k(.318,.322,.317,.320)+bell((u-k(.233,.198,.211,.182))/.117)*k(.014,.017,.015,.018)
    line+=k(.002,.005,.003,.004)*s-k(.029,.026,.023,.025)*ease((u-.251)/.114)
    line+=.0013*np.sin(66*u+4*s)+.004*s*bell((u-.106)/.062)
    return line,rim,k(.019,.020,.018,.023)*(1-.41*ease((u-.201)/.13))

def finish(i,pos,old,noise,close=False):
    x,y,z=pos.transpose(2,0,1);s=np.sign(x);u=abs(x)
    f=ease((y-.15)/.17);k=lambda *w:w[i]
    def g(a,b,c,d):return bell((u-a)/c)*bell((z-b)/d)*f
    out=old.copy()
    # The old borrowed shadow and fixed crease are redundant under actual lighting.
    out=mix(out,orbital(i,x,y,z,skin[i],noise),
        ease((.157-abs(u-.191))/.051)*ease((.074-abs(z-.238))/.025)*f)
    out=mix(out,skin[i]+noise[...,None]*2.4,
        ease((.056-abs(z-.355))/.034)*ease((.225-abs(u-.186))/.070)*f*.66)
    # Avoid double borders where brow and eyelid share the same source triangles.
    line,rim,width=brow_guide(i,x)
    grain=np.sin(414*u-172*z-517*(u-.14)**2+1.88*np.sin(125*u+42*z))
    edge=bell((z-line+.0012*grain)/width)
    brow=rim*edge*f*(1.08+.118*grain+.145*noise)
    if i==2:brow*=1-.84*bell((x-.245+.35*(z-.336))/.006)
    if close:
        # At dialogue distance the brows have separate root geometry.
        brow*=.56
        r,up,low=eyelid(i,x,z)
        eye=ease((1.-abs(r))/.14)*ease((up-z)/.005)*ease((z-low)/.005)*f
        glint=bell((u-.191-.010*s)/.0055)*bell((z-.254)/.0054)
        out+=eye[...,None]*(out*.094+glint[...,None]*[75,81,91])
        line=bell((z-(up+.002))/.003)*bell(r/1.1)*f
        out-=line[...,None]*[16,14,12]
        # Skin pigment variation on face and temple, below the orbit.
        out+=(g(.271,.117,.130,.099)*noise)[...,None]*[6,5,4]
        out-=g(.140,-.173,.017,.016)[...,None]*[22,18,16]
        out-=g(.071,-.215,.080,.011)[...,None]*[12,8,6]
    out=mix(out,hair[i]*k(.50,.99,1.34,1.03),brow)
    out-=(g(.059,-.003,.033,.016)+.35*g(.07,.003,.026,.012))[...,None]*[24,17,14]
    # Restore a softer vermilion and some of the original cheek colour.
    out+=g(.082,-.169,.096,.048)[...,None]*[5,1,1]
    out+=g(.245,.108,.138,.12)[...,None]*[2,3,3]
    # Follicles share a half-tone at the root. Let the lip and jaw edges
    # breathe through the shortest growth. Avoid a black edge on the silhouette.
    out-=g(.058,-.003,.028,.012)[...,None]*[31,19,16]
    out-=g(.099,.017,.018,.042)[...,None]*[10,8,7]
    turn=ease((u-.04)/.15)
    top=-.048-.054*turn-.012*bell(u/.021)+.003*np.sin(43*x)
    bottom=-.145-.056*turn+.006*bell(u/.025)
    lip=ease((top-z+.021)/.064)*ease((z-bottom+.012)/.04)*ease((k(.15,.198,.187,.21)-u)/.06)*f
    patch=ease((.105-.056*ease((z+.348)/.103)-u)/.048)*ease((-.208-z)/.045)
    patch*=ease((z+.402)/.066)*ease((y-.388)/.057)
    chin=ease((.229-u)/.105)*ease((-.223-z)/.093)*ease((z+.489)/.09)*ease((y-.26)/.16)
    jaw=ease((-.221+.355*ease((u-.135)/.32)+k(-.023,-.022,-.087,.020)-z)/.113)
    jaw*=ease((z+.491-.202*ease((u-.06)/.35))/.058)*ease((y-.094)/.094)*ease((.463-u)/.048)
    jaw*=ease((-.181+.271*ease((u-.127)/.247)-z)/.046)
    side=ease((y-.119)/.055)*ease((.353-y+.12*(.074-z))/.118)
    side*=ease((u-.3)/.087)*ease((.473-u)/.043)*ease((.37-z)/.12)*ease((z+.209)/.14)
    shade=np.maximum.reduce([lip*k(.11,.65,.52,.68),patch*k(.11,.48,.59,.73),
         np.maximum.reduce([jaw,chin,side])*k(.09,.54,.08,.66)])
    if i==1:
        crown=ease((z-.19)/.205)*ease((.33-y)/.12)
        crown=np.maximum(crown,ease((z-.556)/.154))
        shade=np.maximum(shade,.72*crown)
    out=mix(out,hair[i]*1.04,shade*(1+.163*noise))
    if i in (1,3):
        # Bring the highlights back toward the measured neutral complexion.
        out=(out*.91+out.mean(2,keepdims=True)*.09)*[.954,1.013,1.045]
        out-=g(.188,.241,.14,.087)[...,None]*[10,8,6]
    return np.clip(out,0,255).astype('uint8')
def textures(n=2048,close=False):
    pos=prior.raster_uv(n)
    for i in range(4):
        src=np.array(Image.open(O/f'skin{i}.png').convert('RGB').resize((n,n)),dtype='f')
        rng=np.random.default_rng(62200+i)
        out=np.empty_like(src,dtype='uint8')
        for j in range(0,n,128):
            t=slice(j,j+128)
            out[t]=finish(i,pos[t],src[t],rng.normal(size=src[t].shape[:2]).astype('f'),close)
        Image.fromarray(out).save(O/(('dialogue' if close else 'tone')+str(i)+'.png'),compress_level=2)
def mesh(i,withhair=True,fine=False):
    vs=[fit(sculpt(i))];fs=[faces];cs=[np.zeros((len(faces),3))]
    if fine:
        # Retain the buried collar alignment used on the animated actor.
        v=vs[0].copy()
        v[:,1]+=.016*ease((1.56-v[:,2])/.042)
        np.save(O/f'face{i}.npy',v)
    if withhair:
        for k in range(2):
            v,f,c=grooms.groom(i,k,fine,sculpt(i))
            if fine:np.savez(O/f'root{i}-{k}.npz',v=v.astype('f'),f=f,c=c.astype('f'))
            fs.append(f+sum(map(len,vs)));cs.append(c);vs.append(v)
    tex=Image.open(O/f'tone{i}.png').convert('RGBA')
    return meshprep(np.vstack(vs)-pivot,np.vstack(fs),uv,tex,np.vstack(cs))
def inspect(label,withhair=False,fine=False):
    allstats=[];tiles=[];clay=[]
    for i in range(4):
        values=stats(i,sculpt(i));allstats.append(values)
        print(values,flush=True)
        v=mesh(i,withhair,fine)
        for d in [0,36,90]:
            a,b=draw(v,cam(d),3430,930,1040,[455,555,0])
            tiles.append(Image.fromarray(a).resize((465,520),Image.Resampling.LANCZOS))
            if not withhair:
                a,b=draw(v,cam(d),2050,540,580,[269,299,0],style=1)
                clay.append(Image.fromarray(a))
    board([tiles[n*3+m]for m in range(3)for n in range(4)],4).save(O/f'face-{label}.jpg',quality=96,subsampling=0)
    if clay:board([clay[n*3+m]for m in range(3)for n in range(4)],4).save(O/f'clay-{label}.jpg',quality=96,subsampling=0)
    (O/f'face-{label}.json').write_text(json.dumps(allstats,indent=2))
if __name__=='__main__':
    if 'tex' in sys.argv:textures()
    inspect(sys.argv[1],'hair' in sys.argv,'fine' in sys.argv)
