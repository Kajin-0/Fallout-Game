"""Cupped thighs, patellae, rolled greaves and rocker soles. The boots are
closed around the wearer's shoe by a heel counter and a pair of instep guards.
The two tread pads follow the foot and toe bones independently."""
from .form import *
from math import exp
from kinematics import SOLE,BALL,DROP,HEELY,TOEY,THIGH,SHIN
LEG='40  /  Legs and hinges'
BOOT='50  /  Soles and insteps'
def boots(s,j):
    foot=Part(BOOT,'Hindfoot.'+s,'foot.'+s,j)
    toe=Part(BOOT,'Toe.'+s,'toe.'+s,j,foot.origin)
    mix=('toe.'+s,lambda x,y,z:sm((y-.079)/.069))
    def full(row):return row+[(-x,y) for x,y in reversed(row)]
    def tread(p,name,shape,profile,material,tag=None):
        cy=.5*(shape[0][1]+shape[len(shape)//2][1])
        rows=[]
        for z,w,d in profile:
            rows.append([(x*w,cy+(y-cy)*d,z-SOLE) for x,y in shape])
        p.rings(name,rows,material,tag=tag,sharp=43)
    # Shallow radiused heel. Longer chamfered toe, with the contact flat
    # set back from the rolled leading edge.
    back=full([(.048,-.138),(.067,-.131),(.085,-.115),(.094,-.097),(.1,-.075),(.102,-.02),
              (.096,.027),(.098,.069),(.104,.102),(.104,.111)])
    front=full([(.105,.114),(.109,.125),(.114,.161),(.117,.206),(.113,.249),
        (.104,.276),(.087,.292),(.061,.306),(.043,.309)])
    for p,shape in [(foot,back),(toe,front)]:
        tread(p,'Welt',shape,[(.006,.971,.972),(.011,1,1),(.026,1,1),(.033,.982,.985)],'darkolive','welt')
        tread(p,'Folded strip',shape,[(.028,.994,.993),(.031,1.004,1.001),(.036,.982,.997)],'green')
    for p,start,end,r,w,n in [(foot,HEELY,BALL-.002,.088,.098,8),(toe,BALL+.002,TOEY,.106,.095,6)]:
        for i in range(n):
            ya=lerp(start,end,i/n);yb=lerp(start,end,(i+1)/n)-(.0021 if i<n-1 else 0)
            half=lerp(r,w,i/n)
            if i==0 and p==foot or i==n-1 and p==toe:half*=.77
            shape=full([(.75*half,ya),(half,ya+.003),(half,yb-.004),(.8*half,yb)])
            g=.004 if p==foot and 4<=i<=5 else 0
            tread(p,'Pad %02d'%i,shape,[(g,.958,1),(.003+g,.997,1),(.016,1,1)],'seal','tread')
    foot.loft('Heel pressing',[(-.096,.091,.113,-.011),(-.081,.096,.12,-.009),(-.056,.097,.121,-.007),
              (-.029,.092,.112),(.006,.088,.114,-.01),(.061,.083,.107,-.01)],'green',40,.89,wall=.01,opening=lambda x,y,z:y>.051)
    foot.loft('Tendon seal',[(-.04,.074,.093),(.017,.082,.094),(.065,.081,.083),(.117,.07,.074)],'bellows',32,
          mix=('shin.'+s,lambda x,y,z:sm((z+.018)/.103)),wall=.006)
    def instep(p,name,stations,material,**kw):
        rows=[]
        for y,w,h in stations:
            row=[]
            for i in range(25):
                a=pi*i/24;u,v=oval(a,.57)
                row.append((w*u*(1-.048*v),y,-SOLE+.03+(h-.03)*v))
            rows.append(row)
        p.skin(name,rows,material,back=lambda l,k,q: Vector((-.007*cos(pi*k/24),-.002,-.007*sin(pi*k/24))),sharp=36,**kw)
    instep(foot,'Flexing instep',[(.034,.089,.207),(.092,.103,.177),(.151,.106,.122),(.215,.099,.099),(.253,.081,.088)],'oxide',mix=mix)
    instep(foot,'Instep plate',[(.013,.089,.216),(.037,.099,.213),(.067,.104,.198),(.101,.106,.174),
       (.142,.11,.149),(.171,.109,.134),(.177,.107,.128)],'steel',bevel=.0019)
    instep(foot,'Instep return',[(.168,.110,.137),(.171,.111,.136),(.178,.11,.130),(.181,.107,.126)],'pewter')
    instep(toe,'Toe • rocker',[(.117,.105,.123),(.153,.109,.118),(.182,.112,.113),(.205,.112,.108),
          (.24,.111,.106),(.264,.106,.101),(.284,.095,.093),(.298,.074,.085),
          (.305,.052,.076),(.306,.046,.064),(.307,.044,.035)],'olive')
    for sign in [-1,1]:
        axis=(sign,0,0)
        at=lambda x:(sign*x,-.012,-.002)
        foot.disc('Ankle • housing',at(.095),axis,.058,.044,'darkolive',.005)
        foot.disc('Ankle • bushing',at(.118),axis,.045,.017,'oxide',.0036)
        foot.hoop('Ankle • collar',at(.125),axis,.032,.051,.023,'steel',.004)
        foot.disc('Ankle • pivot',at(.127),axis,.029,.014,'pewter',.0026,tag='ankle')
def legs(s,j):
    thigh=Part(LEG,'Cuissard.'+s,'thigh.'+s,j)
    shin=Part(LEG,'Greave.'+s,'shin.'+s,j)
    flex=Part(LEG,'Knee gaiter.'+s,'shin.'+s,j)
    mix=('thigh.'+s,lambda x,y,z:sm((z+.103)/.208))
    def trumpet(x,y,z,u,v,i,t):
        h=sm((z+.235)/.239);k=sm((-z-.26)/.144)
        ridge=exp(-((u+.012)/.115)**2)*max(0,v)
        # A controlled crease on the face. Scallop the trailing end to leave
        # room behind the knee at maximum swing.
        return (x+.004-.014*h,y-.005+.012*ridge-.009*max(0,-v)*k,
              z+h*(.112*u-.032*max(v,0)-.023*abs(v))+.047*k*abs(v)**2.4+.008*k*max(0,-v))
    thigh.loft('Cuisse • fluted wall',[(-.434,.093,.108,-.001),(-.424,.104,.115),(-.408,.108,.119),
        (-.368,.115,.129),(-.31,.124,.142),(-.252,.131,.154,-.002),
        (-.194,.133,.159,-.002),(-.142,.132,.159,-.002),(-.086,.129,.151,-.002),
        (-.032,.126,.134),(.006,.126,.139),(.017,.117,.128)],
        'steel',52,.951,modify=trumpet,wall=.010)
    thigh.loft('Recess',[(-.011,.126,.128),(.007,.128,.13),(.021,.127,.13),(.031,.119,.121)],'oxide',48,.95,modify=trumpet,wall=.009)
    thigh.loft('Hip • flange',[(.006,.131,.141),(.011,.135,.144),(.025,.133,.144),(.032,.126,.137)],'silver',48,.95,modify=trumpet,wall=.009)
    thigh.loft('Distal reveal',[(-.45,.091,.108),(-.438,.102,.114),(-.425,.103,.117),(-.414,.1,.113)],'oxide',44,modify=trumpet,wall=.007)
    thigh.loft('Rolled brow',[(-.425,.104,.114),(-.418,.113,.123),(-.397,.114,.125),(-.393,.108,.12)],'silver',48,modify=trumpet,wall=.008)
    # The soft part changes shape. Both rim and axle retain independent stock.
    flex.loft('Seal',[(-.134,.092,.097),(-.082,.095,.098),(-.011,.097,.1),(.055,.098,.102),(.116,.094,.099)],'seal',32,mix=mix,wall=.005)
    for i in range(6):
        z=.066-.026*i
        flex.loft('Fold %02d'%i,[(z-.014,.09,.092),(z-.005,.098,.099),(z+.006,.098,.098),(z+.014,.09,.092)],'bellows',36,mix=mix,wall=.004)
    for sign in [-1,1]:
        axis=(sign,0,0);at=lambda x:(sign*x,.015,-.021)
        shin.disc('Hinge • seat',at(.094),axis,.061,.032,'oxide',.005)
        shin.disc('Hinge • shroud',at(.109),axis,.056,.024,'pewter',.0037)
        shin.hoop('Hinge • rim',at(.12),axis,.035,.051,.017,'silver',.003)
        shin.disc('Hinge • bore',at(.122),axis,.033,.013,'gunmetal',.002)
        shin.disc('Hinge • axle',at(.127),axis,.027,.01,'iron',.002,tag='lateral knee')
    def calf(x,y,z,u,v,i,t):
        top=sm((z+.206)/.148);bottom=sm((-z-.301)/.136)
        ridge=exp(-((u-.04)/.121)**2)*max(v,0)
        peak=.021*(1-abs(u))*v
        return (x+.001,y+.021*ridge+.014*bottom-.011*sm((-v-.56)/.25)*top,
            z+top*(.056*abs(u)**3-.037*max(-v,0)-.024*max(v,0))+
              bottom*(-.027*abs(u)**3+.056*max(v,0)-.031*max(-v,0))+.45*peak*sm((z+.36)/.143))
    def shape(rows,mat,name,wall):
        shin.loft(name,rows,mat,32,.886,modify=calf,sharp=27,wall=wall)
    # Short flare at the gastrocnemius, a gentle S taper and recurve above
    # the sliding instep. The faceted part is confined to a raised front ridge.
    shape([(-.449,.118,.142),(-.441,.121,.144),(-.423,.117,.137,-.001),
           (-.395,.111,.123,-.002),(-.358,.108,.118,-.002),(-.331,.107,.117,-.003),
           (-.303,.11,.121,-.006),(-.272,.115,.131,-.011),(-.243,.122,.143,-.014),
           (-.211,.131,.154,-.014),(-.194,.135,.158,-.016),(-.179,.136,.157,-.017),
           (-.173,.134,.154,-.016),(-.126,.117,.128,-.01),
           (-.091,.109,.112,-.003),(-.068,.105,.109),(-.06,.102,.105)],'olive','Flared calf',.010)
    shape([(-.451,.116,.141),(-.447,.122,.145),(-.438,.122,.145),(-.435,.119,.143)],'darkolive','Instep lip',.006)
    shape([(-.078,.108,.113),(-.073,.11,.115),(-.065,.109,.112),(-.061,.104,.107)],'pewter','Greave • top',.006)
    for sign in [-1,1]:
        rows=[[(sign*x,y,z) for x,y,z in row] for row in [
          [(.056,.100,-.016),(.079,.082,-.002),(.099,.04,.022),(.097,-.014,.022)],
          [(.062,.111,-.067),(.088,.083,-.051),(.108,.035,-.023),(.103,-.016,-.022)],
          [(.055,.079,-.127),(.086,.052,-.114),(.097,.026,-.083),(.095,-.024,-.064)]]]
        shin.skin('Knee • bridge',rows,'iron',(-sign*.012,.002,0),bevel=.0026)
    center=(0,.101,-.061);axis=(0,1,.12)
    shin.axis('Patella • seal',center,axis,[(-.028,.079),(-.012,.092),(.008,.084),(.014,.073)],'oxide',40,scale=1.13,p=.88)
    shin.axis('Patella • shield',center,axis,[(-.007,.08),(.004,.083),(.014,.078),(.048,.053),(.053,.047)],'steel',44,scale=1.08,p=.90)
    shin.axis('Patella • facet',center,axis,[(.052,.047),(.055,.045),(.056,.04)],'pewter',40,scale=1.10,p=.87,tag='front knee')
    boots(s,j)
