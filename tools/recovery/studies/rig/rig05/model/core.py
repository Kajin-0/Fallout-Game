"""Overlapping pelvis, ribbed waist, pectoral shell and fan plenum."""
from .form import *
from math import exp
BODY='30  /  Torso and pelvis'
BACK='31  /  Vent assembly'
origin=(0,0,.023)
def hips():
    p=Part(BODY,'Pelvis','pelvis',origin=origin)
    lumbar=Part(BODY,'Lumbar','torso',origin=origin)
    p.loft('Crotch seal',[(.804,.05,.055),(.818,.068,.081),(.856,.111,.135),(.925,.155,.159),(.979,.179,.168)],'bellows',40,.8,wall=.006,opening=lambda x,y,z:abs(x)>.052 and z>.845)
    def pelvic(x,y,z,u,v,i,t):
        # Front V narrows faster than the shallow double curve of the seat.
        a=sm((1.05-z)/.22)
        return (x*(1+max(0,-v)*a*.32),y+a*.021*max(0,-v)**2*(1-abs(u))**3,z+.077*a*abs(u)**1.68)
    p.loft('Pelvic bowl',[(.816,.057,.073,-.029),(.836,.095,.109,-.021),(.871,.137,.148,-.015),(.906,.164,.178,-.01),(.961,.189,.184,-.003),(1.013,.21,.183),(1.055,.217,.178),(1.082,.214,.174)],'pewter',56,.90,modify=pelvic,wall=.008,opening=lambda x,y,z:abs(x)>.038 and abs(y)<.132 and z<1.038)
    # The flanks are open at the leg, the central plackart tucks behind the belt.
    for j in (-1,1):
        q=Part(BODY,'Hip cheeks.'+('L' if j<0 else 'R'),'pelvis',j,origin)
        points=[]
        for z,a,b,c in [(.818,.024,.103,.011),(.85,.052,.154,.021),(.90,.09,.182,.027),(.957,.13,.20,.038),(1.01,.183,.199,.071),(1.055,.203,.18,.074)]:
            points.append([(a*t,b-c*t**2.1,z+t**2*(1.053-z)*.26) for t in [0,.15,.3,.46,.61,.75,.87,.94,1.]])
        q.skin('Cheek',points,'iron',(0,-.011,.006),bevel=.0018)
        edge=[row[-1] for row in points]
        q.line('Sloped reveal',edge,[.006,.010,.010,.011,.012,.008],'oxide',12)
        q.line('Lapped hip edge',[(x-.006,y+.004,z+.01) for x,y,z in edge],[.003,.004,.004,.004,.005,.003],'steel')

    # A continuous shallow back, with a pressed central indentation and sloping sides.
    # Rounded posterior cup sweeps into the same diagonal return as the thigh.
    panel=[]
    for z,width,depth,flank in [(.818,.07,.105,.073),(.833,.102,.139,.087),(.853,.131,.165,.094),
              (.893,.156,.19,.103),(.93,.176,.202,.112),(.984,.195,.204,.11),
              (1.024,.201,.195,.107),(1.05,.194,.18,.084)]:
        strip=[]
        for u in np.linspace(-1,1,47):
            y=-depth+flank*(1-sqrt(1-.974*u*u))
            y+=.011*exp(-(u/.114)**2)*sm((1.041-z)/.107)
            strip.append((width*u,y,z+.088*abs(u)**3*sm((1.02-z)/.154)))
        panel.append(strip)
    p.skin('Seat • single pressing',panel,'steel',(0,.012,.008),bevel=.0015)
    # A returned side flange nestles inside the cuisse. Recess the side
    # opposite its upper seat, so the edge cannot wander over the thigh.
    for side,sign in [('R',1),('L',-1)]:
        q=Part(BODY,'Seat.'+side,'pelvis',sign,origin)
        seam=[(.040,-.078,.815),(.079,-.104,.832),(.114,-.129,.862),
              (.146,-.129,.901),(.169,-.118,.939),(.190,-.093,.993),(.211,-.059,1.032)]
        q.skin('Side wall', [[(x-.010,y-.001,z+.008),(x+.002,y,z+.003),(x+.008,y+.015,z-.002),(x,y+.023,z-.002)] for x,y,z in seam],
               'oxide',(-.013,-.004,.003),bevel=.0025)
        q.line('Rolled edge',[(x,y-.002,z+.006) for x,y,z in seam],.004,'pewter',10)
    for side,j in [('R',1),('L',-1)]:
        q=Part(BODY,'Thigh gasket.'+side,'thigh.'+side,j)
        def seal(x,y,z,u,v,i,t):return x-.006,y-.009,z+.088*u-.013*abs(v)
        q.loft('Seat seal',[(-.177,.106,.118),(-.12,.113,.131),(-.071,.113,.143),(-.029,.113,.139),(.043,.107,.126),(.088,.095,.11)],
               'seal',40,modify=seal,wall=.008,mix=('pelvis',lambda x,y,z:sm((z+.139)/.217)))
    panel=[[(w*t,y-.024*t*t,z-.006*abs(t)) for t in [-1,-.7,-.35,0,.35,.7,1]]
       for z,w,y in [(.833,.022,.139),(.876,.049,.187),(.967,.096,.205),(1.002,.083,.208),(1.014,.07,.206)]]
    p.skin('V • center',panel,'pewter',(0,-.009,.002),bevel=.0022)
    p.line('V • ridge',[panel[0][0],panel[1][0],panel[2][0],panel[3][0]]+panel[4]+[panel[3][-1],panel[2][-1],panel[1][-1],panel[0][-1]],
         [.002,.002,.003,.003,.003,.003,.003,.003,.003,.003,.003,.003,.003,.002,.002],'steel')
    for j in (-1,1):
        axis=norm((j*.50,.866,.06));pt=Vector((j*.112,.155,1.028))
        p.disc('Belt • pad',pt,axis,.033,.021,'iron',.004)
        p.hoop('Belt • lock',pt+axis*.011,axis,.016,.025,.008,'steel')
        p.disc('Belt • cap',pt+axis*.013,axis,.017,.009,'pewter')
    p.skin('Lumbar tab',[[(t*w,-y+.016*t*t,z) for t in [-1,-.6,0,.6,1]] for w,y,z in [(.035,.203,1.006),(.058,.198,1.041),(.059,.187,1.075)]],'pewter',(0,.01,0),bevel=.002)
    p.loft('Girdle',[(1.026,.208,.163),(1.046,.223,.181),(1.061,.224,.181),(1.082,.216,.177)],'iron',56,.89,wall=.008)
    p.loft('Girdle • edge',[(1.066,.218,.178),(1.072,.222,.181),(1.081,.221,.178),(1.084,.215,.176)],'steel',56,.89,wall=.008)
    p.loft('Oxhide band',[(1.08,.213,.172),(1.085,.218,.178),(1.111,.217,.177),(1.119,.208,.172)],'leather',56,.89,wall=.008)
    p.loft('Band • return',[(1.11,.214,.176),(1.114,.216,.177),(1.123,.213,.174),(1.126,.21,.17)],'oxide',56,.89,wall=.008)
    mix=('pelvis',lambda x,y,z:sm((1.258-z)/.166))
    lumbar.loft('Abdomen',[(1.063,.204,.175),(1.116,.209,.182),(1.178,.209,.186),(1.249,.211,.189),(1.3,.226,.182)],'seal',48,.89,mix=mix,wall=.006)
    for i in range(5):
        z=1.128+i*.025;w=.21+.003*abs(i-1)
        lumbar.loft('Sunken fold %02d'%i,[(z-.008,w-.003,.184),(z-.004,w,.186),(z+.009,w+.002,.190),(z+.014,w-.003,.186)],'bellows',48,.89,mix=mix,wall=.004)
