"""Overlapping pelvis, ribbed waist, pectoral shell and fan plenum."""
from .form import *
BODY='30  /  Torso and pelvis'
BACK='31  /  Vent assembly'
origin=(0,0,.012)
def hips():
    p=Part(BODY,'Pelvis','pelvis',origin=origin)
    u=Part(BODY,'Lumbar','torso',origin=origin)
    p.loft('Crotch seal',[(.805,.048,.049),(.814,.064,.067),(.855,.098,.095),(.927,.156,.123),(.97,.172,.122)],'bellows',32,.74)
    def pelvic(x,y,z,u,v,i,t):
        # Front V narrows faster than the shallow double curve of the seat.
        a=sm((1.05-z)/.22)
        return (x*(1+max(0,-v)*a*.32),y+a*.021*max(0,-v)**2*(1-abs(u))**3,z+.077*a*abs(u)**1.68)
    p.loft('Pelvic bowl',[(.809,.048,.064,-.029),(.827,.082,.109,-.022),(.858,.111,.138,-.017),(.908,.145,.161,-.01),(.96,.181,.174,-.003),(1.013,.212,.176),(1.056,.226,.174),(1.084,.218,.166)],'pewter',48,.83,modify=pelvic)
    # The flanks are open at the leg, the central plackart tucks behind the belt.
    for j in (-1,1):
        q=Part(BODY,'Hip cheeks.'+('L' if j<0 else 'R'),'pelvis',j,origin)
        points=[]
        for z,a,b,c in [(.818,.024,.081,.011),(.85,.052,.142,.026),(.90,.090,.169,.031),(.957,.130,.184,.044),(1.010,.183,.188,.075),(1.055,.203,.177,.079)]:
            points.append([(a*t,b-c*t**2.1,z+t**2*(1.053-z)*.26) for t in [0,.15,.3,.46,.61,.75,.87,.94,1.]])
        q.skin('Cheek',points,'iron',(0,-.041,.012),bevel=.003)
        edge=[row[-1] for row in points]
        q.line('Sloped reveal',edge,[.006,.010,.010,.011,.012,.008],'oxide',12)
        q.line('Lapped hip edge',[(x-.006,y+.004,z+.01) for x,y,z in edge],[.003,.004,.004,.004,.005,.003],'steel')

    # A continuous shallow back, with a pressed central indentation and sloping sides.
    def seat(x,y,z,u,v,i,t):
        w=sm((z-.856)/.065)*sm((1.061-z)/.06)
        return x,y+.014*w*(1-abs(u))**4+.025*abs(u)**2,z+.086*abs(u)**3*sm((1.015-z)/.164)
    p.loft('Seat • single pressing',[(.815,.048,.038,-.047),(.830,.090,.053,-.066),
        (.853,.117,.062,-.087),(.885,.137,.065,-.11),(.918,.158,.067,-.126),
        (.953,.176,.069,-.135),(.986,.186,.065,-.135),(1.022,.198,.058,-.130),
        (1.045,.199,.05,-.128),(1.054,.181,.05,-.118)],'steel',52,.78,modify=seat)
    # A returned side flange nestles inside the cuisse. Recess the side
    # opposite its upper seat, so the edge cannot wander over the thigh.
    for side,sign in [('R',1),('L',-1)]:
        q=Part(BODY,'Seat.'+side,'pelvis',sign,origin)
        seam=[(.040,-.078,.815),(.079,-.104,.832),(.114,-.129,.862),
              (.146,-.129,.901),(.169,-.118,.939),(.190,-.093,.993),(.211,-.059,1.032)]
        q.skin('Side wall', [[(x-.010,y-.001,z+.008),(x+.002,y,z+.003),(x+.008,y+.015,z-.002),(x,y+.046,z-.002)] for x,y,z in seam],
               'oxide',(-.016,.008,.004),bevel=.0025)
        q.line('Rolled edge',[(x,y-.002,z+.006) for x,y,z in seam],.004,'pewter',10)
    panel=[[(w*t,y-.024*t*t,z-.006*abs(t)) for t in [-1,-.7,-.35,0,.35,.7,1]]
       for z,w,y in [(.833,.022,.132),(.876,.049,.165),(.967,.099,.195),(1.002,.080,.198),(1.014,.070,.196)]]
    p.skin('V • center',panel,'pewter',(0,-.031,.002),bevel=.003)
    p.line('V • ridge',[panel[0][0],panel[1][0],panel[2][0],panel[3][0]]+panel[4]+[panel[3][-1],panel[2][-1],panel[1][-1],panel[0][-1]],
         [.002,.002,.003,.003,.003,.003,.003,.003,.003,.003,.003,.003,.003,.002,.002],'steel')
    for j in (-1,1):
        axis=norm((j*.50,.866,.06));pt=Vector((j*.112,.155,1.028))
        p.disc('Belt • pad',pt,axis,.033,.021,'iron',.004)
        p.hoop('Belt • lock',pt+axis*.011,axis,.016,.025,.008,'steel')
        p.disc('Belt • cap',pt+axis*.013,axis,.017,.009,'pewter')
    p.skin('Lumbar tab',[[(t*w,-y+.016*t*t,z) for t in [-1,-.6,0,.6,1]] for w,y,z in [(.035,.197,1.006),(.058,.196,1.041),(.059,.186,1.075)]],'pewter',(0,.026,0),bevel=.004)
    p.loft('Girdle',[(1.026,.208,.163),(1.046,.223,.181),(1.061,.224,.181),(1.082,.216,.177)],'iron',48,.89)
    p.loft('Girdle • edge',[(1.066,.218,.178),(1.072,.222,.181),(1.081,.221,.178),(1.084,.215,.176)],'steel',48,.89)
    p.loft('Oxhide band',[(1.08,.213,.172),(1.085,.218,.178),(1.111,.217,.177),(1.119,.208,.172)],'leather',48,.89)
    p.loft('Band • return',[(1.11,.214,.176),(1.114,.216,.177),(1.123,.213,.174),(1.126,.21,.17)],'oxide',48,.89)
    mix=('pelvis',lambda x,y,z:sm((1.258-z)/.166))
    u.loft('Abdomen',[(1.063,.189,.15),(1.116,.200,.165),(1.178,.192,.156),(1.249,.196,.161),(1.299,.213,.165)],'seal',40,.89,mix=mix)
    for i in range(5):
        z=1.127+i*.029;w=.205+.003*abs(i-1)
        u.loft('Sunken fold %02d'%i,[(z-.008,w-.006,.161),(z-.004,w,.166),(z+.011,w+.002,.167),(z+.019,w-.004,.163)],'bellows',44,.89,mix=mix)
