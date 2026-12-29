"""Native action controls for sheet 104/5 and defensive strips of 115.
Run outside the source tree with the verified private animal masters.
"""
import json
import time
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from native_reactions import Body as Canine, placement
from gecko_motion import Body as Lizard, rot, toward, unit
from gecko import Gecko
from city_study import camera, save_views
from rigid_source import transform


# Forward and vertical travel in metres. Tucked forepaws stay above the
# contact plane through the snap. The supplied rear feet keep their purchase.
# drive, sink, spine, neck, tail, reach, fore lift, lower jaw
BITE = [
    (-.041,-.067,-8,-10,-2,0,0,0),
    (-.063,-.103,-11,-12,-4,0,0,0),
    (.011,-.082,5,24,-7,.036,.147,11),
    (.047,-.061,7,21,-8,.068,.176,14),
    (.082,-.043,4,17,-8,.11,.183,12),
    (.11,-.04,1,14,-7,.122,.167,1),
    (.082,-.045,3,15,-7,.109,.152,7),
    (.046,-.051,2,11,-6,.085,.123,8),
    (.012,-.056,1,4,-5,.061,.092,4),
    (0,0,0,0,0,0,0,0),
    (0,0,0,0,0,0,0,0),
]


def bite(dog, index):
    dog.reset()
    dy,dz,spine,neck,tail,reach,lift,opening=BITE[index]
    if index>=9:
        dog.locked=list(dog.native.feet)
    else:
        dog.m[:,:3,3]+=[0,dy,dz]
        dog.turn('thorax',[spine,0,0])
        dog.turn('neck',[neck,0,0])
        for j in range(7):
            dog.turn('tail'+str(j),[tail*(1-j/10),0,0])
        for side,s in [('R',1),('L',-1)]:
            dog.plant('hind'+side+'0','hind'+side+'1','hind'+side+'2',
                      np.array([s*.13,1.,0]))
            dog.plant('fore'+side+'0','fore'+side+'1','fore'+side+'2',
                      np.array([s*.12,-1.,0]),
                      [s*.009,reach*(1+.09*s),lift*(1-.09*s)] if lift else None)
    full,check=dog.sample(dog.m)
    # Local lower mandible channel on the render copy alone. Leave the
    # skull, collar, native rig and all pre-existing takes untouched.
    x,y,z=dog.native.world.T
    ramp=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
    weight=ramp((y-.791)/.066)*ramp((.645-.81*(y-.8)-z)/.036)
    supported=weight>0
    assert np.all(dog.native.keep[supported])
    hinge=placement(np.array([0,.791,.652]),rot(-opening))
    head=dog.m[dog.names.index('head')]
    if opening:
        aimed=transform(dog.native.world[supported],head@hinge)
        full[supported]+=weight[supported,None]*(aimed-full[supported])
    check.update(jaw=opening,jaw_vertices=int(supported.sum()),
                 nose=transform(np.array([0,.99,.555]),head).tolist())
    return full,check,dog.m.copy()


# 115/22 rocks onto the haunches, plants both feet, then pitches forward
# for the final push. Keep the tail curled to the side until the feet take
# the load. Each row is a separate native key, without in-between renders.
# hip, spine, neck, gaze, knees, forearm, coil, root drop
RISE=[
    (124,115,104,130,1.,88,1.,0),
    (114,91,72,62,.95,76,.95,.19),
    (81,67,49,31,.65,54,.85,.18),
    (78,45,31,14,.63,25,.67,.165),
    (56,32,14,2,.44,7,.51,.15),
    (27,14,5,0,.22,0,.29,.122),
    (9,0,-1,-5,0,-12,.14,.107),
    (-3,-8,-12,-4,0,-17,.05,.082),
    (-9,-17,-21,-9,0,-13,0,.055),
    (-4,-11,-14,-6,0,-6,0,.028),
    (0,-4,-7,-2,0,-3,0,.011),
    (0,1,1,0,0,0,0,0)]


def rise(rig,i):
    body=Lizard(rig)
    hip,spine,neck,look,u,reach,coil,drop=RISE[i]
    if i==0:
        mat=body.solve('Back',2,{})
    else:
        twist=7*u
        body.joints={'pelvis':(rot(hip,twist,0),
                               rig.rest['pelvis']+[0,-.05*u,-drop])}
        for j,angle in zip(('abdomen','thorax','neck','head'),
                           [spine*.91,spine,neck,look]):
            body.add(j,rot(angle,twist,0))
        for j in range(8):
            # Carry the coil around the outside of the right thigh.
            joint='tail'+str(j)
            vec=rig.rest['tail'+str(min(j+1,7))]-rig.rest['tail'+str(min(j,6))]
            # Unroll about the long axis. Rotating pitch through 90 degrees
            # drives the tip through the ground and levers the body up.
            angle=np.radians([17,51,92,105,116,118,118,118][j]*coil)
            dz=(.062 if j==0 else -.011) if i<=6 else -.012
            axis=unit(np.array([np.sin(angle),-np.cos(angle),dz/np.linalg.norm(vec)]))
            roll=Rotation.from_rotvec(axis*np.pi*coil*.4).as_matrix()
            orient=roll@toward(vec,axis)
            if i==1:
                orient=rot([161,183,176,167,161,159,157,153][j],twist*(1-j/7),
                           -[3,18,40,56,61,67,72,77][j])
            elif i<5:
                orient=rot([87,6,-11,-11,-9,-5,-5,-5][j]*u,twist*(1-j/7),
                           [0,35,64,82,100,110,126,137][j]*u)
            body.add(joint,orient)
        if i>=5:body.feet('Rise',i,{})
        for s,side in [(-1,'.L'),(1,'.R')]:
            if i<5:
                for bone,angle in zip(['thigh','shin','hock','pad'],[78,130,98,76]):
                    body.add(bone+side,rot((angle+s*4)*u,-s*10*u,-s*7*u))
            body.add('upper'+side,rot(reach*1.15,twist-s*8*u,-s*5*u))
            body.add('fore'+side,rot(reach+4*s*u,-s*14*u,-s*34*u))
            body.add('claw'+side,rot(reach+4*s*u,-s*9*u,-s*28*u))
        mat=rig.matrix(body.joints)
        mat[:,1,3]-=.215
    full=rig.deform(mat)
    shift=-full[:,2].min()
    full[:,2]+=shift
    mat[:,2,3]+=shift
    row=rig.inspect(full,mat)
    row.update(body.landmarks(mat))
    return full,row,mat

