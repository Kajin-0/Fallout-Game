"""Rig 02 arm armor adapted from the v9 castings, with all profile dimensions in millimetres."""
from math import copysign, cos, sin, tau
import bpy


def build(upper, fore, hand, pauldron, side, mats):
    """Construct one arm in local joint coordinates. +Y points to the toes."""
    prefix = 'R.' if side == 1 else 'L.'

    def part(joint, name, material, rows, power=1, axis='Z', count=32, offset=(0, 0, 0)):
        # Each section gives axial station, two radii and optional center
        # shift and rim slope. Preserve winding when switching cross axes.
        verts, faces = [], []
        for i in range(count):
            angle = tau * i / count
            x, y = cos(angle), sin(angle)
            x = copysign(abs(x) ** power, x)
            y = copysign(abs(y) ** power, y)
            for row in rows:
                z, a, b = row[:3]
                h = row[3] if len(row) > 3 else 0
                if len(row) > 4:
                    z += y * row[4]
                if axis == 'Z':
                    p = a*x, h+b*y, z
                elif axis == 'Y':
                    p = a*x, z, h-b*y
                else:
                    p = z, a*x, h+b*y
                verts.append(tuple((v+d)*.001 for v, d in zip(p, offset)))
        n = len(rows)
        for i in range(count):
            a, b = i*n, ((i+1) % count)*n
            for j in range(n-1):
                faces.append((a+j, b+j, b+j+1, a+j+1))
        faces.append(tuple(reversed(range(0, len(verts), n))))
        faces.append(tuple(range(n-1, len(verts), n)))
        mesh = bpy.data.meshes.new(prefix + name)
        mesh.from_pydata(verts, [], faces)
        mesh.materials.append(mats[material])
        for poly in mesh.polygons:
            poly.use_smooth = len(poly.vertices) == 4
        mesh.update()
        obj = bpy.data.objects.new(mesh.name, mesh)
        collection = joint.users_collection[0] if joint.users_collection else bpy.context.collection
        collection.objects.link(obj)
        obj.parent = joint

    def disc(joint, name, mat, x, y, z, radius, width, count=28):
        edge = min(3, width*.3, radius*.15)
        length = width/2
        rows = [(-length, radius-edge, radius-edge),
                (-length+edge, radius, radius), (length-edge, radius, radius),
                (length, radius-edge, radius-edge)]
        part(joint, name, mat, rows, axis='X', count=count, offset=(x, y, z))

    # The shoulder casting is open beneath. Sweep a rolled plate over the
    # shoulder from back to chest, tapering outwards over the arm.
    def arch(name, lo, hi, depth, height, mat, steps):
        stations = [(-181,153,146),(-173,174,158),(-153,190,167),
                    (-100,205,177),(-30,210,185),(39,207,181),
                    (110,194,166),(165,181,153),(184,174,146),(188,170,144)]
        verts, faces = [], []
        # Round both exposed edges while keeping each rib broad and flat.
        samples = [(lo+(hi-lo)*i/steps, height) for i in range(steps+1)]
        samples += [(hi+.012,height-3),(hi+.012,depth+3)]
        samples += [(lo+(hi-lo)*i/steps, depth) for i in reversed(range(steps+1))]
        samples += [(lo-.012,depth+3),(lo-.012,height-3)]
        n=len(samples)
        for j,(x,r,h) in enumerate(stations):
            for a,d in samples:
                # The inner lip reaches down to the chest pivot.
                angle=a-max(0,x+85)*.00085*a
                y=(r+d)*sin(angle)
                z=(h+d+15)*cos(angle)-15
                verts.append((side*x*.001,y*.001,z*.001))
            if j:
                for i in range(n):
                    a=(j-1)*n+i
                    b=(j-1)*n+(i+1)%n
                    faces.append((a,a+n,b+n,b))
        faces += [tuple(range(n)),tuple(reversed(range(len(verts)-n,len(verts))))]
        mesh=bpy.data.meshes.new(prefix+name)
        mesh.from_pydata(verts,[],[f if side>0 else f[::-1] for f in faces])
        mesh.materials.append(mats[mat])
        for f in mesh.polygons:
            f.use_smooth=len(f.vertices)==4
        mesh.update()
        obj=bpy.data.objects.new(mesh.name,mesh)
        coll=pauldron.users_collection[0] if pauldron.users_collection else bpy.context.collection
        coll.objects.link(obj)
        obj.parent=pauldron

    arch('Pauldron',-1.92,1.94,-35,0 if side==1 else -17,'olive' if side==1 else 'dark',48)
    if side<0:
        for i in range(8):
            a=-1.80+.46*i
            arch('Pauldron rib %02d'%i,a,a+.397,-19,4,'olive',6)
    arch('Shoulder hem',1.895,1.939,-29,3,'steel',3)
    arch('Rear lip',-1.935,-1.887,-30,2,'dark',3)
    # The chest-side pivot sits just below the front lip.
    for y,r,b,mat in [(179,76,29,'olive'),(206,58,8,'steel'),(215,46,6,'black'),
                      (222,39,7,'edge'),(229,32,5,'dark')]:
        part(pauldron,'Shoulder stud '+str(y),mat,[
            (y-b,r-4,r-4),(y-b/2,r,r),(y+b/2,r,r),(y+b,r-3,r-3)],
            axis='Y',offset=(-103*side,0,-65))

    part(upper,'Deltoid','rubber',[(-169,87,86),(-70,111,111),
          (0,112,112),(66,94,94),(98,58,58)])
    part(upper,'Shoulder skirt','olive',[(-155,103,104),(-150,111,111),
          (-125,112,112),(-68,110,110),(-40,100,100)])
    part(upper,'Biceps','dark',[(-312,76,76),(-288,83,83),(-221,95,96),
          (-165,97,97),(-133,94,94)],.83)
    part(upper,'Elbow socket','black',[(-379,62,65),(-344,78,78),
          (-308,77,77),(-282,79,79)])
    for i in range(6):
        z=-370+14*i
        part(upper,'Arm bellows '+str(i),'brass',[(z-7,74,74),(z-3,81,82),
             (z+3,81,82),(z+7,74,74)],count=24)
    disc(fore,'Elbow axle','black',0,0,0,53,154)
    for i,(x,r,w,m) in enumerate([(80,47,15,'olive'),(87,39,6,'edge'),
                                  (90,33,5,'black'),(92,28,5,'steel')]):
        disc(fore,'Elbow pivot '+str(i),m,(x-4)*side,0,0,r,w)
    part(fore,'Vambrace','olive',[(-292,63,63),(-288,69,69),(-266,71,71),
          (-194,73,73),(-127,86,86),(-73,88,88),(-48,84,84,-2,-9),
          (-42,78,78,-2,-9)],.84)
    part(fore,'Elbow rim','steel',[(-62,83,83,-1,-9),(-57,87,87,-1,-9),
          (-46,86,86,-1,-9),(-43,81,81,-1,-9)],.84)
    part(fore,'Wrist ring','steel',[(-302,63,63),(-299,71,71),(-289,71,71),
          (-286,67,67)],.85)
    part(hand,'Wrist seal','black',[(-41,61,60),(-21,65,65),(20,60,60),(38,57,57)])
    part(hand,'Gauntlet','olive',[(-104,48,62),(-97,54,69),(-71,61,74),
          (-27,60,68),(-10,55,61)],.67)
    part(hand,'Palm','rubber',[(-164,35,53),(-151,49,66),(-89,53,69),
          (-66,48,64)],.63)
    for i in range(4):
        y=-51+34*i
        z=-179+abs(i-2)*8
        part(hand, 'Finger hinge '+str(i),'black',[(z+21,36,16),(z+28,44,17)],
             .77,offset=(6*side,y,0),count=12)
        part(hand, 'Finger tip '+str(i),'olive',[(z-13,19,12),(z-9,29,14),(z+3,34,15)],
             .68,offset=(-16*side,y+1,0),count=16)
        part(hand,'Knuckle '+str(i),'steel',[
             (-139,21,13),(-132,25,16),(-104,26,16),(-98,22,14)],
             .6,offset=(30*side,y,0),count=16)
        part(hand,'Curled digit '+str(i),'dark',[
             (z,29,12),(z+5,39,15),(-150,45,16),(-147,44,14)],
             .65,offset=(2*side,y,0),count=16)
    part(hand,'Thumb','olive',[(-139,18,18,46),(-132,22,24,52),
          (-96,27,31,62),(-72,28,29,59),(-55,19,22,51)],
          .78,offset=(-40*side,0,0),count=20)
