"""Continuous facial relief with inset orbits, nose, lips, lids, sculpted ears
and a separate brushed-back cap. Local coordinates relative to the head joint."""
from .form import *
from math import exp,atan,acos,asin as math_asin
def G(x,a,b):return exp(-((x-a)/b)**2)
def soft(t):return sm(t)
# Transverse cranial sections. Back-to-front sweep from chin to skull.
# z, width, facial plane, rear, y widest point, anterior exponent.
profile=[
 (.003,.015,.097,.059,.081,2.28),
 (.007,.026,.106,.041,.075,2.65),
 (.013,.036,.109,.028,.065,2.69),
 (.018,.041,.111,.014,.056,2.75),
 (.027,.052,.109,-.002,.038,2.82),
 (.036,.061,.105,-.01,.029,2.78),
 (.046,.067,.108,-.018,.022,2.72),
 (.057,.070,.109,-.036,.018,2.58),
 (.07,.073,.105,-.061,.012,2.5),
 (.087,.077,.105,-.076,.009,2.54),
 (.103,.081,.099,-.086,.006,2.59),
 (.118,.083,.099,-.092,.006,2.54),
 (.133,.082,.102,-.097,.004,2.51),
 (.144,.081,.109,-.099,.003,2.47),
 (.156,.082,.106,-.099,.002,2.36),
 (.170,.083,.103,-.096,0,2.32),
 (.19,.081,.099,-.092,-.001,2.22),
 (.208,.076,.09,-.081,0,2.18),
 (.223,.066,.076,-.067,.004,2.11),
 (.237,.049,.055,-.05,.004,2.05),
 (.246,.03,.035,-.026,.005,2.01),
 (.251,.004,.009,.002,.005,2)]
def cat(z):
 z=max(profile[0][0],min(profile[-1][0],z))
 k=next(i for i in range(len(profile)-1) if z<=profile[i+1][0])
 a,b,c,d=[profile[min(max(0,i),len(profile)-1)] for i in [k-1,k,k+1,k+2]]
 u=(z-b[0])/(c[0]-b[0])
 return [B+(C-B)*sm(u)+(c[0]-b[0])*(u*(u-1)**2*(C-A)/(c[0]-a[0])+u**2*(u-1)*(D-B)/(d[0]-b[0])) for A,B,C,D in zip(a[1:],b[1:],c[1:],d[1:])]
def features(x,z):
 # Independent maxillary planes, chin shelf and mental sulcus.
 u=abs(x)
 jaw=.003*G(u,.034,.024)*G(z,.043,.016)-.0032*G(u,.023,.019)*G(z,.033,.0046)
 fold=.018+.49*(.078-z)
 jaw-=.0014*G(u,fold,.0062)*G(z,.065,.021)
 lips=.0056*G(u,0,.022)*G(z,.042,.0046)
 lips+=.005*G(u,0,.023)*G(z,.051+.002*G(u,.006,.0045),.004)
 lips-=.003*G(u,0,.028)*G(z,.047-.002*G(u,.024,.008),.0017)
 lips+=.002*G(u,.004,.0029)*G(z,.061,.009)
 # Bridge runs continuously into the brow. Tip, wings and undercut.
 bridge=.017*G(u,0,.012+.002*G(z,.096,.017))*G(z,.109,.030)
 bridge+=.016*G(u,0,.0148)*G(z,.088,.0145)
 bridge+=.011*G(u,.013,.0074)*G(z,.081,.0085)
 bridge+=.007*G(u,0,.0049)*G(z,.076,.0065)
 bridge-=.004*G(u,.008,.004)*G(z,.075,.003)
 cheeks=.006*G(u,.049,.022)*G(z,.100+.165*(u-.045),.017)
 cheeks-=.002*G(u,.052,.014)*G(z,.071,.018)
 orbital=-.009*G(u,.036,.022)*G(z,.124+.045*(u-.04),.014)
 orbital+=.004*G(u,.032,.026)*G(z,.139+.005*G(u,.041,.021),.008)
 orbital-=.0018*G(u,.036,.015)*G(z,.111,.003)
 orbital+=.0024*G(u,.010,.006)*G(z,.144,.014)
 return jaw+lips+bridge+cheeks+orbital