def render(master,out,action,frames):
    start=time.monotonic()
    out.mkdir(parents=True,exist_ok=True)
    if action=='Bite':
        dog=Canine(master/'masters','Dog')
        cam=dog.native.camera()
    else:
        rig=Gecko(master)
        from segment_audit import gecko_parts
        scope,pairs=gecko_parts(rig)
        cam=camera(rig.src,186)
    report={}
    controls={}
    for i in frames:
        if action=='Bite':
            full,row,mat=bite(dog,i)
        else:
            full,row,mat=rise(rig,i) if action=='Rise' else recoil(rig,action,i)
            row["crossings"]=scope.test(full,pairs)
        tilt=22.5 if action!='Rise' else max(22.5,28-i)
        row['views']=save_views(cam,out,action,i,full,None,tilt)
        report[i]=row
        controls[str(i)]=mat
        print(action,i,'floor',round(float(full[:,2].min()),4),
              row.get('crossings',''),round(time.monotonic()-start,2),flush=True)
    np.savez_compressed(out/(action+'.npz'),**controls)
    (out/(action+'.json')).write_text(json.dumps(report))


# Sheet 115/5 has a sharp recoil, with the foreclaws thrown high, then
# a two-key gather before the return. 115/4 ducks nearly to the belly.
# pitch, head, claw pitch, sweep, lateral roll, retreat, height
DEFENCE = {
    'Hit':[
        (12,12,28,-6,3,-.024,-.009), (33,44,65,-16,8,-.076,-.056),
        (31,34,62,-9,6,-.055,-.039), (13,11,18,1,1,-.023,-.008),
        (6,6,4,6,-2,-.011,-.004), (2,2,1,4,-2,0,0),
        (-4,-2,-5,1,0,.008,-.006), (-2,0,-2,0,0,0,0)],
    # 115/6 folds forward on impact. The tail lifts as the neck goes low.
    'RearHit':[
        (-16,-9,-13,4,-3,.024,-.012),(-34,-23,-24,11,-5,.049,-.053),
        (-35,-21,-16,13,-6,.052,-.048),(-24,-12,-7,8,-4,.039,-.025),
        (-15,-6,0,4,-3,.028,-.015),(-7,2,3,1,0,.013,-.004),
        (-3,1,2,0,0,.005,-.002),(1,0,0,0,0,0,0)],
    'Dodge':[
        (1,0,1,0,0,0,0), (10,8,2,-8,0,-.018,-.025),
        (16,8,-5,-16,-3,-.04,-.062), (17,6,-16,-23,-6,-.056,-.09),
        (13,1,-19,-26,-8,-.056,-.12), (9,-2,-24,-29,-8,-.06,-.14),
        (7,-4,-24,-29,-8,-.067,-.145), (7,-4,-24,-29,-8,-.067,-.145),
        (7,-4,-24,-29,-8,-.067,-.145), (8,-3,-24,-28,-8,-.065,-.14),
        (10,1,-21,-24,-7,-.058,-.127), (14,4,-17,-21,-7,-.05,-.109),
        (14,4,-10,-13,-5,-.04,-.081), (10,5,-6,-9,-3,-.028,-.05),
        (4,2,-2,-3,-1,-.014,-.023), (1,0,0,0,0,0,0)]
}


def recoil(rig,action,i):
    body=Lizard(rig)
    lean,look,lift,yaw,bank,dy,dz=DEFENCE[action][i]
    if action=="Dodge":
        lift *= -.46
        dz *= .64
    body.joints={'pelvis':(rot(lean*.4,bank*.5,-yaw*.28),
                            rig.rest['pelvis']+[0,dy,dz])}
    for link,pitch,mix in [('abdomen',lean*.67,.65),('thorax',lean,1),
                           ('neck',lean*1.16,.86),('head',look,.72)]:
        body.add(link,rot(pitch,bank*mix,yaw*mix))
    for j in range(8):
        # Fold the tail away from the duck, close to the ground.
        if action=='RearHit':
            body.add('tail'+str(j),rot(lean*(.46+j*.07),0,-yaw*.7))
            continue
        body.add('tail'+str(j),rot(dz*49+max(0,j-3)*(-dz)*16,0,-yaw*j/9))
    body.feet(action,i,{})
    for side,s in [('.L',-1),('.R',1)]:
        spread=abs(lift)*.31
        body.add('upper'+side,rot(lift*.75,-s*spread,yaw-s*spread))
        body.add('fore'+side,rot(lift,-s*spread*.56,yaw-s*spread*.33))
        body.add('claw'+side,rot(lift*.77,-s*spread*.34,yaw))
    mat=rig.matrix(body.joints)
    mat[:,1,3]-=.215
    full=rig.deform(mat)
    row=rig.inspect(full,mat)
    row.update(body.landmarks(mat))
    return full,row,mat

if __name__=='__main__':
    import sys
    render(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3],list(map(int,sys.argv[4:])))
