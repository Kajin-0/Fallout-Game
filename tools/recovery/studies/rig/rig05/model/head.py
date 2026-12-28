"""Crown seam, captured visor, filter stack and corrugated return hoses."""
from .form import *
H='41  /  Helmet'
C='42  /  Respirator'
def dome():
    p=Part(H,'Dome','head',origin=(0,0,.011))
    # Concentric shell terminates before the lens, so the slit can sit
    # behind the bent metal frame without coplanar faces.
    cap=[(1.673,.110,.126,.022),(1.686,.117,.133,.021),(1.71,.118,.133,.024),
        (1.736,.121,.137,.025),(1.757,.123,.142,.026),(1.774,.125,.143,.027),
        (1.791,.124,.142,.028),(1.808,.120,.138,.029),(1.825,.112,.129,.030),
        (1.841,.101,.119,.031),(1.854,.088,.104,.032),(1.864,.073,.087,.033),
        (1.872,.058,.070,.034),(1.878,.041,.052,.035),(1.882,.02,.028,.036),(1.883,.003,.004,.036)]
    p.loft('Spun steel • outer and liner',cap,'steel',64,.977,wall=.008)
    ridge=[(0,y+h,z) for z,w,h,y in cap[4:]]+[(0,y-h,z) for z,w,h,y in cap[::-1]]
    p.line('Center • crimp',ridge,.0038,'gunmetal',12)
    p.line('Center • return',[(-.0024,y,z+.0013) for x,y,z in ridge],.0026,'silver',12)
    p.loft('Neck flange',[(1.671,.110,.122,.024),(1.677,.119,.13,.022),(1.685,.122,.131,.022),(1.69,.119,.13,.023)],'pewter',50,wall=.008)
    p.loft('Underhood',[(1.582,.109,.13,.017),(1.618,.116,.142,.024),(1.654,.119,.148,.019),
        (1.69,.115,.135,.03),(1.721,.112,.133,.029)],'gunmetal',48,.84,wall=.005)
    p.block('Rear latch',(0,-.111,1.698),(.035,.014,.031),'pewter',.006)
    p.pin('Rear latch • screw',(0,-.118,1.699),(0,-1,0),.0065)
    for j in [-1,1]:
        q=Part(H,'Temple.'+('R' if j>0 else 'L'),'head',j,(0,0,.011))
        axis=(1,0,0)
        def ear(x):return (x,.040,1.713)
        q.disc('Receiver',ear(.117),axis,.041,.031,'iron',.0045)
        q.hoop('Socket',ear(.13),axis,.023,.035,.014,'silver',.003)
        q.disc('Cap',ear(.138),axis,.028,.016,'pewter',.003,n=30)
        q.hoop('Seam',ear(.146),axis,.016,.021,.004,'oxide',.0008,n=24)
        q.disc('Plug',ear(.148),axis,.015,.004,'steel',.0012,n=24)
        # The cheek rises around the visor and descends into the intake.
        cheek=[[(.041,.157,1.622),(.072,.135,1.626),(.091,.099,1.645),(.095,.061,1.651)],
               [(.051,.179,1.650),(.093,.152,1.655),(.106,.115,1.661),(.11,.061,1.682)],
               [(.056,.174,1.688),(.093,.144,1.691),(.114,.11,1.70),(.117,.058,1.721)],
               [(.061,.154,1.736),(.086,.133,1.741),(.108,.105,1.744),(.11,.064,1.751)]]
        q.skin('Cheek',cheek,'pewter',(-.014,-.011,0),bevel=.0028)
        for i in range(2):
            q.line('Return vent',[ (.109,.101,1.684-i*.013),(.107,.116,1.681-i*.013),(.098,.136,1.68-i*.013)],.0034,'oxide')