def breast():
    p=Part(BODY,'Cuirass','torso',origin=origin)
    def bulge(x,y,z,u,v,i,t):
        front=max(v,0.)
        # Pectoral bellies fade out before the upper ramp. A narrow, radiused
        # center swage delineates the pair without a deep central canyon.
        pad=sm((z-1.21)/.102)*sm((1.569-z)/.16)
        ridge=exp(-(u/.063)**2)
        yy=y+front*pad*(.017+.010*exp(-((abs(u)-.41)/.43)**2)-.024*ridge)
        zz=z+.019*front*sm((1.37-z)/.09)+front*(.009*ridge*sm((1.344-z)/.083)-.004*(1-ridge))+.051*abs(u)**3*sm((1.376-z)/.156)
        return x,yy,zz
    p.loft('Pectoral • pressed shell',[(1.213,.205,.166,.008),(1.218,.215,.175,.011),
        (1.223,.222,.18,.012),(1.233,.226,.185,.025),(1.254,.241,.196,.026),
        (1.284,.254,.201,.025),(1.323,.265,.206,.021),(1.36,.271,.208,.016),
        (1.401,.277,.204,.01),(1.452,.28,.199,.008),(1.509,.273,.199,.004),
        (1.553,.259,.195,.003),(1.582,.244,.183),(1.603,.21,.17),(1.617,.168,.147)],
        'olive',80,.895,modify=bulge,wall=.010,opening=lambda x,y,z:abs(x)>.14 and abs(y)<.138 and z>1.302)
    p.loft('Chest • undercut',[(1.201,.212,.174,.007),(1.203,.217,.179,.007),(1.214,.218,.18,.009),(1.223,.22,.18,.011)],'darkolive',64,.9,modify=bulge,wall=.009)
    # Raised collar ring: its front drops below the filter.
    def incline(x,y,z,u,v,i,t):return (x,y,z-.030*v)
    p.loft('Neck socket',[(1.559,.188,.175,.009),(1.612,.19,.165,.015),(1.632,.177,.159,.015),(1.637,.156,.142,.016)],'green',48,.93,modify=incline,wall=.009)
    p.loft('Neck lip',[(1.614,.173,.155,.014),(1.629,.184,.166,.014),(1.641,.178,.161,.014),(1.646,.17,.153,.014),(1.641,.148,.141,.013)],'pale',48,.93,modify=incline,wall=.009)
    p.loft('Inner collar',[(1.619,.15,.132,.014),(1.642,.161,.146,.014),(1.653,.15,.137,.014)],'oxide',40,.93,modify=incline,wall=.009)
    n=Part(BODY,'Collar','neck',origin=origin)
    for i in range(4):
        z=1.64+i*.016
        n.loft('Bellows %02d'%i,[(z-.01,.111,.108,.018),(z-.002,.131,.122,.018),(z+.011,.128,.122,.018),(z+.017,.119,.111,.018)],'bellows',44,mix=('head',lambda x,y,z:sm((z-1.63)/.075)),wall=.005,opening=lambda x,y,z:y>.062)
    for j in [-1,1]:
        p.pin('Gorget',(j*.126,.196,1.535),(j*.49,.74,.45),.012,'silver','iron')
