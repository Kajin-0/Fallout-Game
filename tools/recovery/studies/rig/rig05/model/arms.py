"""Returned shoulder arches, arm cylinders and articulated elbow armor."""
from .form import *

UP='20  /  Shoulder plates'
ARM='21  /  Arms'
HAND='22  /  Gauntlets'
def mantle(s,j):
    p=Part(UP,'Pauldron.'+s,'plate.'+s,j,(0,0,.023))
    rib=s=='L'
    def arc(u,t,offset=0.):
        # Flared outer opening. Roll up at the rear of the unobstructed right
        # plate. The leading rim dives to the mounting disc at the breast.
        a=t*1.39
        base=.17+.013*t*t+.013*max(-t,0)
        x=lerp(base,.519-.081*t*t-.007*t,u)
        y=lerp(-.008,-.021,u)+sin(a)*(lerp(.238,.179,u)+offset)
        drop=lerp(.221,.159,u)
        z=lerp(1.734,1.663,u)+.0105*sin(u*pi)
        z-=(1-cos(a))*drop+(.085*(1-u)**1.45+.032*u)*abs(t)**3
        return (x,y,z+cos(a)*offset)
    us=[0,.014,.038,.084,.15,.24,.35,.49,.62,.73,.82,.89,.945,.978,.99,1.]
    ts=[i/23 for i in range(-23,24)]
    def sheet(name,mat,thick,level,xs,ys,bevel):
        p.skin(name,[[arc(u,t,level) for t in ys] for u in xs],mat,
           back=lambda i,h,v:Vector(arc(xs[i],ys[h],level-thick))-v,bevel=bevel,tag='shoulder wall')
    sheet('Folded liner','oxide',.015,-.009,us,ts,.0019)
    sheet('Roll','oxide' if rib else 'olive',.013,.0015,us,ts,.0022)
    if rib:
        # Separate lapped castings over the liner. Variable radius at their
        # ends keeps the shallow pitch legible in the profile.
        n=8
        for i in range(n):
            t=-1+2*(i+.5)/n;w=.945/n
            grid=[-1,-.992,-.92,-.46,.14,.6,.945,.99,1.]
            level=lambda v,u:.010+.005*v-.0018*abs(v)**4+.0021*(1-u)
            p.skin('Lame %02d'%(i+1),[[arc(u,t+a*w,level(a,u)) for a in grid] for u in us],
               'olive' if i%2==0 else 'green',back=lambda h,k,v:Vector(arc(us[h],t+grid[k]*w,-.004))-v,bevel=.00115)
    else:
        p.line('Wired edge',[arc(.996,t,-.006) for t in ts],.0045,'pale',12)
    for k in [-1,1]:
        # Both cheeks are contiguous with the arch. Rear casting sweeps to
        # a shallow point on the smooth side.
        flank=[]
        for u in us:
            x,y,z=arc(u,k,-.002)
            v=.03*abs(k-1)*float(not rib)
            h=lerp(1.414+v,1.485,u**.88)+.011*sin(pi*u)-.009*sm((u-.86)/.14)
            flank.append([(x,y-k*.002,z+.019),(x,y+.001*k,z-.001),(x-.008*(1-u),y+.004*k,h+.008),(x-.009*(1-u),y+.003*k,h)])
        p.skin('Saddle • cheek',flank,'olive',(0,-k*.022,.003),bevel=.002)
        if k<0 and not rib:continue
        c=Vector((.187 if k>0 else .214,.209 if k>0 else -.218,1.512 if k>0 else 1.494));axis=norm((.21,k,.037))
        p.disc('Anchor • casting',c-axis*.019,axis,.056,.064,'olive',.006,n=44)
        p.hoop('Anchor • annulus',c+axis*.009,axis,.036,.049,.016,'green',.0024,n=44)
        p.hoop('Anchor • inner seat',c+axis*.016,axis,.026,.038,.009,'oxide',.002,n=40)
        p.disc('Anchor • boss',c+axis*.018,axis,.028,.013,'pewter',.004,n=40,tag='port')