def slit():
    p=Part(H,'Brow','head',origin=(0,0,.011))
    def arc(t,y,z,w=.096):
        return (t*w,y-.048*abs(t)**1.94,z-.012+.013*t*t-.004*cos(t*pi))
    def visor(rows,mat,name):
        p.skin(name,[[arc(i/14,y,z,w) for i in range(-14,15)] for y,z,w in rows],mat,
               (0,-.024,0),bevel=.0018)
    visor([(.173,1.683,.1),(.180,1.69,.105),(.178,1.753,.105),(.17,1.764,.104)],'iron','Socket')
    visor([(.181,1.701,.094),(.182,1.719,.097),(.181,1.743,.097)],'visor','Inset lens')
    visor([(.175,1.689,.100),(.191,1.698,.107),(.193,1.704,.106),(.19,1.707,.102)],'silver','Lower lip')
    visor([(.196,1.733,.108),(.198,1.741,.106),(.188,1.748,.104),(.177,1.762,.102),(.168,1.778,.091)],'steel','Rain flange')
    for j in [-1,1]:
        q=Part(H,'Brow clasp.'+('L' if j<0 else 'R'),'head',j,(0,0,.011))
        q.skin('Clamp',[[arc(t,y,z) for t in [.93,1.,1.09,1.16]] for y,z in [(.186,1.69),(.194,1.696),(.195,1.743),(.184,1.756)]],
              'silver',(-.012,-.013,0),bevel=.002)
        q.line('Inset',[arc(1.042,.195,z) for z in [1.703,1.725,1.745]],.0031,'iron')
    # Small central brow stud and asymmetric sight on the wearer's right.
    p.skin('Keel',[[(i*w,y-.004*(i*i),z) for i in [-1,-.72,0,.72,1]] for w,y,z in [(.019,.192,1.732),(.027,.181,1.755),(.023,.17,1.782),(.011,.163,1.808)]],'pewter',(0,-.021,0),bevel=.002)
    p.disc('Brow • seat',(0,.178,1.785),(0,1,.13),.023,.022,'iron',.003)
    p.hoop('Brow • bezel',(0,.191,1.787),(0,1,.13),.011,.020,.012,'silver',.002)
    p.disc('Brow • glass',(0,.196,1.788),(0,1,.13),.012,.007,'optic')
    p.skin('Sight • saddle',[[(x,y,z) for x,y in ((.034,.166),(.057,.151),(.078,.143),(.089,.123))] for z in (1.782,1.815,1.826)],'iron',(0,-.029,0),bevel=.003)
    p.disc('Sight • tube',(.059,.143,1.822),(0,.994,.11),.028,.069,'pewter',.005)
    p.hoop('Sight • inner',(.059,.178,1.826),(0,.994,.11),.013,.025,.015,'nickel',.003)
    p.disc('Sight • lens',(.059,.18,1.826),(0,.994,.11),.013,.005,'optic')
    p.pin('Sight • lug',(.086,.135,1.820),(1,0,0),.006)
def mask():
    p=Part(C,'Rebreather','head',origin=(0,0,.011))
    p.loft('Intake • back',[(1.545,.043,.031,.168),(1.57,.072,.035,.173),(1.613,.076,.031,.183),(1.644,.067,.024,.187),(1.687,.045,.02,.185),(1.692,.03,.02,.18)],'iron',32,.78)
    p.loft('Intake • shield',[(1.551,.043,.044,.191),(1.568,.06,.052,.19),(1.596,.062,.044,.199),
           (1.644,.055,.038,.201),(1.663,.047,.034,.195),(1.688,.031,.031,.181),(1.698,.017,.027,.169)],'steel',32,.81)
    p.line('Dorsal seam',spline([(0,.198,1.69),(0,.215,1.675),(0,.241,1.64),(0,.243,1.616)]),.004,'iron')
    u=norm((0,1,-.11));o=Vector((0,.239,1.590))
    p.disc('Filter • cavity',o,u,.042,.038,'oxide',.003)
    p.hoop('Filter • bezel',o+u*.014,u,.030,.041,.022,'silver',.003,n=44)
    p.hoop('Filter • inner ring',o+u*.013,u,.024,.032,.015,'iron',.002)
    p.disc('Filter • mesh',o+u*.015,u,.025,.003,'seal',.0005)
    for i in range(-3,4):
        z=i*.006;r=sqrt(.023**2-z*z)
        p.line('Filter • grille',[(-r,.255+.11*z,1.595+z),(r,.255+.11*z,1.595+z)],.0011,'pewter',8)
    for j in [1,-1]:
        q=Part(C,'Intake.'+('R' if j>0 else 'L'),'head',j,(0,0,.011))
        n=norm((.56,.82,.15));l=Vector((.037,.221,1.644))
        q.disc('Valve • rim',l,n,.024,.018,'pewter',.003)
        q.hoop('Valve • cage',l+n*.009,n,.012,.021,.008,'silver',.002)
        q.disc('Valve • inlet',l+n*.011,n,.012,.005,'oxide')
        q.disc('Pipe • ferrule',(.064,.187,1.606),(1,0,0),.032,.043,'iron',.004)
        q.hoop('Pipe • seam',(.076,.187,1.606),(1,0,0),.021,.032,.009,'silver',.002)
        path=spline([(.064,.188,1.604),(.086,.186,1.606),(.111,.16,1.620),(.127,.112,1.616),(.136,.038,1.643),(.132,-.031,1.661),(.107,-.086,1.676),(.061,-.116,1.68),(-.003,-.126,1.68)],6)
        q.line('Return hose',path,.020,'cable',16)
        V=np.asarray(path)
        dist=np.r_[0,np.cumsum(np.linalg.norm(V[1:]-V[:-1],axis=1))]
        def point(t):return Vector([float(np.interp(t,dist,V[:,i])) for i in range(3)])
        for i,t in enumerate(np.arange(.020,dist[-1]-.004,.010)):
            a=point(t);direction=point(t+.004)-point(t-.004)
            q.disc('Return hose • winding %02d'%i,a,direction,.022,.0076,'hose',.0016,n=16)
        q.disc('Pipe • union',(.027,-.125,1.68),(1,.115,0),.024,.058,'pewter',.004,n=28)
        q.hoop('Pipe • cinch',(.051,-.119,1.68),(1,.15,0),.021,.025,.009,'steel',.002,n=24)
def head():
    dome();slit();mask()
