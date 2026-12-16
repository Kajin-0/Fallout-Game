"""Pose a rigid hierarchy from a fixed ground root. All angles in degrees."""
from math import sin,cos,pi,radians,atan2,acos,sqrt
from mathutils import Euler, Vector, Quaternion
import bpy

def turn(a=0,b=0,c=0):
    return Euler(tuple(map(radians,(a,b,c))),'XYZ').to_quaternion()

def pose(parts, action, i, heading):
    root=parts['root']
    def at(j,q,loc=None):
        ob=parts[j]
        ob.rotation_mode='QUATERNION'
        ob.rotation_quaternion=q
        if loc is not None: ob.location=loc
    at('root',turn(0,0,heading))
    twist=tilt=roll=shift=sway=drop=0
    lean=8
    gaze=0
    yaw=0
    step=0
    hit=action=='punch'
    kick=action=='roundhouse'
    if action=='walk':
        step=cos(i*pi/4)
        yaw=step*6
        twist=-step*9
        sway=.028*sin(i*pi/4)
        drop=.018*abs(step)
        lean=7
    elif hit:
        # 10 frames. Load, drive right shoulder forward, transfer back to guard.
        drive=[0,-.19,-.36,.03,.73,1,.86,.40,.1,0][i]
        shift=.17*drive
        drop=.065*max(drive,0)
        yaw=drive*14
        twist=drive*46
        lean=7+19*drive
        roll=-7*drive
    elif kick:
        # 16 exposures. Pivot the planted left boot as the right shin sweeps
        # a lateral arc. The suit turns through the waist before the leg opens.
        t=[0,.07,.18,.38,.63,.85,1,1,.92,.76,.52,.29,.13,.04,0,0][i]
        yaw=[0,-4,-12,-8,8,28,52,67,79,83,72,51,30,13,3,0][i]
        twist=[0,-15,-27,-34,-23,0,31,57,76,91,83,64,38,14,0,0][i]
        shift=.048*t
        sway=-.17*min(1,t*1.65)
        lean=7-22*t
        roll=-22*t
        drop=[.02,.05,.085,.10,.064,.02,0,0,.01,.024,.04,.07,.08,.05,.03,.02][i]
        gaze=twist*.38
    elif action=='guard':
        yaw=-10;twist=-16;lean=8;drop=.035
    elif action=='reel':
        yaw=-5;twist=-14;lean=-15;roll=11;drop=.075;gaze=-18
    elif action=='down':
        drop=.38;shift=.025;lean=42;twist=8;roll=12;gaze=-8
    # Pelvis pitch is independent of the upper body. Solve each planted leg
    # in world space so flexing the knee never changes the segment lengths.
    # Projected belt on the supplied armor is ~39% of the way down.
    # Re-solve the thighs and shins at the new lengths on every exposure.
    upper_leg=.4*1.38
    lower_leg=.395*1.26
    extension=upper_leg+lower_leg-.795
    hip=Vector((sway,shift,.911+extension-drop*(1.44 if action=='down' else 1)))
    spine=turn(0,0,yaw)
    chest=turn(-lean,roll,0) @ turn(0,0,twist)
    at('pelvis',spine,hip)
    at('chest',spine.inverted()@chest,(0,0,.081))
    at('helmet',chest.inverted()@turn(-3-lean*.19,roll*.23,gaze),(0,.042,.676))
    for s in [-1,1]:
        end='R' if s==1 else 'L'
        def setlimb(name,q,loc=None):at(name+end,q,loc)
        start=hip+spine@Vector((s*.179,0,0))
        ankle=Vector((s*.30,.111*s,.145))
        foot=turn(0,0,-s*14)
        pole=Vector((s*.19,1,0))
        if action=='walk':
            j=(i+(4 if s==-1 else 0))%8
            # Frame zero is the heel strike. Stance sweeps back at root speed.
            ankle=Vector((s*.176,[.238,.119,0,-.119,-.238,-.206,-.04,.13][j],
                     [.164,.149,.145,.149,.192,.302,.286,.206][j]))
            foot=turn([8,2,0,-1,-15,-37,-21,3][j],0,-s*6)
        if action=='down':
            ankle=Vector((s*.21,-.36 if s==1 else .27,.20 if s==1 else .145))
            foot=turn(-65 if s==1 else 0,0,-s*7)
        if hit or action=='guard':
            ankle.y=-s*.143
            if hit and s==1:
                ankle.z+=max(0,drive)*.091
                foot=turn(-25*max(0,drive),0,twist*.7-8)
        if kick and s==1:
            bend=[9,5,11,18,47,79,95,104,97,85,72,48,30,17,10,9][i]
            knee=[-21,-30,-56,-97,-116,-77,-39,-9,-19,-56,-88,-95,-78,-44,-29,-21][i]
            sweep=[-11,-19,-46,-65,-62,-39,-15,2,20,39,49,41,23,4,-9,-11][i]
            q=turn(0,0,sweep) @ turn(bend,-5,0) @ turn(0,0,-82*t)
            setlimb('thigh',spine.inverted()@q,(s*.179,0,0))
            setlimb('shin',turn(knee,0,0),(0,0,-upper_leg))
            setlimb('boot',turn(-24*t,0,-5),(0,0,-lower_leg))
        else:
            if kick:
                ankle.x=-.225;ankle.y=.046
                foot=turn(0,0,12+yaw*1.25)
                pole=turn(0,0,yaw*1.25)@Vector((-.14,1,0))
            d=ankle-start
            dist=min(upper_leg+lower_leg-.00001,d.length)
            axis=d.normalized()
            normal=(pole-axis*pole.dot(axis)).normalized()
            along=(dist*dist+upper_leg**2-lower_leg**2)/(2*dist)
            leg=axis*along+normal*sqrt(max(0,upper_leg**2-along**2))
            x=axis.cross(normal).normalized()
            def bone(delta):
                from mathutils import Matrix
                z=-delta.normalized()
                return Matrix((x,z.cross(x),z)).transposed().to_quaternion()
            upper=bone(leg);lower=bone(axis*dist-leg)
            setlimb('thigh',spine.inverted()@upper,(s*.179,0,0))
            setlimb('shin',upper.inverted()@lower,(0,0,-upper_leg))
            setlimb('boot',lower.inverted()@foot,(0,0,-lower_leg))
        # Arm flexion, elevation and horizontal rotation are solved before
        # decoupling the heavy shoulder plate from the humerus.
        lift=-15;flex=28;out=14;cross=0;wrist=0
        if action=='walk':
            lift=-13-26*step*s;flex=21+8*max(0,-step*s);out=10
        elif kick:
            v=min(1,t*2.2)
            lift=-7+v*(50 if s<0 else -35)
            flex=21+v*(72 if s<0 else 30)
            out=11+v*(26 if s<0 else 46)
            cross=s*29*v
        elif hit and s==1:
            lift=[-7,-11,-32,-25,35,75,71,27,0,-7][i]
            flex=[23,54,91,110,53,6,10,73,66,23][i]
            out=11+max(0,drive)*4
            cross=-twist+max(0,drive)*19
        elif hit or action=='guard':
            v=1 if not hit else min(i,9-i,2)/2
            lift=10*v-5;flex=26+v*97;out=10;cross=s*24*v
        elif action=='reel':
            out=42;flex=50;lift=8
        elif action=='down':
            lift=26;flex=39;out=19;cross=s*12
        q=turn(0,0,cross) @ turn(lift,-s*out,0)
        setlimb('arm',q,(s*.354,0,.542))
        setlimb('fore',turn(flex,0,0),(0,0,-.354))
        setlimb('fist',turn(wrist,0,0),(0,0,-.327))
        setlimb('shell',turn(lift*.32,-s*(out-10)*.4,cross*.34),(s*.354,0,.542))
