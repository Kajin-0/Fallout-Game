"""Crown seam, captured visor, filter stack and corrugated return hoses."""
from .form import *
H='10  /  Helmet'
C='11  /  Respirator'
def dome():
    p=Part(H,'Dome','head',origin=(0,0,.012))
    # Concentric shell terminates before the lens, so the slit can sit
    # behind the bent metal frame without coplanar faces.
    cap=[(1.685,.101,.110,.027),(1.702,.111,.116,.028),(1.740,.118,.127,.031),
       (1.765,.121,.135,.034),(1.800,.118,.134,.037),(1.826,.110,.126,.039),
       (1.847,.099,.115,.041),(1.865,.084,.099,.043),(1.879,.066,.078,.044),
       (1.889,.043,.052,.046),(1.895,.022,.028,.047),(1.897,.003,.004,.047)]
    p.loft('Rolled steel',cap,'steel',56,.987)
    ridge=[(0,y+h,z) for z,w,h,y in cap[3:]]+[(0,y-h,z) for z,w,h,y in cap[::-1]]
    p.line('Center • seam',ridge,.0039,'gunmetal',12)
    p.line('Center • rolled edge',[(-.0029,y,z) for x,y,z in ridge],.0022,'silver',10)
    p.loft('Neck flange',[(1.681,.100,.109,.027),(1.689,.117,.12,.025),(1.7,.119,.12,.026),(1.705,.113,.12,.026)],'pewter',44)
    p.loft('Underhood',[(1.61,.081,.096,.052),(1.636,.105,.113,.044),(1.67,.112,.12,.035),(1.718,.104,.107,.041)],'gunmetal',36,.79)
    p.block('Rear latch',(0,-.090,1.708),(.040,.016,.042),'pewter',.006)
    p.pin('Rear latch • screw',(0,-.099,1.709),(0,-1,0),.0065)
    for j in [-1,1]:
        q=Part(H,'Temple.'+('R' if j>0 else 'L'),'head',j,(0,0,.012))
        axis=(1,0,0)
        def ear(x):return (x,.038,1.722)
        q.disc('Receiver',ear(.114),axis,.046,.033,'iron',.005)
        q.hoop('Socket',ear(.13),axis,.025,.038,.015,'silver',.003)
        q.disc('Cap',ear(.138),axis,.028,.016,'pewter',.003,n=30)
        q.hoop('Seam',ear(.146),axis,.016,.021,.004,'oxide',.0008,n=24)
        q.disc('Plug',ear(.148),axis,.015,.004,'steel',.0012,n=24)
        # The cheek rises around the visor and descends into the intake.
        cheek=[[(.041,.159,1.634),(.077,.134,1.639),(.091,.096,1.64),(.087,.059,1.653)],
               [(.051,.178,1.654),(.090,.150,1.66),(.107,.109,1.671),(.11,.056,1.689)],
               [(.056,.174,1.688),(.093,.144,1.691),(.114,.11,1.70),(.117,.058,1.721)],
               [(.061,.154,1.736),(.086,.133,1.741),(.108,.105,1.744),(.11,.064,1.751)]]
        q.skin('Cheek',cheek,'pewter',(-.031,-.016,0),bevel=.0045)
        for i in range(2):
            q.line('Return vent',[ (.109,.101,1.684-i*.013),(.107,.116,1.681-i*.013),(.098,.136,1.68-i*.013)],.0034,'oxide')
def slit():
    p=Part(H,'Brow','head',origin=(0,0,.012))
    def arc(t,y,z,w=.096):
        return (t*w,y-.052*abs(t)**1.83,z+.016*t*t)
    def visor(rows,mat,name):
        p.skin(name,[[arc(i/14,y,z,w) for i in range(-14,15)] for y,z,w in rows],mat,
               (0,-.024,0),bevel=.0018)
    visor([(.173,1.683,.1),(.180,1.69,.105),(.178,1.753,.105),(.17,1.764,.104)],'iron','Socket')
    visor([(.184,1.701,.093),(.185,1.719,.096),(.184,1.743,.096)],'visor','Inset lens')
    visor([(.175,1.689,.100),(.191,1.698,.107),(.193,1.704,.106),(.19,1.707,.102)],'silver','Lower lip')
    visor([(.196,1.734,.107),(.197,1.741,.106),(.187,1.745,.102),(.166,1.757,.094)],'steel','Rain flange')
    for j in [-1,1]:
        q=Part(H,'Brow clasp.'+('L' if j<0 else 'R'),'head',j,(0,0,.012))
        q.skin('Clamp',[[arc(t,y,z) for t in [.93,1.,1.09,1.16]] for y,z in [(.186,1.69),(.194,1.696),(.195,1.743),(.184,1.756)]],
              'silver',(-.018,-.02,0),bevel=.002)
        q.line('Inset',[arc(1.042,.195,z) for z in [1.703,1.725,1.745]],.0031,'iron')
    # Small central brow stud and asymmetric sight on the wearer's right.
    p.skin('Keel',[[(i*w,y-.004*(i*i),z) for i in [-1,-.72,0,.72,1]] for w,y,z in [(.024,.196,1.745),(.03,.182,1.766),(.021,.177,1.791),(.013,.171,1.81)]],'pewter',(0,-.021,0),bevel=.002)
    p.disc('Brow • seat',(0,.178,1.785),(0,1,.13),.023,.022,'iron',.003)
    p.hoop('Brow • bezel',(0,.191,1.787),(0,1,.13),.011,.020,.012,'silver',.002)
    p.disc('Brow • glass',(0,.196,1.788),(0,1,.13),.012,.007,'optic')
    p.skin('Sight • saddle',[[(x,y,z) for x,y in ((.031,.164),(.053,.158),(.078,.145),(.088,.124))] for z in (1.782,1.815,1.826)],'iron',(0,-.029,0),bevel=.003)
    p.disc('Sight • tube',(.057,.145,1.832),(0,.994,.11),.028,.069,'pewter',.005)
    p.hoop('Sight • inner',(.057,.18,1.836),(0,.994,.11),.013,.025,.015,'nickel',.003)
    p.disc('Sight • lens',(.057,.182,1.836),(0,.994,.11),.013,.005,'optic')
    p.pin('Sight • lug',(.086,.135,1.830),(1,0,0),.006)
