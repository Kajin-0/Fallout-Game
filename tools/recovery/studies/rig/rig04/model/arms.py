"""The two articulated mantles share a drawn arch but have distinct construction.
The raised ribs belong to the wearer's left. The other side is rolled smooth."""
from .form import *
UP='20  /  Shoulder plates'
ARM='21  /  Arms'
HAND='22  /  Gauntlets'
def mantle(s,j):
    p=Part(UP,'Pauldron.'+s,'plate.'+s,j,(0,0,.012))
    rib=(s=='L')
    def arc(u,t,d=0):
        a=t*1.40
        x0=.173+.007*t*t+.014*max(-t,0)
        x1=.506-.071*t*t
        x=lerp(x0,x1,u)
        y=lerp(-.004,-.014,u)+(lerp(.228,.171,u)+d)*sin(a)
        z=lerp(1.741,1.645,u)+.010*sin(pi*u)-(1-cos(a))*lerp(.218,.166,u)
        # Deep cheeks roll up toward the outermost lip.
        z-=(.102*(1-u)**1.36+.012*u)*abs(t)**3
        z+=cos(a)*d
        return (x,y,z)
    us=[0,.022,.064,.13,.21,.3,.41,.55,.67,.8,.90,.96,.99,1.]
    ts=[i/20 for i in range(-20,21)]
    def sheet(name,material,thick,level,urange,trange,bevel=.002):
        p.skin(name,[[arc(u,t,level) for t in trange] for u in urange],material,
              back=lambda i,h,v:Vector(arc(urange[i],trange[h],level-thick))-v,bevel=bevel)
    sheet('Sand-cast lining','oxide',.026,-.010,us,ts,.0023)
    sheet('Arch • lip','oxide' if rib else 'olive',.015,0,us,ts,.003)
    if rib:
        for i in range(9):
            t=-1+2*(i+.5)/9
            tw=2/9*.451
            # Stepped, lapped vanes with bevelled ends.
            curve=[-1,-.97,-.86,-.49,.05,.52,.87,.97,1]
            def hgt(a,u):
                return .0115+.0055*a-.002*abs(a)**4+.0018*(1-u)
            rows=[[arc(u,t+a*tw,hgt(a,u)) for a in curve] for u in us]
            p.skin('Rib %02d'%(i+1),rows,'olive' if i%2==0 else 'green',
                   back=lambda j,k,v:Vector(arc(us[j],t+curve[k]*tw,-.004))-v,bevel=.0013)
    else:
        # Thin highlight follows the profile of the actual return.
        p.line('Outer ogee',[arc(.996,t,-.003) for t in ts],.0037,'pale',10)
    for k in [-1,1]:
        c=Vector((.198 if k>0 else .222,.212 if k>0 else -.212,1.485))
        axis=norm((.25,k,.065))
        # Anchor also forms the lowest corner of the plate.
        # Extend the pressed skirt all the way into the anchor pad.
        end=1. if k>0 else -1.
        flange=[]
        for u in [0,.06,.14,.27,.42,.61,.78,1.]:
            x,y,z=arc(u,end,-.002)
            h=lerp(1.414 if rib or k>0 else 1.434,1.477,u**.73)+.009*sin(pi*u)
            flange.append([(x,y-k*.002,z+.014),(x,y+.002*k,z-.003),(x,y+.002*k,h)])
        p.skin('Arch • lower edge',flange,'olive',(0,-k*.033,.001),bevel=.0024)
        if k<0 and not rib:continue
        p.disc('Pivot • socket',c-axis*.025,axis,.061,.074,'olive',.008,n=44)
        p.disc('Pivot • cast tab',c-axis*.008,axis,.055,.061,'olive',.008,n=44)
        p.hoop('Pivot • dark bed',c+axis*.019,axis,.027,.046,.014,'oxide',.0015,n=44)
        p.hoop('Pivot • bright seat',c+axis*.023,axis,.034,.046,.011,'steel',.0028,n=44)
        p.disc('Pivot • face',c+axis*.025,axis,.028,.016,'pewter',.003,n=36)
