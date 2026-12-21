"""Bind and solve the collared dog. Coordinates in source units, +Y cranial, +Z up."""
import numpy as np
from math import radians, sin, cos, pi, atan2

A = np.array
CYCLES = dict(idle=8, walk=8, run=8)
STRIDE = dict(walk=1.76, run=3.52)
BASE = np.diag([-1., -1., 1., 1.])
BASE[:3,3] = (0, .045, .53035)


def point(y,z,x=0):
    return A([x,y,z],float)


def rigid(p,q,a=0,yaw=0):
    c,s = cos(a),sin(a)
    u,v = cos(yaw),sin(yaw)
    m = np.eye(4)
    m[:3,:3] = [[u,-v*c,v*s],[v,u*c,-u*s],[0,s,c]]
    m[:3,3] = q-m[:3,:3]@p
    return m


def apply(m,p):
    return m[:3,:3]@p+m[:3,3]


def angle(p):
    return atan2(p[2],p[1])


def norm(p):
    return np.linalg.norm(p)


def bend(a,b,l,h,sign):
    # Two-link planar IK. The olecranon trails, the stifle leads.
    u = b-a
    d = norm(u)
    u /= d
    k = (l*l-h*h+d*d)/(2*d)
    return a+k*u+sign*np.sqrt(max(0,l*l-k*k))*point(-u[2],u[1])


def ramp(v,a,b):
    t = np.clip((v-a)/(b-a),0.,1.)
    return t*t*(3-2*t)


def limbs():
    for side,sign in [('R',1),('L',-1)]:
        for end,chain in [('fore',[(.417,.732),(.245,.458),(.356,.089),(.547,.042)]),
                          ('hind',[(-.367,.765),(-.312,.432),(-.56,.266),(-.561,.089),(-.396,.035)])]:
            yield end+side, [point(y,z,sign*.105) for y,z in chain]


TAIL = [point(y,z) for y,z in [(-.478,.804),(-.565,.736),(-.618,.604),(-.65,.463),
                               (-.672,.337),(-.728,.259),(-.804,.21),(-.90,.184)]]
ROOT = point(-.325,.72)
CHEST = point(.305,.742)
NECK = point(.465,.751)
SKULL = point(.687,.738)


def bones():
    yield 'pelvis',None,ROOT,point(-.025,.742)
    yield 'thorax','pelvis',point(-.025,.742),NECK
    yield 'neck','thorax',NECK,SKULL
    yield 'head','neck',SKULL,point(.958,.572)
    for j,(a,b) in enumerate(zip(TAIL,TAIL[1:])):
        yield 'tail'+str(j),'tail'+str(j-1) if j else 'pelvis',a,b
    for leg,chain in limbs():
        parent = 'pelvis'
        if leg.startswith('fore'):
            parent = 'blade'+leg[-1]
            yield parent,'thorax',point(.26,.918,chain[0][0]),chain[0]
        for j,(a,b) in enumerate(zip(chain,chain[1:])):
            name = leg+str(j)
            yield name,parent,a,b
            parent = name