def mask():
    p=Part(C,'Rebreather','head',origin=(0,0,.012))
    p.loft('Intake • back',[(1.561,.041,.041,.156),(1.58,.073,.057,.157),(1.618,.079,.063,.155),(1.653,.065,.066,.153),(1.695,.045,.053,.151),(1.708,.031,.04,.147)],'iron',32,.78)
    p.loft('Intake • shield',[(1.566,.047,.042,.19),(1.578,.061,.052,.19),(1.596,.062,.052,.19),
           (1.644,.055,.056,.184),(1.663,.047,.049,.178),(1.688,.031,.035,.174),(1.698,.017,.027,.169)],'steel',32,.81)
    p.line('Dorsal seam',spline([(0,.198,1.69),(0,.215,1.675),(0,.241,1.64),(0,.243,1.616)]),.004,'iron')
    u=norm((0,1,-.11));o=Vector((0,.237,1.597))
    p.disc('Filter • cavity',o,u,.042,.038,'oxide',.003)
    p.hoop('Filter • bezel',o+u*.014,u,.030,.041,.022,'silver',.003,n=44)
    p.hoop('Filter • inner ring',o+u*.013,u,.024,.032,.015,'iron',.002)
    p.disc('Filter • mesh',o+u*.015,u,.025,.003,'seal',.0005)
    for i in range(-3,4):
        z=i*.006;r=sqrt(.023**2-z*z)
        p.line('Filter • grille',[(-r,.255+.11*z,1.595+z),(r,.255+.11*z,1.595+z)],.0011,'pewter',8)
    for j in [1,-1]:
        q=Part(C,'Intake.'+('R' if j>0 else 'L'),'head',j,(0,0,.012))
        n=norm((.56,.82,.15));l=Vector((.037,.221,1.644))
        q.disc('Valve • rim',l,n,.024,.018,'pewter',.003)
        q.hoop('Valve • cage',l+n*.009,n,.012,.021,.008,'silver',.002)
        q.disc('Valve • inlet',l+n*.011,n,.012,.005,'oxide')
        q.disc('Pipe • ferrule',(.064,.187,1.606),(1,0,0),.032,.043,'iron',.004)
        q.hoop('Pipe • seam',(.076,.187,1.606),(1,0,0),.021,.032,.009,'silver',.002)
        path=spline([(.064,.188,1.604),(.086,.186,1.606),(.111,.16,1.620),(.13,.112,1.634),(.141,.04,1.657),(.135,-.025,1.679),(.11,-.073,1.69),(.061,-.096,1.692),(-.003,-.106,1.692)],6)
        q.line('Return hose',path,.020,'cable',16)
        V=np.asarray(path)
        dist=np.r_[0,np.cumsum(np.linalg.norm(V[1:]-V[:-1],axis=1))]
        def point(t):return Vector([float(np.interp(t,dist,V[:,i])) for i in range(3)])
        for i,t in enumerate(np.arange(.020,dist[-1]-.004,.010)):
            a=point(t);direction=point(t+.004)-point(t-.004)
            q.disc('Return hose • winding %02d'%i,a,direction,.022,.0076,'hose',.0016,n=16)
        q.disc('Pipe • union',(.027,-.104,1.692),(1,.115,0),.024,.058,'pewter',.004,n=28)
        q.hoop('Pipe • cinch',(.051,-.1,1.692),(1,.15,0),.021,.025,.009,'steel',.002,n=24)
def head():
    dome();slit();mask()