def face(x,z):
 w,f,b,m,q=cat(z);u=min(1,abs(x)/w)
 return m+(f-m)*max(0,1-u**q)**(1/q)+features(x,z)*sm((1-u)*4)
def portrait(section):
 p=Part(section,'Face','head')
 rows=[]
 for z in np.linspace(.003,.251,126):
    w,f,b,m,q=cat(z);row=[]
    for i in range(152):
        t=tau*i/152
        x=sin(t)*w
        y=face(x,z) if cos(t)>=0 else m+(m-b)*cos(t)
        row.append((x,y,z))
    rows.append(row)
 p.rings('Jaw • cheeks • skull',rows,'skin',sharp=65)
 p.loft('Neck',[(-.033,.067,.074,-.001),(-.006,.069,.072,.002),(.016,.067,.068,-.002),(.047,.063,.067,-.004),(.086,.062,.069,-.004),(.111,.062,.065)],'skin',40,
        mix=('neck',lambda x,y,z:sm((.102-z)/.112)))
 # Hair cap from neckline and temple cut to the off-center crown.
 hair(p)
 def mouth(x):
    z=.0473-.0024*(x/.029)**2+.0006*G(x,0,.006)
    return x,face(x,z)+.00008,z
 p.line('Mouth line',[mouth(x) for x in np.linspace(-.028,.028,30)],
    [.00024+.00069*(1-u*u) for u in np.linspace(-1,1,30)],'crease',8)
 for s,j in [('R',1),('L',-1)]:
    e=Part(section,'Features.'+s,'head',j)
    # Crescent-shaped lids cover the whites. Sculpt the globe only between
    # upper and lower lid, curving it into the tear duct and canthus.
    def ocular(u,t):
        x=.035+.0168*u
        arc=1-u*u
        z=.124+.0012*u+(.002 if t>0 else .001)*arc*t+.0031*arc*t
        y=face(x,z)+.001+.0041*arc*(1-.58*t*t)
        return x,y,z
    e.skin('Cornea',[[ocular(u,t) for u in np.linspace(-1,1,21)] for t in np.linspace(-1,1,7)],'white',(0,-.0066,0))
    def lids(sign):
        out=[]
        for h in [0,.17,.38,.68,1]:
            row=[]
            for u in np.linspace(-1,1,23):
                x,y,z=ocular(u,sign)
                z+=sign*h*(1-u*u)*(.0062 if sign>0 else .0054)
                row.append((x,y*(1-h)+face(x,z)*h+.0005+.002*sin(h*pi)*(1-u*u),z))
            out.append(row)
        return out
    for sign in [-1,1]:
        e.skin('Upper lid' if sign>0 else 'Lower lid',lids(sign),'skin',(0,-.004,0))
    path=[ocular(u,.99) for u in np.linspace(-.99,.99,19)]
    e.line('Lash',path,.00065,'brow',6)
    # Iris and pupil patches are clipped by the actual curve of each lid.
    for r,m,off in [(.00495,'iris',.00031),(.0028,'pupil',.00061)]:
        rows=[]
        for x in np.linspace(-.96*r,.96*r,11):
            t=sqrt(1-(x/r)**2)*r;row=[]
            for h in np.linspace(-1,1,7):
                u=(x-.001)/.0168
                w=min(.97,max(-.98,(h*t+.00055)/((.005 if h>0 else .004)*(1-u*u))))
                a,b,c=ocular(u,w);row.append((a,b+off,c))
            rows.append(row)
        e.skin(m,rows,m,(0,-.002,0))
    brow=[]
    for a in np.linspace(-1,1,5):
        q=[]
        for u in np.linspace(0,1,18):
            x=.013+.052*u
            z=.136+.009*sin(u*pi*.87)+.0028*a*(1-u**2)
            q.append((x,face(x,z)+.0003+.0007*(1-a*a),z))
        brow.append(q)
    e.skin('Brow',brow,'brow',(0,-.0026,-.0002))
    e.sphere('Nostril',(.010,face(.010,.077)-.0012,.077),(.003,.0028,.0013),'crease',12,8)
    # Helix, smaller antihelix, tragus and recessed ear bowl.
    e.sphere('Auricle',(.082,-.004,.118),(.014,.018,.032),'skin',24,18,matrix=Matrix.Rotation(.18,3,'X'))
    e.sphere('Concha',(.093,.001,.117),(.0037,.01,.014),'ear',18,12)
    path=[(.091,.012,.127),(.094,.011,.14),(.097,.001,.146),(.097,-.014,.141),
        (.096,-.019,.132),(.096,-.015,.111),(.093,-.004,.096),(.091,.002,.098)]
    e.line('Helix',spline(path,4),.0041,'skin',9)
    e.line('Antihelix',spline([(.096,.004,.134),(.097,-.006,.132),(.098,-.007,.124),(.096,-.002,.108)],3),.0025,'skin',8)
    e.sphere('Tragus',(.096,.010,.116),(.003,.005,.006),'skin',12,8)