def weights(v):
    """Separate the low hanging tail from both hocks and feather the muscle insertions."""
    x,y,z = v.T
    ax = abs(x)
    border = np.interp(z,[.24,.29,.35,.48,.54,.68,.795],[.66,.616,.567,.531,.527,.545,.565])
    spread = .012+.057*ramp(z,.505,.695)
    tail = ramp(-y,border-spread,border+spread)*ramp(ax,.075,.056)*ramp(z,.837,.703)
    station = np.zeros(len(v))
    # Arc coordinate from nearest point on the sagittal centreline.
    best = np.full(len(v),10.)
    for j,(a,b) in enumerate(zip(TAIL,TAIL[1:])):
        d = b-a
        t = np.clip(((y-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1)
        err = (y-a[1]-t*d[1])**2+(z-a[2]-t*d[2])**2
        station = np.where(err<best,j+t,station)
        best = np.minimum(best,err)
    left = tail
    for j in range(len(TAIL)-1):
        right = tail*ramp(station,j+.38,j+1.62) if j<len(TAIL)-2 else 0
        yield 'tail'+str(j),left-right
        left = right
    torso = 1-tail
    head = ramp(y,.59,.666)*ramp(z,.22,.39)
    neck = np.maximum(head,ramp(y,.385,.574)*ramp(z,.45,.555))
    yield 'head',torso*head
    yield 'neck',torso*(neck-head)
    torso = torso*(1-neck)
    front = ramp(y,-.216,.182)
    for leg,chain in limbs():
        fore = leg.startswith('fore')
        extent = (.565 if fore else .609)+.182*ramp(ax,.035,.157)
        insert = ramp(y,.069,.234) if fore else ramp(y,-.10,-.295)
        w = torso*ramp(x*(1 if leg[-1]=='R' else -1),-.025,.025)*insert*ramp(z,extent+.091,extent-.124)
        # Paw and lower leg do not share their weight with the belly or muzzle.
        low = (z<.442) & (y*(1 if fore else -1)>0) & (x*(1 if leg[-1]=='R' else -1)>0)
        w = np.where(z<.442, np.where(low,torso,0), w)
        # Scapula glides along the upper rib cage.
        if fore:
            blade = w*ramp(z,.54,.79)
            yield 'blade'+leg[-1],blade
            w = w-blade
        elbow = ramp(z,.552,.369) if fore else ramp(z+.36*(y+.312),.571,.304)
        ankle = ramp(z,.143,.065)
        yield leg+'0',w*(1-elbow)
        if fore:
            yield leg+'1',w*(elbow-ankle)
            yield leg+'2',w*ankle
        else:
            hock = elbow*ramp(z+.17*(y+.56),.314,.209)
            yield leg+'1',w*(elbow-hock)
            yield leg+'2',w*hock*(1-ankle)
            yield leg+'3',w*hock*ankle
        if fore:
            if leg[-1]=='R': total = w+blade
            else: total += w+blade
        else: total += w
    rest = np.maximum(0,torso-total)
    yield 'thorax',rest*front
    yield 'pelvis',rest*(1-front)


# Paw tracks from the lateral studies. Each key is pad centre Y, clearance,
# and toe pitch. Adjacent planted centres retreat by exactly stride / 8.
WALK_F = [(.823,.164,-32),(.943,.097,-12),(.736,0,0),(.516,0,0),(.296,0,0),(.076,0,0),
          (.013,.097,-55),(.457,.205,-61)]
WALK_H = [(-.741,0,0),(-.846,.037,-57),(-.916,.103,-49),(-.742,.161,-37),(-.353,.118,-18),
          (-.081,0,0),(-.301,0,0),(-.521,0,0)]
RUN = {
 'foreR':[(.927,.273,-27),(1.06,.233,1),(1.025,.108,-8),(.79,0,0),(.35,0,0),(-.09,0,0),(.208,.135,-94),(.55,.233,-70)],
 'foreL':[(.88,.358,-11),(.86,.055,-6),(.42,0,0),(-.02,0,0),(-.097,.111,-75),(.253,.183,-108),(.524,.201,-81),(.795,.30,-30)],
 'hindR':[(-1.035,.142,-49),(-1.105,.247,-63),(-.886,.25,-57),(-.747,.222,-59),(-.446,.141,-39),
          (-.334,.132,-29),(-.111,0,0),(-.551,0,0)],
 'hindL':[(-.766,0,0),(-1.13,.225,-64),(-1.087,.287,-60),(-.902,.271,-61),(-.617,.193,-45),
          (-.114,.17,-40),(.114,0,0),(-.326,0,0)]
}


def solve(clip,i):
    t = i*pi/4
    walk,run = clip=='walk',clip=='run'
    m = {}
    if run:
        hip = [.025,.014,-.018,-.035,-.039,-.064,-.082,-.03][i]
        shoulder = [.087,.006,-.075,-.081,-.068,-.060,-.037,.053][i]
        tilt = [21,9,-2,-8,-8,1,12,20][i]
        arch = [-5,0,3,5,9,13,13,4][i]
        curl = [0,3,7,11,16,24,32,24][i]
        tail = [0,0,-5,-10,-12,3,24,23][i]
    elif walk:
        hip = -.04-.016*cos(2*t+.8)
        shoulder = -.039-.016*cos(2*t-1)
        tilt = -4-5*cos(2*t+.35)
        arch = -2*cos(t)**2
        curl = 36-18*sin(t)
        tail = 43-10*sin(t-.4)
    else:
        hip = .003*sin(t)
        shoulder = .007*sin(t+.4)
        tilt = 2+3*sin(t-.2)
        arch = 0
        curl = 39+13*sin(t)
        tail = 53+6*sin(t+.7)
    pitch = atan2(shoulder-hip,.63)
    compact = .0027*arch
    m['pelvis'] = rigid(ROOT,ROOT+point(compact,hip),pitch+radians(arch))
    m['thorax'] = rigid(CHEST,CHEST+point(-compact,shoulder),pitch-radians(arch))
    m['neck'] = rigid(NECK,apply(m['thorax'],NECK),radians(tilt*.72))
    glance = 3*sin(t) if walk else 1.8*sin(t+.6) if run else 11*sin(t-.5)
    m['head'] = rigid(SKULL,apply(m['neck'],SKULL),radians(tilt),radians(glance))
    tip = apply(m['pelvis'],TAIL[0])
    for j,(a,b) in enumerate(zip(TAIL,TAIL[1:])):
        if run:
            slope = tail+[-8,1,12,11,6,-8,-16][j]+(18 if i in [3,4,5] else 5)*cos(.69*j)
        else:
            slope = tail+[1,21,33,29,5,-29,-55][j] - (curl-35)*j/5
        swing = (6 if run else 15 if walk else 24)*sin(t-.37*j)
        tr = rigid(a,tip,radians(180+slope)-angle(b-a),radians(swing))
        m['tail'+str(j)] = tr
        tip = apply(tr,b)
    for leg,chain in limbs():
        fore = leg.startswith('fore')
        a = chain[0]
        front = 'thorax' if fore else 'pelvis'
        origin = apply(m[front],a)
        if not (walk or run):
            # All four pads remain planted as the chest expands.
            py,lift,toe = (.454 if fore else -.463),0,0
        elif walk:
            py,lift,toe = (WALK_F if fore else WALK_H)[(i+(4 if leg[-1]=='L' else 0))%8]
        else:
            py,lift,toe = RUN[leg][i]
        toe = radians(toe)
        # Rotate the foot around the metacarpal pad. Allow for toe roll at lift-off.
        pad = chain[-2]+point(.098,-.053)
        pivot = point(py,lift+.036*cos(toe)+.091*abs(sin(toe)),pad[0])
        foot = rigid(pad,pivot,toe)
        ankle = apply(foot,chain[-2])
        end = ankle
        if fore:
            origin[1] += np.clip(.28*(py-.454),-.134,.134)
        else:
            slope = np.clip((py+.463)*1.13,-.95,1.01)
            end = ankle-point(sin(slope),-cos(slope))*norm(chain[3]-chain[2])
        l,h = norm(chain[1]-a),norm(chain[2]-chain[1])
        reach = norm(end-origin)
        if reach>l+h-.004:
            origin += (end-origin)*(1-(l+h-.004)/reach)
        if fore:
            blade = point(.26,.918,a[0])
            top = apply(m['thorax'],blade)
            m['blade'+leg[-1]] = rigid(a,origin,angle(origin-top)-angle(a-blade))
        middle = bend(origin,end,l,h,-1 if fore else 1)
        joints = [origin,middle,end]+([] if fore else [ankle])
        for j,(start,finish) in enumerate(zip(joints,joints[1:])):
            m[leg+str(j)] = rigid(chain[j],start,angle(finish-start)-angle(chain[j+1]-chain[j]))
        m[leg+str(len(chain)-2)] = foot
    return m