def breast():
    p=Part(BODY,'Cuirass','torso',origin=origin)
    def bulge(x,y,z,u,v,i,t):
        v1=max(v,0.)
        seam=pow(1-abs(u),14)
        pad=sm((z-1.228)/.088)*sm((1.56-z)/.185)
        return (x,y+v1*(.061*pad*(1-.55*seam)+.008*(1-seam))+.014*(1-v1)*sm((1.315-z)/.126),
                   z+v1*(.026*seam*sm((1.383-z)/.103)-.011*(1-seam))+.062*abs(u)**4*sm((1.36-z)/.119))
    p.loft('Pectoral • pressed shell',[(1.241,.178,.137,.021),(1.244,.202,.159,.024),(1.252,.214,.17,.024),
        (1.267,.232,.177,.022),(1.296,.245,.188,.021),(1.341,.259,.181,.018),(1.391,.269,.189,.014),
        (1.452,.278,.196,.010),(1.535,.268,.198,.004),(1.571,.244,.188),(1.61,.199,.158),(1.626,.158,.126)],'olive',72,.87,modify=bulge)
    p.loft('Chest • undercut',[(1.230,.17,.133,.014),(1.233,.176,.144,.016),(1.244,.199,.156,.017),(1.252,.197,.156,.018)],'darkolive',48,.9,modify=bulge)
    # Raised collar ring: its front drops below the filter.
    def incline(x,y,z,u,v,i,t):return (x,y,z-.030*v)
    p.loft('Neck socket',[(1.559,.188,.175,.009),(1.612,.19,.165,.015),(1.632,.177,.159,.015),(1.637,.156,.142,.016)],'green',48,.93,modify=incline)
    p.loft('Neck lip',[(1.614,.173,.155,.014),(1.629,.184,.166,.014),(1.641,.178,.161,.014),(1.646,.17,.153,.014),(1.641,.148,.141,.013)],'pale',48,.93,modify=incline)
    p.loft('Inner collar',[(1.619,.15,.132,.014),(1.642,.161,.146,.014),(1.653,.15,.137,.014)],'oxide',40,.93,modify=incline)
    n=Part(BODY,'Collar','neck',origin=origin)
    for i in range(4):
        z=1.64+i*.016
        n.loft('Bellows %02d'%i,[(z-.01,.111,.108,.018),(z-.002,.131,.122,.018),(z+.011,.128,.122,.018),(z+.017,.119,.111,.018)],'bellows',36,mix=('head',lambda x,y,z:sm((z-1.63)/.075)))
    for j in [-1,1]:
        p.pin('Gorget',(j*.126,.196,1.535),(j*.49,.74,.45),.012,'silver','iron')