def sleeves(s,j):
    a=Part(ARM,'Brachium.'+s,'arm.'+s,j)
    f=Part(ARM,'Vambrace.'+s,'forearm.'+s,j)
    m=('arm.'+s,lambda x,y,z:sm((z+.048)/.115))
    a.sphere('Axilla',(0,.004,-.010),(.124,.114,.118),'bellows',mix=('torso',lambda x,y,z:sm((.020-x)/.145)))
    a.loft('Shoulder cup',[(-.115,.125,.146,-.015,.020),(-.110,.136,.151,-.015,.022),(-.099,.137,.15,-.015,.022),(-.046,.125,.133,-.013,.019),(.009,.096,.108,-.011,.019),(.044,.063,.067,-.01,.016),(.063,.029,.042,-.009,.015)],'olive',36)
    a.loft('Deltoid • turn',[(-.122,.12,.13,-.015,.021),(-.113,.14,.153,-.015,.025),(-.106,.137,.151,-.015,.022)],'darkolive',36)
    a.loft('Inner suit',[(-.309,.076,.068),(-.207,.086,.085),(-.088,.090,.082)],'seal',28)
    def sleeve(x,y,z,u,v,i,t):
        return x,y,z+.027*abs(u)**3*sm((-z-.184)/.092)
    a.loft('Upper sleeve',[(-.298,.079,.081),(-.291,.089,.09),(-.242,.098,.101),(-.216,.108,.112),(-.166,.111,.119),(-.105,.107,.116),(-.073,.091,.091)],
            'steel',24,.80,modify=sleeve,sharp=30)
    a.loft('Return',[(-.302,.079,.079),(-.291,.093,.095),(-.284,.092,.094)],'iron',24,.8,modify=sleeve)
    a.loft('Upper seam',[(-.2,.105,.113),(-.194,.109,.116),(-.188,.107,.115)],'iron',24,.8)
    a.skin('Piston slot',[[(u*.047,y+u*u*.009,z) for u in (-1,-.85,-.45,0,.45,.85,1)] for y,z in [(-.095,-.31),(-.104,-.271),(-.116,-.225),(-.119,-.204)]],
            'oxide',(0,.016,0),bevel=.002)
    a.skin('Piston slide',[[(u*.041,y+u*u*.008,z) for u in (-1,-.81,-.44,0,.44,.81,1)] for y,z in [(-.098,-.31),(-.108,-.271),(-.119,-.225),(-.121,-.213)]],
            'pewter',(0,.017,0),bevel=.002)
    f.sphere('Elbow boot',(0,-.009,0),(.081,.091,.087),'bellows',mix=m)
    f.loft('Inside sleeve',[(-.32,.052,.052),(-.20,.064,.066),(-.06,.076,.076),(.027,.073,.071)],'seal',28)
    # A single stamped block and an independent axle; no coincident cap.
    def block(x,y,z,u,v,i,t):
        return x,y-.011*max(-v,0)**3*(1-abs(u)),z-.017*abs(u)**2*max(0,v)
    f.loft('Elbow • folded back',[(-.094,.046,.053,-.049),(-.086,.063,.066,-.056),
        (-.054,.086,.087,-.062),(-.018,.103,.102,-.066),(.003,.105,.102,-.066),
        (.057,.077,.076,-.060),(.077,.054,.058,-.059),(.08,.047,.055,-.057)],
        'steel',8,.77,rotate=pi/8,bevel=.0035,sharp=24,modify=block)
    for sign in (-1,1):
        axis=(sign,0,0);c=Vector((sign*.082,.005,0))
        f.disc('Elbow bushing',c,axis,.047,.038,'oxide',.007)
        f.hoop('Elbow rim',c+Vector(axis)*.015,axis,.025,.044,.019,'silver',.0033)
        f.disc('Elbow pivot',c+Vector(axis)*.023,axis,.026,.008,'pewter',.002,n=24)
    def cuff(x,y,z,u,v,i,t):
        return x,y,z-.020*v*sm((-z-.179)/.10)-.013*v*sm((z+.17)/.082)
    f.loft('Faceted cuff',[(-.308,.064,.071),(-.301,.071,.077),(-.256,.074,.082,-.003),(-.218,.080,.094,-.006),(-.142,.099,.108,-.014),
       (-.087,.103,.110,-.011),(-.062,.10,.103,-.008),(-.038,.089,.091,-.006),(-.031,.082,.085,-.005)],'olive',12,.87,rotate=pi/12,modify=cuff,sharp=25,bevel=.0023)
    f.loft('Outer cuff rim',[(-.311,.064,.071),(-.303,.073,.080),(-.294,.073,.080),(-.289,.07,.076)],'pale',12,.87,rotate=pi/12,modify=cuff,sharp=25)
    f.loft('Inner cuff rim',[(-.064,.10,.102,-.008),(-.055,.101,.104,-.008),(-.048,.096,.10,-.008)],'green',12,.87,rotate=pi/12,modify=cuff,sharp=25)