def hair(p):
 # Hairline follows the temples, steps around the ear and drops at the nape.
 def rim(t):
    a=abs((t+pi)%tau-pi)
    edge=float(np.interp(a,[0,.22,.44,.65,.84,.97,1.09,1.17,1.29,1.43,1.62,1.8,1.89,2.15,2.57,pi],
              [.177,.182,.187,.187,.179,.156,.151,.133,.139,.16,.162,.146,.113,.076,.054,.049]))
    return edge+.003*sin(8*t)*G(a,.7,.7)+.005*sin(3*t)*G(a,.7,.8)
 def q(t,h,r=0):
    edge=rim(t)
    z=edge+(.25-edge)*sin(h*pi*.5)
    w,f,b,m,a=cat(z);x=w*sin(t)
    y=face(x,z) if cos(t)>0 else m+(m-b)*cos(t)
    v=1-h;lift=sm(h/.16)
    # Slope the part away from center. The tapered channels are in the
    # actual cap and converge into a single swirl on the occiput.
    a=(t+pi) % tau-pi
    part=.59+.27*h
    valley=G(a,part,.076+.07*h)
    flow=t-.21*h+.29*sin(t-.71)*sin(pi*h)-.26*sin(4*h)*G(a,-.55,1.3)
    ridge=.50*cos(19*flow)+.23*sin(39*flow+.91)+.17*sin(8*t-7*h)+.1*cos(71*flow)
    lock=G(h,.16,.18)*G(a,-.22,.93)
    off=(.001+.009*lift)*v**.56+.005*lock*(.1+.9*lift)-.0038*valley*lift*v
    off+=.0038*ridge*sm(h/.041)*v**.5+r
    x+=sin(t)*off-.006*h-.003*lock
    y+=cos(t)*off+.001*h
    z+=sm(h/.08)*(.0015+.006*h+.006*lock-.005*valley*v+.003*h*ridge*v)
    return x,y,z
 N=208
 rows=[]
 for h in np.r_[0,.012,.022,np.linspace(.039,1,52)]:
    rows.append([q(i*tau/N,h) for i in range(N)])
 rows.insert(0,[q(i*tau/N,0,-.012) for i in range(N)])
 p.rings('Side part • swept crown',rows,'hair',sharp=63)
 # Paint the same hairline on the scalp. Use three smooth point masks
 # for stubble, lips and hair. These do not displace the skin.
 mesh=bpy.data.objects['Face | Jaw • cheeks • skull'].data
 pigment=[]
 for vertex in mesh.vertices:
    x,y,z=vertex.co-p.origin
    w,_,b,m,q=cat(z)
    a=math_asin(min(1,max(-1,x/w)))
    if y<m:a=pi-a
    base=sm((z-rim(a)+.004)/.005)
    lips=G(x,0,.023)*G(z,.047,.0065)*sm((y-.07)/.013)
    beard=sm((.089-z)/.033)*sm((y+.004)/.038)
    pigment.append((base,lips,beard))
 t=mesh.attributes.new('tints','FLOAT_VECTOR','POINT')
 t.data.foreach_set('vector',np.array(pigment,'f').ravel())