def sleeves(s,j):
    a=Part(ARM,'Upper arm.'+s,'arm.'+s,j)
    f=Part(ARM,'Vambrace.'+s,'forearm.'+s,j)
    m=('arm.'+s,lambda x,y,z:sm((z+.048)/.114))
    # Deltoid bell rises around the actual human shoulder. A vertical return
    # is on the inside. Outer skirt turns out toward the lower edge.
    a.loft('Axillary boot',[(-.178,.085,.089),(-.11,.108,.114),(-.03,.118,.125),(.033,.109,.123),(.080,.085,.09)],'bellows',36,wall=.008,opening=lambda x,y,z:x<-.05,
       mix=('torso',lambda x,y,z:sm((.025-x)/.151)))
    def sweep(x,y,z,u,v,i,t):
        return x+.045,y+.012,z+.045*u*sm((.027-z)/.132)+.021
    a.loft('Rotator shell',[(-.151,.131,.141,.001,.018),(-.145,.14,.149,.001,.018),
        (-.127,.138,.146,.001,.018),(-.103,.127,.139,.003,.022),(-.076,.113,.132,.005,.026),
        (-.045,.097,.115,.006,.027),(-.01,.087,.096,.007,.028),(.043,.073,.081,.01,.024),
        (.075,.058,.059,.01,.02)],'olive',48,.966,modify=sweep,wall=.010,opening=lambda x,y,z:x<.009 and z>-.173)
    a.loft('Rotator rim',[(-.155,.136,.146,.001,.018),(-.152,.143,.151,.001,.018),(-.141,.14,.15,.001,.018)],'darkolive',48,.97,modify=sweep,wall=.007,opening=lambda x,y,z:x<-.028)
    a.loft('Compression sleeve',[(-.293,.076,.072),(-.212,.092,.102),(-.075,.098,.106)],'seal',32,wall=.004,opening=lambda x,y,z:x<-.052 and z>-.212)
    def flute(x,y,z,u,v,i,t):
        return x+.012,y+.006,z+.034*abs(u)**2.4*sm((-z-.193)/.086)
    a.loft('Brachial plate',[(-.290,.087,.091),(-.284,.093,.095),(-.267,.1,.103),(-.223,.105,.112),
            (-.176,.11,.117),(-.137,.109,.118),(-.085,.095,.11)],'steel',32,.90,modify=flute,sharp=38,wall=.009,opening=lambda x,y,z:x<-.036 and z>-.201)
    a.loft('Return',[(-.296,.084,.088),(-.292,.095,.099),(-.282,.098,.102)],'iron',32,.9,modify=flute,wall=.009)
    a.loft('Engaged shoulder seam',[(-.18,.109,.117),(-.177,.113,.121),(-.167,.113,.121),(-.164,.11,.117)],'iron',36,.90,modify=flute,wall=.006)
    # Recess on the long axis.
    def tongue(name,rows,material):
        a.skin(name,[[(.013+u*w,y+.015*u*u,z+.006*u*u) for u in [-1,-.94,-.86,-.45,0,.45,.86,.94,1]]
                 for w,y,z in rows],material,(0,.009,0),bevel=.0024)
    tongue('Slideway',[(.057,-.092,-.286),(.057,-.116,-.221),(.057,-.121,-.174),(.047,-.12,-.16)],'oxide')
    tongue('Sliding plate',[(.048,-.093,-.283),(.05,-.119,-.223),(.049,-.126,-.178),(.043,-.123,-.172)],'pewter')
    f.loft('Elbow boot',[(-.095,.087,.081),(-.023,.091,.092),(.036,.084,.088),(.088,.081,.083)],'seal',36,mix=m,wall=.006)
    f.loft('Inner sleeve',[(-.307,.054,.065),(-.22,.062,.066),(-.065,.084,.084),(.022,.083,.079)],'seal',28,wall=.006)
    # A bent polygonal rear shroud wraps the lower half of the hinge.
    shroud=[]
    for z,w,h,off in [(-.092,.061,.051,-.043),(-.071,.089,.072,-.043),(-.014,.102,.095,-.041),
                      (.012,.112,.096,-.043),(.052,.087,.076,-.043),(.066,.072,.069,-.041)]:
        strip=[]
        for a in [-1,-.83,-.45,.45,.83,1]:
            strip.append((.014+a*w,off-h*(1-abs(a)**3.14),z-.009*abs(a)))
        shroud.append(strip)
    f.skin('Elbow • back',shroud,'steel',(0,.014,0),bevel=.0030,sharp=17)
    f.loft('Elbow • backing',[(-.096,.08,.086,-.009,.012),(-.067,.096,.102,-.012,.01),(-.021,.102,.122,-.01,.012),
        (.025,.104,.11,-.009,.01),(.055,.092,.098,-.007,.009)],'iron',16,.83,rotate=pi/16,wall=.006,opening=lambda x,y,z:x<-.050 and z>-.024)
    for sign in [-1,1]:
        rail=[]
        for strip in shroud:
            x,y,z=strip[0 if sign<0 else -1]
            rail.append([(x,y-.003,z),(x+.002*sign,y+.017,z),(.011+sign*.097,.007,.88*z)])
        f.skin('Elbow • side return',rail, 'iron',(-sign*.012,0,0),bevel=.002)
    for sign in (-1,1):
        axis=Vector((sign,0,0));c=Vector((sign*.096+.006,.009,-.025))
        f.disc('Bushing',c,axis,.044,.034,'oxide',.006)
        f.hoop('Elbow rim',c+axis*.017,axis,.026,.044,.014,'silver',.0027)
        f.disc('Elbow hub',c+axis*.017,axis,.026,.011,'pewter',.003,n=28,tag='elbow')
    def cuff(x,y,z,u,v,i,t):
        return x+.004,y,z-.008*v-.022*v*sm((z+.191)/.10)-.008*v*sm((-z-.215)/.10)
    f.loft('Folded cuff',[(-.316,.062,.071),(-.309,.069,.076),(-.283,.07,.078,-.002),
        (-.20,.084,.091,-.004),(-.135,.096,.107,-.005),(-.104,.1,.111,-.005),
        (-.062,.104,.108,-.003),(-.038,.1,.101,-.004),(-.033,.092,.097,-.003)],
        'olive',12,.89,rotate=pi/12,modify=cuff,sharp=23,bevel=.0017,wall=.008)
    f.loft('Wrist • outer rim',[(-.318,.067,.073),(-.314,.07,.079),(-.306,.071,.078),(-.303,.069,.076)],'pale',12,.89,rotate=pi/12,modify=cuff,sharp=23,wall=.006)
    f.loft('Inner return',[(-.059,.106,.109,-.005),(-.054,.108,.111,-.005),(-.045,.105,.107,-.004),(-.04,.099,.102,-.004)],'green',12,.89,rotate=pi/12,modify=cuff,sharp=23,wall=.006)