def hand(s,j):
    p=Part(HAND,'Gauntlet.'+s,'hand.'+s,j)
    mix=('forearm.'+s,lambda x,y,z:sm((z+.036)/.061))
    p.loft('Wrist seal',[(-.057,.040,.049),(-.028,.045,.052),(.005,.052,.051),(.043,.044,.052)],'oxide',24,.89,mix=mix)
    p.loft('Palm',[(-.116,.026,.053,-.002),(-.094,.038,.060),(-.062,.039,.065),(-.025,.038,.054),(-.010,.037,.048)],'gunmetal',24,.75)
    def cover(x,y,z,u,v,i,t):return (x,y,z+.007*v)
    p.loft('Metacarpal plate',[(-.099,.024,.054,-.005,.018),(-.095,.029,.064,-.005,.022),(-.078,.030,.065,-.003,.022),(-.046,.028,.061,-.002,.020),(-.023,.026,.055,0,.02),(-.018,.022,.046,0,.018)],'green',16,.68,modify=cover,sharp=36,bevel=.002)
    # Four individually bent steel fingers, with open spaces and knuckles.
    for i,y in enumerate([.045,.014,-.017,-.046]):
        size=[1,.99,.94,.82][i];base=-.090-([0,.007,.006,.001][i])
        chain=[(.015,y,base),(.009,y+.001,base-.035*size),(-.012,y+.004,base-.062*size),(-.036,y+.004,base-.072*size)]
        for n,(a,b) in enumerate(zip(chain,chain[1:])):
            a,b=Vector(a),Vector(b);L=(a-b).length
            w=(.0144-.0011*n)*size
            p.sphere('Digit %d • joint %d'%(i+1,n+1),a,w*1.04,'oxide',12,6)
            p.disc('Digit %d • link %d'%(i+1,n+1),(a+b)*.5,b-a,w,L*.917,'gunmetal' if n==0 else 'iron',.0038,n=12,p=.78)
        p.sphere('Finger %d • tip'%(i+1),chain[-1],.010*size,'gunmetal',12,8)
    p.sphere('Thenar',(-.016,.046,-.056),(.026,.021,.033),'iron',16,10)
    for i,(a,b) in enumerate([((-.017,.052,-.057),(-.042,.067,-.079)),((-.042,.067,-.079),(-.057,.067,-.107)),((-.057,.067,-.107),(-.058,.055,-.124))]):
        a,b=Vector(a),Vector(b)
        p.disc('Thumb • link %d'%i,(a+b)*.5,b-a,.019-i*.002,(b-a).length+.009,'pewter' if i==0 else 'gunmetal',.006,n=14,p=.83)
        p.sphere('Thumb • ball %d'%i,b,.016-.002*i,'oxide',14,8)
def arms(s,j):
    mantle(s,j);sleeves(s,j);hand(s,j)
