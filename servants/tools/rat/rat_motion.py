"""Rat in source units, nose +Y. Rigid bone transforms from a single sagittal solve."""
import sys
from pathlib import Path
from math import pi, sin, cos, radians as rad
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'dog'))
from locomotion import point as P, rigid, ramp, apply, norm, angle, bend

BASE=np.diag([-1.,-1.,1.,1.])
BASE[:3,3]=(0,-.4,.231088)
CYCLES=dict(idle=8,walk=5,bite=4,hit=3,fall=6)
STRIDE=dict(walk=.72)
root=P(-.208,.27)
rib=P(.108,.231)
neck=P(.185,.248)
skull=P(.311,.253,.035)
jaw=P(.363,.186,.053)
tail=[P(y,z,x) for y,z,x in [
    (-.345,.30,0),(-.46,.274,0),(-.56,.242,0),(-.66,.208,0),
    (-.76,.18,0),(-.86,.16,.004),(-.96,.147,.009),(-1.06,.137,.009),
    (-1.16,.139,.016),(-1.26,.144,.039),(-1.352,.149,.061)]]
# The scan has staggered feet and one forward wrist. Do not symmetrize its bind pose.
legs={
 'foreR':(.126,[(.133,.215),(.030,.108),(.067,.042),(.206,.016)]),
 'foreL':(-.093,[(.175,.224),(.151,.132),(.208,.047),(.351,.018)]),
 'hindR':(.14,[(-.196,.28),(-.095,.163),(-.239,.108),(-.205,.042),(-.063,.015)]),
 'hindL':(-.15,[(-.225,.286),(-.169,.151),(-.339,.099),(-.309,.047),(-.173,.021)])}
def limbs():
    for name,(x,pts) in legs.items():
        yield name,[P(y,z,x) for y,z in pts]

def bones():
    yield 'hips',None,root,P(-.04,.24)
    yield 'chest','hips',P(-.04,.24),neck
    yield 'neck','chest',neck,skull
    yield 'head','neck',skull,P(.545,.197,.07)
    yield 'jaw','head',jaw,P(.493,.151,.068)
    for j,(a,b) in enumerate(zip(tail,tail[1:])):
        yield 'tail'+str(j),'tail'+str(j-1) if j else 'hips',a,b
    for leg,chain in limbs():
        parent='chest' if leg.startswith('fore') else 'hips'
        for j,(a,b) in enumerate(zip(chain,chain[1:])):
            yield leg+str(j),parent,a,b
            parent=leg+str(j)

def weights(v):
    x,y,z=v.T
    shaft=ramp(-y,.335,.471)*ramp(abs(x),.122,.048)*ramp(z,.165,.221)
    shaft=np.maximum(shaft,ramp(-y,.446,.502))
    rem=shaft
    for j in range(len(tail)-1):
        nxt=shaft*ramp(-y,-tail[j][1]+.046,-tail[j+1][1]+.052) if j<len(tail)-2 else 0
        yield 'tail'+str(j),rem-nxt
        rem=nxt
    w=1-shaft
    face=ramp(y,.202,.327)*ramp(z,.089,.143)
    lower=face*ramp(y,.353,.461)*ramp(z,.206,.154)
    yield 'jaw',lower
    yield 'head',face-lower
    scruff=(1-face)*ramp(y,.125,.276)*ramp(z,.141,.21)
    yield 'neck',scruff
    w=w-face-scruff
    # The belly runs between the right elbow and knee. Keep trunk fur out of
    # both bend zones even where it reaches the height of the carpus.
    sep=np.where(x>0,-.021-.051*ramp(z,.032,.064),.013)
    front=ramp(y,sep-.023,sep+.023)
    outer=ramp(abs(x),.058,.135)
    lateral=ramp(abs(x),.039,.089)
    outboard=ramp(abs(y-sep),.016,.089)
    muscle=w*ramp(z,.151+.158*outer,.072)*lateral*outboard
    muscle=np.where(z<.056,w,muscle)
    left=ramp(-x,.016,.05)*ramp(y,.074,.138)
    right=ramp(x,.059,.088)*ramp(y,-.059,-.026)
    muscle=np.maximum(muscle,w*(left+right)*ramp(z,.135,.085))
    muscle=np.where(z<.041,w,muscle)
    sideR=ramp(x,-.012,.012)
    for name,chain in limbs():
        fore=name.startswith('fore')
        side=sideR
        part=muscle*(side if name.endswith('R') else 1-side)*(front if fore else 1-front)
        low=ramp(z,chain[1][2]+.054,chain[1][2]-.039)
        if name=='foreR': low*=ramp(z-.56*y,.118,.062)
        pad=ramp(z,.077,.039)
        if name=='foreR': pad=np.maximum(pad,ramp(z-.44*y,.107,.056)*ramp(z,.09,.06))
        yield name+'0',part*(1-low)
        if fore:
            yield name+'1',part*low*(1-pad)
            yield name+'2',part*low*pad
        else:
            shin=ramp(z+.22*(y-chain[2][1]),.142,.076)
            yield name+'1',part*low*(1-shin)
            yield name+'2',part*low*shin*(1-pad)
            yield name+'3',part*low*shin*pad
    yield 'chest',(w-muscle)*front
    yield 'hips',(w-muscle)*(1-front)