def gauntlet(s,j,source):
    p=Part(HAND,'Glove.'+s,'hand.'+s,j)
    g=np.load(source/('glove'+s+'.npz'))
    p.poly('Fitted lining',g['v'],g['q'].tolist(),'gunmetal',smooth=True,sharp=78,tag='hand cavity')
    p.skin('Metacarpal • back', [[(x+.009-.014*u*u,y*u,z+.009*u) for u in [-1,-.87,-.58,0,.58,.87,1]] for z,x,y in [
        (-.115,.025,.045),(-.105,.032,.051),(-.081,.039,.057),(-.055,.041,.059),
        (-.029,.039,.056),(-.021,.033,.051)]],'green',(-.005,0,0),bevel=.0018,sharp=34)
    p.loft('Knit cuff',[(-.049,.047,.062,.003),(-.032,.05,.066,.002),(-.005,.051,.064),(.02,.052,.066)],'seal',32,.81,wall=.005,
           mix=('forearm.'+s,lambda x,y,z:sm((z+.04)/.066)))
    for i,off in enumerate([.041,.014,-.012,-.034]):
        p.block('Knuckle %d'%i,(.031,off,-.093+.007*(i==3)),(.013,.022,.024),'iron',.0032)
def arms(s,j,source):
    mantle(s,j);sleeves(s,j);gauntlet(s,j,source)