def fan():
    p=Part(BACK,'Backplate','torso',origin=origin)
    # A shallow angled casting. The recess has its own back, rim and individual vanes.
    panels=[]
    for z,w,h in [(1.223,.146,.159),(1.238,.179,.195),(1.257,.194,.215),
                   (1.347,.216,.225),(1.47,.22,.217),(1.549,.208,.201),(1.59,.175,.182)]:
        panels.append([(u*w,-h+.043*u*u+.040*abs(u)**8,z+.021*u*u*sm((1.388-z)/.13))
                       for u in np.linspace(-1,1,41)])
    p.skin('Plenum',panels,'olive',(0,.012,-.004),bevel=.0023)
    o=Vector((0,-.237,1.449));axis=norm((0,-1,.145));right,up,z=basis(axis)
    def at(v):return o+axis*v
    p.disc('Fan • shroud',at(-.027),axis,.155,.035,'darkolive',.008,72)
    p.hoop('Fan • gasket',at(-.011),axis,.104,.155,.020,'oxide',.005,72)
    p.disc('Fan • chamber',at(-.025),axis,.129,.014,'seal',.001,72)
    p.axis('Fan • spun rim',o,axis,[(-.019,.154),(-.004,.156),(.009,.153),(.021,.144),(.025,.137),(.027,.122),(.019,.113),(.012,.111),(-.018,.110)],'steel',n=80,closed=True)
    p.hoop('Fan • inner return',at(.003),axis,.106,.112,.019,'iron',.0012,72)
    p.hoop('Fan • inner lip',at(.026),axis,.120,.124,.008,'silver',.0014,72)
    for i in range(24):
        a=i*tau/24
        def vane(r,k):
            ang=a-.033*(r-.043)/.063+k*.117
            return o+r*(cos(ang)*right+sin(ang)*up)+axis*(.015-k*.026-.003*(r/.11)**2)
        p.skin('Fan • vane %02d'%(i+1),[[vane(r,k) for k in (0,.4,1)] for r in (.035,.049,.076,.111)],'steel',-axis*.004,bevel=.0007)
    p.disc('Fan • spindle',at(-.004),axis,.049,.051,'gunmetal',.004,48)
    p.hoop('Fan • hub ring',at(.017),axis,.030,.0455,.023,'silver',.004,48)
    p.disc('Fan • hub',at(.021),axis,.033,.018,'pewter',.002,40)
    for j in [-1,1]:
        for i in [-1,1]:
            a=norm((j*.15,-1,.22));loc=Vector((j*.135,-.173+i*.028,1.44+i*.129))
            p.disc('Fan • boss',loc-a*.009,a,.042,.055,'green',.009,36)
            p.hoop('Fan • boss washer',loc+a*.019,a,.018,.032,.009,'pewter',.002,28)
            p.pin('Fan • stud',loc+a*.021,a,.014,'steel','darkolive')
def core():
    hips();breast();fan()