def solve(clip,i):
    t=2*pi*i/CYCLES[clip]
    walk=clip=='walk'
    roll=0
    surge=0
    look=12*sin(t-.25)-5
    gape=3+2*cos(t)
    arch=.01*sin(t)
    hip=.006*sin(t)
    breast=.009*cos(t)
    tilt=[-4,8,24,17,1,6,13,0][i] if clip=='idle' else 0
    reach=0
    if walk:
        hip=-.008+.011*cos(2*t)
        breast=-.016-.012*cos(2*t+.5)
        tilt=-5-5*sin(2*t)
        look=-5+6*sin(t)
    if clip=='bite':
        hip=[.006,.015,-.016,-.012][i]
        breast=[-.025,-.043,.093,.042][i]
        tilt=[-10,-12,19,11][i]
        surge=[-.022,-.052,.148,.094][i]
        reach=[0,-.024,.091,.061][i]
        gape=[6,16,30,1][i]
        look=-6
    if clip=='hit':
        surge=[.016,-.084,-.046][i]
        hip=[-.006,-.034,-.013][i]
        breast=[.026,.06,-.023][i]
        tilt=[1,25,-8][i]
        look=[-8,17,5][i]
        gape=[4,20,7][i]
    if clip=='fall':
        roll=rad([0,38,96,148,184,156][i])
        surge=[-.026,-.05,-.077,-.09,-.08,-.08][i]
        tilt=[17,25,9,-4,11,14][i]
        look=[6,11,15,24,25,29][i]
        gape=[10,17,13,9,7,6][i]
        breast=[0,0,0,.008,.026,.037][i]
    pitch=np.arctan2(breast-hip,.34)
    m={'hips':rigid(root,root+P(surge*.64+arch,hip),pitch*.47),
       'chest':rigid(rib,rib+P(surge-arch,breast),pitch*.61)}
    m['neck']=rigid(neck,apply(m['chest'],neck),rad(tilt*.61),rad(look*.48))
    m['head']=rigid(skull,apply(m['neck'],skull),rad(tilt),rad(look))
    m['jaw']=m['head']@rigid(jaw,jaw,-rad(gape))
    p=apply(m['hips'],tail[0])
    for j,(a,b) in enumerate(zip(tail,tail[1:])):
        # Set segment orientation in space. Damped wave travels toward the tip.
        target=[.253,.181,.109,.068,.046,.041,.038,.041,.05,.084][j]
        target+=.009+(.012 if walk else .006)*sin(t-.45*j)
        slope=np.degrees(np.arcsin(np.clip((p[2]-target)/norm(b-a),-.88,.88)))
        sweep=(20 if walk else 15)*sin(t-.51*j)
        tr=rigid(a,p,pi+rad(slope)-angle(b-a),rad(sweep))
        m['tail'+str(j)]=tr
        p=apply(tr,b)
    for leg,chain in limbs():
        fore=leg.startswith('fore')
        side=1 if leg.endswith('R') else -1
        a=chain[0]
        origin=apply(m['chest' if fore else 'hips'],a)
        pad=chain[-2]+P(.069,-.033)
        at=pad.copy()
        toe=0
        if walk:
            phase=(i+{'foreR':0,'foreL':3,'hindR':2,'hindL':0}[leg])%5
            at[1]=(.226 if fore else -.19)+[.144,0,-.144,-.069,.064][phase]
            at[2]+=[0,0,0,.045,.037][phase]
            toe=[0,0,0,-17,-9][phase]
        elif fore and clip=='bite':
            at+=P(reach+[0,0,.109,.093][i],[0,0,.125,.071][i])
            toe=[0,0,-36,-23][i]
        elif fore and clip=='hit':
            at+=P(surge,[0,.093,.005][i])
            toe=[0,-27,0][i]
        elif clip=='fall':
            at+=P(surge+(.018 if fore else .009)*i, [0,.048,.089,.105,.086,.10][i]+.019*side)
            toe=-(21 if fore else 15)*min(i,2)
        foot=rigid(pad,at,rad(toe))
        ankle=apply(foot,chain[-2])
        end=ankle
        if fore:
            origin[1]+=np.clip((at[1]-pad[1]-surge)*.44,-.064,.10)
            # The short right radius folds inside the fur. Let the blade glide
            # over the ribs before the elbow pad would enter the floor.
            if leg=='foreR' and clip!='fall':
                origin[2]=max(origin[2],.213+.028*ramp(at[1],.22,.36))
        else:
            slope=np.clip((at[1]+.19)*4+.24,-.95,1.04)
            end=ankle-P(sin(slope),-cos(slope))*norm(chain[3]-chain[2])
        l,h=norm(chain[1]-a),norm(chain[2]-chain[1])
        reachLen=norm(end-origin)
        if reachLen>l+h-.005:
            origin+=(end-origin)*(1-(l+h-.005)/reachLen)
        mid=bend(origin,end,l,h,-1 if fore else 1)
        joints=[origin,mid,end]+([] if fore else [ankle])
        for j,(s,e) in enumerate(zip(joints,joints[1:])):
            m[leg+str(j)]=rigid(chain[j],s,angle(e-s)-angle(chain[j+1]-chain[j]))
        m[leg+str(len(chain)-2)]=foot
    if roll:
        r=np.eye(4)
        r[:3,:3]=[[cos(roll),0,sin(roll)],[0,1,0],[-sin(roll),0,cos(roll)]]
        r[:3,3]=[.07*sin(roll)-.23*sin(roll),0,.23*(1-cos(roll))]
        m={k:r@v for k,v in m.items()}
        # The rump rolls away from the ground but the tail drags on it.
        # Transport the frame around the bend, retaining longitudinal twist
        # at the root and releasing it towards the tip.
        p=apply(m['hips'],tail[0])
        for j,(a,b) in enumerate(zip(tail,tail[1:])):
            yaw=rad([1,11,24,37,44,36,22,8,-13,-37][j]*(1-i/5)-
                    [11,31,53,73,74,56,29,-3,-30,-49][j]*i/5)
            level=[.18,.115,.084,.069,.057,.049,.042,.039,.034,.044][j]
            level+=[0,0,.048,.037,.029,.014][i]
            pitch=np.arcsin(np.clip((p[2]-level)/norm(b-a),-.82,.82))
            tr=rigid(a,p,pi+pitch-angle(b-a),yaw)
            axis=(b-a)/norm(b-a)
            spin=roll*(1-j/10)**2
            x,y,z=axis
            skew=np.array([[0,-z,y],[z,0,-x],[-y,x,0]])
            tr[:3,:3]=tr[:3,:3]@(np.eye(3)+sin(-spin)*skew+(1-cos(spin))*(skew@skew))
            tr[:3,3]=p-tr[:3,:3]@a
            m['tail'+str(j)]=tr
            p=apply(tr,b)
    return m
