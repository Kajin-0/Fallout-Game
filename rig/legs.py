"""Articulated power armor, with all profile dimensions in millimetres."""
from math import copysign, cos, sin, tau
import bpy


def build(thigh, shin, foot, side, mats):
    """Construct one leg in local joint coordinates. +Y points to the toes."""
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

    def bearing(joint, name, z, y, x, radius):
        # Keep the inside washer flush so the knees can pass one another.
        disc(joint, name+' axle', 'black', 0, y, z, radius*.86, 2*(x-7))
        disc(joint, name+' inside', 'dark', -(x-6)*side, y, z, radius*.78, 7)
        disc(joint, name+' carrier', 'steel', (x-4)*side, y, z, radius, 15)
        disc(joint, name+' recess', 'black', (x+4)*side, y, z, radius*.8, 4)
        disc(joint, name+' boss', 'edge', (x+6)*side, y, z, radius*.65, 6)
        disc(joint, name+' cap', 'dark', (x+9)*side, y, z, radius*.54, 3)
        disc(joint, name+' pin', 'steel', (x+11)*side, y, z, radius*.23, 3, 6)

    # The thigh flares at the hip and pinches towards a rolled lower edge.
    part(thigh, 'Hip seal', 'rubber', [
        (-139,117,117), (-35,124,124), (6,116,115), (37,93,92), (54,60,59)])
    part(thigh, 'Cuissard', 'olive', [
        (-343,101,96,2,9), (-337,106,101,2,9), (-302,110,107,5,7),
        (-244,122,118,5), (-177,134,130,5), (-117,140,140,4),
        (-65,139,146,3,-6), (-30,134,142,3,-15),
        (-13,126,133,3,-20), (-8,117,125,3,-20)], .85, count=40)
    part(thigh, 'Hip welt', 'steel', [
        (-33,132,141,3,-16), (-30,136,144,3,-16),
        (-24,135,143,3,-16), (-19,129,137,3,-16)], .85, count=40)
    part(thigh, 'Knee liner', 'black', [
        (-422,81,80), (-385,97,95), (-335,99,96), (-310,102,100)])
    part(thigh, 'Lower thigh rim', 'steel', [
        (-351,101,96,2,9), (-348,109,102,2,9), (-345,111,104,2,9),
        (-324,111,106,2,9), (-321,108,104,2,9)], .84)
    part(thigh, 'Knee undercut', 'dark', [
        (-365,94,88,2,7), (-361,103,98,2,8), (-350,106,100,2,9),
        (-348,102,98,2,9)], .84)

    # Pleats stay seated beneath both shells during flexion.
    part(shin, 'Knee joint', 'rubber', [
        (-92,67,65), (-68,89,87), (-30,97,95), (5,99,96),
        (42,93,88), (71,74,68), (84,50,46)])
    for i, z in enumerate((-45,-28,-11,6,23,40)):
        r = 102 - .004*z*z
        part(shin, 'Knee gasket %02d' % i, 'brass', [
            (z-9,r-7,r-6), (z-6,r-1,r), (z,r,r+1),
            (z+6,r-1,r), (z+9,r-7,r-6)], count=24)
    bearing(shin, 'Knee', 0, -4, 112, 53)

    # The upper edge of the greave wraps high behind the knee.
    part(shin, 'Greave', 'olive', [
        (-365,96,88,9,-10), (-360,103,95,9,-10), (-347,104,97,9,-9),
        (-296,95,89,7), (-237,94,94,2), (-177,105,106,-6),
        (-130,112,114,-8), (-93,112,115,-7,-7), (-66,111,114,-5,-21),
        (-45,104,107,-4,-36), (-40,98,100,-4,-36)], .81, count=40)
    part(shin, 'Greave throat', 'dark', [
        (-59,104,108,-4,-35), (-52,109,111,-4,-36),
        (-42,108,109,-4,-36), (-37,100,101,-4,-36)], .81)
    # A beveled, shield-shaped knee over the leading edge of the shin.
    part(shin, 'Knee shield', 'steel', [
        (-132,27,12,88), (-122,44,19,87), (-92,62,25,86),
        (-46,75,29,85), (-9,76,30,84), (15,67,24,84),
        (29,46,17,86), (34,25,13,88)], .75)
    part(shin, 'Kneecap', 'dark', [
        (-117,16,7,103), (-110,31,12,103), (-87,45,15,104),
        (-44,56,18,106), (-16,54,16,108), (1,42,12,109),
        (8,23,8,108)], .79)
    part(shin, 'Cuff liner', 'black', [
        (-392,85,84,7), (-370,101,97,8,-6), (-351,99,95,9,-9)], .82)
    part(shin, 'Cuff band', 'steel', [
        (-371,98,92,10,-10), (-369,105,99,10,-10),
        (-364,109,101,10,-10), (-350,108,100,10,-10),
        (-346,104,97,10,-10)], .79)
    bearing(shin, 'Ankle', -384, -13, 110, 42)

    # The sole uses a separate heel and forefoot with recessed flex channels.
    part(foot, 'Outsole', 'rubber', [
        (-138,113,177,59), (-134,120,183,59), (-118,120,183,59),
        (-113,117,181,59)], .47, count=40)
    for i, (rear, front, w) in enumerate([
            (-119,-80,96), (-74,-33,107), (-27,10,110),
            (48,89,116), (95,137,116), (143,185,111), (191,234,94)]):
        c, d = (rear+front)/2, (front-rear)/2
        part(foot, 'Tread %02d' % i, 'black', [
            (-145,w-3,d-2,c), (-142,w,d,c), (-134,w,d,c)], .42, count=20)
    part(foot, 'Sole trim', 'edge', [
        (-123,115,178,59), (-121,119,182,59), (-115,119,182,59),
        (-112,115,179,59)], .47, count=40)
    part(foot, 'Boot liner', 'rubber', [
        (-119,113,176,58), (-94,111,173,57), (-60,104,143,35),
        (-21,96,104,5), (15,90,93,0), (61,79,83,0)], .58)
    part(foot, 'Heel plate', 'olive', [
        (-118,111,99,-22), (-108,115,101,-22), (-75,114,101,-22),
        (-32,110,94,-22), (-8,103,88,-18), (4,95,84,-15)], .56)
    part(foot, 'Ankle socket', 'dark', [
        (-63,100,102,3), (-47,108,104,2), (-20,108,101,3),
        (0,102,97,4), (37,91,84,5)], .77)

    # Arched sections across the foot maintain a dark reveal between plates.
    part(foot, 'Instep', 'olive', [
        (8,94,66,-46), (18,106,69,-47), (72,111,62,-52),
        (104,113,55,-60), (121,113,50,-65), (125,109,47,-67)],
        .62, axis='Y')
    part(foot, 'Toe gasket', 'black', [
        (116,108,45,-69), (122,111,47,-69), (138,111,45,-71),
        (146,106,42,-73)], .62, axis='Y')
    part(foot, 'Toe plate', 'olive', [
        (132,108,43,-69), (136,115,47,-69), (155,116,45,-71),
        (189,112,40,-75), (213,103,36,-79), (230,86,32,-83),
        (236,70,28,-87), (239,54,21,-91)], .60, axis='Y', count=36)
