"""Two rigid, independently poseable castings. Fabrication dimensions in mm."""
from math import pi, cos, sin, exp, copysign
from mathutils import Vector
import bpy


class Casting:
    def __init__(self, pivot):
        self.pivot = pivot
        self.verts, self.faces, self.groups = [], [], []

    def loft(self, rings, mat, rounded=True):
        """Join CCW cross-sections. Per-band materials permit burnished reveals."""
        start, n = len(self.verts), len(rings[0])
        colors = [mat] * len(rings) if isinstance(mat, str) else mat
        def face(ids, color, smooth):
            self.faces.append(ids)
            self.groups.append((color, smooth))
        for j, ring in enumerate(rings):
            self.verts.extend((x*.001, y*.001, (z-self.pivot)*.001) for x, y, z in ring)
            if j:
                base = start + (j-1)*n
                for i in range(n):
                    a, b = base+i, base+(i+1)%n
                    face((a,b,b+n,a+n), colors[j-1], rounded)
        face(tuple(reversed(range(start,start+n))), colors[0], False)
        top = start + (len(rings)-1)*n
        face(tuple(range(top,top+n)), colors[-1], False)

    def shell(self, rows, mat, profile=None, n=96, power=.86):
        def arc(a):
            return copysign(abs(a)**power, a)
        rings = []
        for z, w, front, back in rows:
            ring = []
            for i in range(n):
                t = 2*pi*i/n
                x = w*arc(cos(t))
                y = (front if sin(t)>0 else back)*arc(sin(t))
                ring.append(profile(x,y,z) if profile else (x,y,z))
            rings.append(ring)
        self.loft(rings, mat)

    def lathe(self, center, direction, sections, mat, n=40):
        axis = Vector(direction).normalized()
        u = Vector((0,0,1)).cross(axis).normalized()
        v = axis.cross(u)
        circle = [u*cos(2*pi*i/n)+v*sin(2*pi*i/n) for i in range(n)]
        self.loft([[Vector(center)+axis*d+a*r for a in circle]
                   for d,r in sections], mat, n > 8)

    def finish(self, parent, mats, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        slots = {}
        for face, (key, smooth) in zip(mesh.polygons, self.groups):
            if key not in slots:
                slots[key] = len(slots)
                mesh.materials.append(mats[key])
            face.material_index = slots[key]
            face.use_smooth = smooth
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        (parent.users_collection[0] if parent.users_collection else bpy.context.collection).objects.link(obj)
        obj.parent = parent
        return obj


def build(chest, pelvis, mats):
    c, p = Casting(1060), Casting(940)

    # Continuous pressed cuirass. Two softly rounded front lobes share a recessed
    # keel, with a scalloped lower hem and a shallow seat for the back coupling.
    def cuirass(x,y,z):
        if y > 0:
            edge = exp(-((z-1308)/55)**2)
            peak = exp(-((z-1479)/147)**2)
            center = exp(-(x/18)**2)
            z += edge*(18*center + 39*(abs(x)/280)**3)
            y += peak*(15*exp(-((abs(x)-120)/93)**2) - 22*center)
            y -= 32*exp(-((z-1730)/80)**2)*exp(-(x/151)**4)
        return x,y,z

    c.shell([
        (1280,185,131,127), (1284,221,156,151), (1290,238,173,158),
        (1295,241,175,159), (1299,241,175,159), (1302,238,172,156),
        (1306,245,179,162), (1312,254,186,167), (1325,265,196,171),
        (1348,282,209,174), (1376,295,221,176), (1413,307,229,178),
        (1451,314,233,179), (1490,317,232,179), (1535,319,224,179),
        (1582,322,211,179), (1620,327,200,178), (1658,325,187,173),
        (1686,311,176,162), (1712,285,159,149), (1734,249,143,136),
        (1747,201,132,123), (1750,153,114,104)],
        ['dark','dark','olive','olive','dark','black']+['olive']*16,
        cuirass, n=160, power=.96)

    # Shoulder bellows and bearing. The moving caps belong to the arm rig.
    for s in (-1,1):
        joint = (s*281,0,1602)
        c.lathe(joint, (s,0,0), [(0,116),(25,121),(52,110),(59,101)], 'rubber')
        for i in range(3):
            d, r = 22+12*i, 124-5*i
            c.lathe(joint,(s,0,0),[(d-5,r-7),(d-2,r),(d+2,r),(d+5,r-7)],'black')

    c.shell([(1710,156,136,133),(1730,170,145,144),(1737,171,146,146),
             (1743,169,144,144),(1747,152,130,130),(1759,151,129,129),
             (1764,146,125,125),(1767,136,116,116),(1785,128,109,109)],
            ['dark','steel','edge','steel','black','dark','edge','rubber'],power=1)

    # Rear circular service port. Turned, undercut steel rim, recessed face,
    # hexagonal spindle and a ring of small captive bolts. One socket only.
    mount = (0,-169,1514)
    aft = (0,-1,0)
    c.lathe(mount,aft, [(-18,125),(4,125),(11,121),(15,115),(16,110),
                          (21,107),(28,106),(35,101),(38,94),(38,86),(34,81),
                          (25,79),(22,75),(22,69),(20,66),(18,63),(18,8)],
            ['olive','olive','dark','black','steel','steel','edge','steel',
             'steel','edge','dark','black','black','black','dark','dark'], n=80)
    c.lathe(mount,aft,[(18,54),(26,52),(29,46),(29,39),(25,36),(25,8)],
            ['black','steel','steel','dark','black'],n=56)
    c.lathe(mount,aft,[(23,30),(36,30),(40,25)], ['dark','steel'],n=6)
    c.lathe(mount,aft,[(38,14),(41,14)],'black',n=6)
    for i in range(8):
        a = (i+.5)*pi/4
        center = (92*cos(a),-206,1514+92*sin(a))
        c.lathe(center,aft,[(0,5),(2,5),(3,4)],'dark',n=8)

    # A flexible spine inside the independently rotating waist. Folded seals
    # telescope into the hard belt below and under the chest lip above.
    c.shell([(1110,159,100,103),(1160,168,107,110),(1220,189,126,129),
             (1290,222,159,155),(1355,225,163,156)], 'black')
    p.shell([(1140,202,153,148),(1228,215,163,157),(1269,216,157,153)],'black')
    for i in range(5):
        z, x, f, b = 1143+32*i, 208+6*i, 160+4*i, 152+4*i
        anchor = p if i < 4 else c
        anchor.shell([(z,x-12,f-12,b-12),(z+4,x-4,f-4,b-4),(z+9,x,f,b),
                      (z+24,x,f,b),(z+28,x-3,f-3,b-3),(z+31,x-11,f-11,b-11)],
                     ['black','dark','rubber','dark','black'],n=64)

    # Hip casting tapers to the groin below the thigh pivots.
    def seat(x,y,z):
        if y < 0:
            y += exp(-((z-968)/113)**2)*(10*exp(-(x/13)**2)-13*exp(-((abs(x)-77)/58)**2))
        return x,y,z
    p.shell([(810,43,60,63),(815,70,83,87),(826,86,103,112),
             (849,106,122,137),(878,131,141,151),(913,159,158,164),
             (950,191,169,170),(992,222,175,172),(1032,241,175,170),
             (1066,247,173,168),(1095,244,170,165),(1111,236,166,161),
             (1121,227,160,157),(1125,202,148,145)],'steel',seat,power=.94)
    p.shell([(1095,235,168,163),(1103,248,176,171),(1108,250,178,173),
             (1114,249,177,172),(1118,246,175,170),(1121,248,177,172),
             (1151,248,177,172),(1155,245,174,169),(1157,246,175,170),
             (1162,246,175,170),(1165,236,166,161),(1166,222,156,151)],
            ['dark','steel','dark','black','leather','leather','leather','black',
             'dark','steel','black'])
    # Raised, cambered front plate with a rolled edge and recessed gasket.
    outline = [(-68,1049),(-95,1017),(-88,1002),(-50,945),(-30,880),
               (-17,861),(17,861),(30,880),(50,945),(88,1002),(95,1017),(68,1049)]
    # Positive-y facing plate runs clockwise in the x/z projection.
    outline.reverse()
    rings = []
    for scale, depth in [(1.11,-12),(1.11,2),(1.06,6),(1.00,6),(.98,14),(.93,18),(.72,22),(.1,27)]:
        row = []
        for x,z in outline:
            x,z = x*scale, 963+(z-963)*scale
            row.append((x,175+depth-.0017*x*x-.0017*max(0,1017-z)**2,z))
        rings.append(row)
    p.loft(rings,['black','black','dark','steel','edge','dark','dark'],False)
    for s in (-1,1):
        # Twin pivot pins in front, two larger cover plates behind.
        for direction in (1,-1):
            forward = direction == 1
            n = (s*(.36 if forward else .48),direction*.93,.08)
            loc = (s*124,154 if forward else -157,1056)
            p.lathe(loc,n,[(-14,30),(3,30),(7,27),(8,22),(5,18),(5,8)],
                    ['dark','steel','edge','dark','black'],n=32)
            p.lathe(loc,n,[(4,17),(8,17),(11,14)],['dark','steel'],n=32)
        p.lathe((s*194,0,986),(s,0,0),[(-26,70),(18,73),(33,63)],'rubber')

    c.finish(chest,mats,'Cuirass · seal and service coupling')
    p.finish(pelvis,mats,'Hip casting · belt and front plate')
