"""Nested leg plates and split walking boots. Positive Y is forward.
The tread flats, rather than a bounding box, determine support height."""
from .form import *
from kinematics import SOLE, BALL, DROP, HEELY, TOEY
LEG='40  /  Legs and hinges'
BOOT='50  /  Soles and insteps'
def boots(s,j):
    foot=Part(BOOT,'Hindfoot.'+s,'foot.'+s,j)
    toe=Part(BOOT,'Toe.'+s,'toe.'+s,j,foot.origin)
    mix=('toe.'+s,lambda x,y,z:sm((y-.109)/.077))
    def footprint(part,name,points,heights,mat,tag=None):
        cy=(min(p[1] for p in points)+max(p[1] for p in points))/2
        rows=[[(x*w,cy+(y-cy)*d,h-SOLE) for x,y in points] for h,w,d in heights]
        part.rings(name,rows,mat,sharp=34,tag=tag)
    def full(right):return right+[(-x,y) for x,y in reversed(right)]
    rear=full([(.056,-.124),(.081,-.113),(.096,-.087),(.100,-.042),(.094,.037),(.098,.100),(.108,.139),(.108,.149)])
    nose=full([(.108,.151),(.113,.173),(.117,.230),(.112,.260),(.083,.286),(.050,.296)])
    for piece,pts in [(foot,rear),(toe,nose)]:
        footprint(piece,'Sole • welt',pts,[(.007,.963,.98),(.012,1,1),(.031,1,1),(.035,.969,.982)],'darkolive','welt')
        footprint(piece,'Sole • feather',pts,[(.030,.997,.995),(.033,1.006,1.002),(.037,.986,.993)],'green')
    # Slight front recess at the joint leaves a closed pad visible through flexion.
    for piece,start,end,width0,width1,n in [(foot,HEELY,.148,.088,.103,9),(toe,.152,TOEY,.11,.099,5)]:
        for i in range(n):
            a=start+(end-start)*i/n
            b=start+(end-start)*(i+1)/n-(.0022 if i<n-1 else 0.)
            r=lerp(width0,width1,i/n)
            if (piece is foot and i==0) or (piece is toe and i==n-1):r*=.79
            if piece is foot and 4<=i<6:r*=.946
            groove=.005 if (piece is foot and i in (4,5)) else 0.
            pts=full([(.77*r,a),(.98*r,a+.003),(r,b-.004),(.84*r,b)])
            footprint(piece,'Sole • lug %02d'%(i+1),pts,[(groove,.963,1.),(.002+groove,.993,1.),(.015,1.,1.)],'seal','tread')
    foot.loft('Heel counter',[(-.098,.084,.112,-.006),(-.084,.095,.121,-.006),(-.050,.094,.119,-.004),(-.023,.085,.095),(.026,.079,.082),(.056,.062,.059)],'green',32,.83,bevel=.002)
    foot.loft('Tendon',[(-.050,.075,.099),(.016,.087,.086),(.069,.074,.078),(.103,.067,.067)],'bellows',28,
              mix=('shin.'+s,lambda x,y,z:sm((z+.028)/.112)))
    def instep(part,name,stations,mat,**kw):
        rows=[]
        for y,w,h in stations:
            row=[]
            for i in range(24):
                a=tau*i/24;u,v=oval(a,.48)
                z=.030+(h-.030)*(.5+.5*v)
                row.append((u*w*(1-.123*(v+1)/2),y,z-SOLE))
            rows.append(row)
        part.rings(name,rows,mat,sharp=39,**kw)
    instep(foot,'Flex • gaiter',[(.059,.091,.115),(.123,.102,.116),(.154,.106,.112),(.188,.107,.100),(.232,.099,.085)],'oxide',mix=mix)
    instep(foot,'Instep • slope',[(-.012,.081,.136),(.021,.093,.152),(.054,.103,.168),(.105,.105,.157),(.143,.108,.135),(.146,.107,.126)],'steel')
    instep(foot,'Instep • return',[(.136,.108,.141),(.143,.109,.135),(.148,.105,.124)],'steel')
    instep(toe,'Toe guard',[(.153,.109,.122),(.159,.111,.125),(.193,.113,.12),(.227,.113,.116),(.256,.108,.11),(.281,.087,.101),(.292,.061,.095),(.294,.046,.086)],'olive')
    foot.skin('Bridge • instep',[[(w*t,y,z-.018*abs(t)**2.4) for t in (-1,-.85,-.5,0,.5,.85,1)] for w,y,z in
              [(.089,.043,.053),(.095,.078,.048),(.099,.112,.039),(.10,.142,.017),(.1,.146,.011)]],
              'steel',(0,0,-.021),bevel=.003)
    # Hinged circular cover seated on chamfered ankle cheek.
    for sign in [-1,1]:
        axis=(sign,0,0)
        def at(x):return (sign*x,0,0)
        foot.disc('Ankle • housing',at(.090),axis,.059,.061,'darkolive',bevel=.007)
        foot.hoop('Ankle • seal',at(.120),axis,.030,.052,.014,'oxide',bevel=.002)
        foot.hoop('Ankle • outer collar',at(.126),axis,.031,.05,.023,'steel',bevel=.004)
        foot.disc('Ankle • pivot',at(.127),axis,.031,.014,'pewter',bevel=.003)
