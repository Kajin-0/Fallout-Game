"""Track metacarpals through the swing of the stock.
Knuckles remain a palm length from the cuff, including through the catch.
"""
from controls22 import frame,update,mag,angle,mix,unit,rot,hands,np,turn,RPOLE,swivel

def knuckle_frame(normal,radial,kind,n):
    # Choose the longitudinal wrist axis first. Rotate about this axis
    # to put the thumb toward the radial side of the knuckle row.
    y=unit(np.array(normal))
    z=hands.plane(np.array(radial,dtype='d'),y)
    mat=np.array([np.cross(y,z),y,z]).T
    return mat@rot(-np.rad2deg(hands.spec(n,1,kind)[2]))
def set_wrist(q,x,k,o,target,radial,spin=None,slide=True):
    p,D=frame(x)
    basis=knuckle_frame(np.subtract(target,o),radial,k,q.name)
    aim=p+D@np.multiply(o,.001)
    pole=RPOLE if spin is not None else x.p[6]-x.p[5]
    gap=update(q,x,5,aim,pole,D@basis,k,spin or 0.)
    if gap>.00001 and slide:
        p+=x.p[7]-aim
def carry(q,b):
    for clip in ('Walk','Run'):
        for x in b['huntingRifle/'+clip]:
            p,D=frame(x)
            y=1000*((x.socket(q.name,5)-p)@D)[1]
            set_wrist(q,x,'over+',[43,y-38,187],[40,y,111],[.015,1.,.44])
    for j in range(8):
        s=b['huntingRifle/Stop'+str(j)]
        set_wrist(q,s[0],'catch',[39,6,180],[40,52,111],[.1,1.,.52],-26)
        set_wrist(q,s[1],'catch',[35,-2,175],[40,52,111],[.02,1.,.58],-57,False)
        set_wrist(q,s[2],'saddle',[-6,-61,203],[19,-8,151],[-.32,.92,.53],-29,False)
    for k in ['Raise','RaiseHigh']:
        x=b['huntingRifle/'+k][1]
        set_wrist(q,x,'saddle',[42,-56,196],[34,2,133],[-.53,.8,.55],-46,False)
def rail(scale,Y,origin,F,kind):
    # Metacarpal arc and shortening of the fourth/fifth fingers.
    # Y is the site of support on the rail, independent of the wrist.
    index=float(kind=='catch')
    if kind.startswith('over:'):index=np.clip((float(kind[5:])-.1)/.46,0.,1.)
    v=np.array([40,Y,111.])
    aim=unit(v-origin)
    s=hands.plane(np.array([.04,1.,.42+index*.06]),aim)
    out=[]
    for f in range(4):
        r=(1.5-f)*22.*scale
        point=v+s*r
        a=np.linspace(0.,1.,8)
        z=point[2]+np.array([0,-11,-22,-33,-43,-51,-57,-60])*(1.09-.056*f)
        p=np.stack([[40,39,38,37,34,30,24,14],
                   point[1]+a*(10.-2*f),z],axis=1)
        p[:,0]+=s[0]*r*(1.-a)-2*(1.5-f)*a
        p[-2:,0]+=[1.,3.8] if f>=2 else [0,0]
        out.append(p)
    thumb=np.array([[33,-8,155],[24,5,161],[10,19,166],[-6,26,167],[-21,28,161],[-31,29,151],[-36,29,138]],'d')
    out.append(thumb+[0,Y,0])
    return out
def saddle(pts,origin):
    # Slide forward and down on raising, open the thenar web during release.
    a=np.clip((origin[0]-3.)/38,0,1)
    b=np.clip((origin[2]-170.)/30,0,1)
    for i,p in enumerate(pts[:4]):
        s=np.linspace(0.,1.,8)
        p[:,0]+=a*(16-12*s)-b*(1.-s)*2
        p[:,1]+=a*(10.-8*s)
        p[:,2]-=a*(18.-3*s)
    thumb=pts[-1]
    t=np.linspace(0,1,len(thumb))
    thumb[:,0]+=(1-t)**1.7*(43*b+26*a)
    thumb[:,2]+=(1-t)*(36*b-10*a)
    thumb[:,1]-=(1-t)*(17*b-8*a)
    return pts

def regrasp(s,kind,o,F,t,guides):
    # Roll over the corner of the action. Keep the interdigital web and
    # thumb on opposite sides until the underside is supporting the rifle.
    smooth=np.sin(t*np.pi)
    if kind=='turn':
        g=rail(s,50.8,np.array([35,-2,175]),F,'catch')
        h=guides(np.array([-6.,-61.,203.]))
    else:
        from pads22 import triggerfinger
        g=guides(np.array([42.,-56.,196.]))
        h=triggerfinger('stock-',s,F)
    pts=[]
    for j,(a,b) in enumerate(zip(g,h)):
        path=mix(a,b,t)
        if kind=='turn':
            path+=smooth*np.array([4 if j<4 else -5,1,7])
        else:
            # Free the fingertips before reaching below the receiver.
            x=np.linspace(0,1,len(path))
            if j==4:path+=smooth*np.array([-1.,-39.,19.])
            else:
                path[:,0]+=smooth*(13.+22*x)
                path[:,1]+=smooth*12*x
        pts.append(path)
    # The knuckle row follows the palm carried by the rig. Allow the
    # fingertips to conform to the weapon separately.
    c=np.mean([p[0] for p in pts[:4]],axis=0)
    d=(o+F[:,1]*79.*s-c)*min(1.,smooth*1.47)
    for p in pts[:4]:p+=np.linspace(1.,.13,len(p))[:,None]*d
    return pts

def reach(q,b):
    # The support hand starts moving before the stock arrives.
    for phase in range(8):
        seq=b['huntingRifle/Stop'+str(phase)]
        walk=b['huntingRifle/Walk'][phase]
        z=seq[0]
        u=unit(z.p[11]-z.p[10])
        D=z.d[11].copy()
        a=walk.p[11];c=seq[1].p[11]
        desired=.23*z.p[11]+.77*(.54*a+.46*c)
        lead=np.clip((.135-a[1])/.378,0,1)
        desired+=np.array([-.052-.102*lead,.027+.045*lead,.011+.020*lead])*q.scale
        hint=np.array([-.51,-.87,-.72])
        update(q,z,9,desired,hint)
        z.d[11]=turn(walk.d[11],seq[1].d[11],.4-.17*lead)
        from controls22 import clampWrist
        clampWrist(z,9,23)