def fan():
    p=Part(BACK,'Backplate','torso',origin=origin)
    # A shallow angled casting. The recess has its own back, rim and individual vanes.
    def housing(x,y,z,u,v,i,t):
        return x,y+.021*abs(u)**2+.19*(z-1.437),z+.028*u*u*sm((1.37-z)/.101)
    p.loft('Plenum',[(1.24,.121,.058,-.085),(1.25,.178,.082,-.093),(1.275,.198,.095,-.100),(1.40,.229,.094,-.112),(1.544,.225,.104,-.117),(1.584,.194,.096,-.112),(1.609,.147,.079,-.098)],'olive',44,.57,modify=housing,bevel=.005)
    o=Vector((0,-.235,1.438));axis=norm((0,-1,.256));right,up,z=basis(axis)
    def at(v):return o+axis*v
    p.disc('Fan • shroud',at(-.043),axis,.155,.064,'darkolive',.008,72)
    p.hoop('Fan • gasket',at(-.011),axis,.104,.155,.020,'oxide',.005,72)
    p.disc('Fan • chamber',at(-.025),axis,.129,.014,'seal',.001,72)
    p.axis('Fan • spun rim',o,axis,[(-.019,.154),(-.004,.156),(.009,.153),(.021,.144),(.025,.137),(.027,.122),(.019,.113),(.012,.111),(-.018,.110)],'steel',n=80,closed=True)
    p.hoop('Fan • inner return',at(.003),axis,.106,.112,.019,'iron',.0012,72)
    p.hoop('Fan • inner lip',at(.026),axis,.120,.124,.008,'silver',.0014,72)
    for i in range(20):
        a=i*tau/20
        def vane(r,k):
            ang=a-.088*(r-.045)/.065+k*.174
            return o+r*(cos(ang)*right+sin(ang)*up)+axis*(.015-k*.026-.003*(r/.11)**2)
        p.skin('Fan • vane %02d'%(i+1),[[vane(r,k) for k in (0,.4,1)] for r in (.038,.055,.085,.109)],'steel',-axis*.004,bevel=.0007)
    p.disc('Fan • spindle',at(-.004),axis,.049,.051,'gunmetal',.004,48)
    p.hoop('Fan • hub ring',at(.017),axis,.030,.0455,.023,'silver',.004,48)
    p.disc('Fan • hub',at(.019),axis,.030,.016,'pewter',.002,40)
    for j in [-1,1]:
        for i in [-1,1]:
            a=norm((j*.15,-1,.22));loc=Vector((j*.135,-.173+i*.028,1.44+i*.129))
            p.disc('Fan • boss',loc-a*.009,a,.042,.055,'green',.009,36)
            p.hoop('Fan • boss washer',loc+a*.019,a,.018,.032,.009,'pewter',.002,28)
            p.pin('Fan • stud',loc+a*.021,a,.014,'steel','darkolive')
def core():
    hips();breast();fan()