def legs(s,j):
    thigh=Part(LEG,'Cuissard.'+s,'thigh.'+s,j)
    shin=Part(LEG,'Greave.'+s,'shin.'+s,j)
    soft=Part(LEG,'Knee seal.'+s,'shin.'+s,j)
    mix=('thigh.'+s,lambda x,y,z:sm((z+.086-.14*y)/.177))
    # A recessed hip cup and shaped long cuisse. The inner and outer edges
    # terminate at different heights, preserving the diagonal pelvic cut.
    thigh.sphere('Hip gasket',(.006,.006,.006),(.120,.13,.121),'bellows',mix=('pelvis',lambda x,y,z:sm((z+.065)/.109)))
    def cuisse(x,y,z,u,v,i,t):
        top=sm((z+.161)/.166)
        lower=sm((-z-.305)/.087)
        front=max(0.,v)
        ridge=(1-abs(u))**7*front**2
        return (x+.018*top,y+.012*ridge-.005*(1-u*u)*max(0.,-v),z+top*(.098*u-.029*abs(v))-.023*lower+.035*lower*front**2)
    thigh.loft('Long shell',[(-.396,.096,.103),(-.385,.103,.111),(-.335,.115,.129),(-.251,.131,.157,-.002),(-.185,.139,.16,-.002),(-.124,.138,.16),(-.075,.129,.14),(-.018,.123,.127),(.008,.122,.123),(.012,.114,.119)],'steel',40,.94,modify=cuisse)
    thigh.loft('Hip reveal',[(-.006,.124,.127),(.01,.127,.128),(.024,.124,.125),(.031,.117,.119),(.030,.110,.112)],'oxide',36,.94,modify=cuisse)
    thigh.loft('Hip • rolled flange',[(.001,.124,.127),(.006,.128,.131),(.019,.127,.131),(.025,.123,.127)],'silver',40,.94,modify=cuisse)
    thigh.loft('Distal reveal',[(-.423,.086,.095),(-.409,.102,.106),(-.386,.101,.112),(-.379,.098,.109)],'oxide',36,modify=cuisse)
    thigh.loft('Distal • knee brow',[(-.410,.098,.111),(-.406,.111,.122),(-.371,.113,.124),(-.365,.109,.116)],'silver',40,modify=cuisse)
    thigh.loft('Knee brow • leading edge',[(-.412,.106,.11),(-.405,.112,.123),(-.402,.112,.123),(-.399,.110,.119)],'nickel',40,modify=cuisse)
    # Layers on the back collapse around the real hinge. Side disks cover the pivot.
    soft.loft('Knee boot',[(-.134,.084,.08),(-.092,.092,.089),(-.024,.094,.092),(.048,.091,.093),(.124,.087,.090)],'seal',28,mix=mix)
    for i in range(6):
        z=.073-.027*i
        soft.loft('Accordion %02d'%i,[(z-.012,.09,.090),(z-.004,.098,.100),(z+.006,.098,.100),(z+.014,.09,.09)],'bellows',28,mix=mix)
    for sign in [1,-1]:
        axis=(sign,0,0)
        def at(x):return (sign*x,.016,-.023)
        shin.disc('Hinge • inner',at(.093),axis,.064,.036,'oxide',.006)
        shin.disc('Hinge • shroud',at(.108),axis,.059,.026,'pewter',.004)
        shin.hoop('Hinge • rim',at(.119),axis,.036,.0545,.018,'silver',.003)
        shin.disc('Hinge • bore',at(.122),axis,.034,.013,'gunmetal',.002)
        shin.disc('Hinge • axle',at(.127),axis,.028,.009,'iron',.002)
    # Faceted taper over calf. Two tightly spaced rings define the lower
    # break. The back is deeper, the front edge forms a burnished ridge.
    def calf(x,y,z,u,v,i,t):
        top=sm((z+.144)/.093)
        bottom=sm((-z-.288)/.145)
        return (x,y+.014*(1-abs(u))**8*max(0,v)+.010*bottom,z+top*(.045*abs(u)-.036*max(-v,0))+
                bottom*(-.032*abs(u)**3+.055*max(v,0)-.050*max(-v,0)))
    def shape(rings,mat,name):
        shin.loft(name,rings,mat,16,.76,modify=calf,sharp=25,bevel=.0023)
    shape([(-.441,.119,.143,.000),(-.432,.122,.147,.000),(-.399,.112,.130,.001),
           (-.350,.105,.119,.002),(-.311,.106,.118,.002),(-.272,.116,.125,-.004),
           (-.219,.137,.163,-.026),(-.212,.139,.164,-.026),(-.207,.138,.162,-.026),
           (-.111,.116,.118,-.005),(-.087,.107,.110),(-.060,.104,.109),(-.055,.098,.099)],'olive','Calf • folded shell')
    shape([(-.45,.116,.143),(-.441,.123,.149),(-.436,.123,.149),(-.429,.120,.144)],'darkolive','Instep • folded lip')
    shape([(-.084,.109,.111),(-.080,.111,.114),(-.067,.11,.112),(-.063,.105,.110)],'pewter','Greave • upper cuff')
    # Kneecup seated in a dark bezel. Side straps run up to the actual hinge.
    for sign in [1,-1]:
        points=[[(sign*x,y,z) for x,y,z in row] for row in [
          [(.056,.1,-.023),(.073,.089,-.017),(.099,.032,.026),(.098,-.016,.026)],
          [(.06,.106,-.074),(.09,.081,-.065),(.113,.031,-.041),(.106,-.014,-.040)],
          [(.05,.086,-.132),(.085,.064,-.102),(.10,.025,-.072),(.099,-.014,-.070)]]]
        shin.skin('Knee • cheek',points,'iron',(-sign*.018,-.006,0),bevel=.004)
    center=(0,.091,-.058);axis=(0,1,.11)
    shin.axis('Patella • seal',center,axis,[(-.043,.078),(-.012,.092),(.012,.083),(.020,.070)],'oxide',32,scale=1.10,p=.80)
    shin.axis('Patella • shield',center,axis,[(-.015,.081),(.001,.084),(.013,.079),(.048,.056),(.055,.048)],'steel',32,scale=1.1,p=.82)
    shin.axis('Patella • forward facet',center,axis,[(.048,.056),(.055,.049),(.057,.045)],'pewter',32,scale=1.10,p=.82)
    boots(s,j)
