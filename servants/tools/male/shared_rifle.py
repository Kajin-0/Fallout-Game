"""One indexed exterior mesh for the generic long gun.

Loft space runs from muzzle to heel, down and across. The last transform
puts the whole object into the inherited +Y forward attachment frame.
Dimensions in this file are drawing units, not world coordinates.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator

# RGB pigment and highlight strength in the plate renderer.
STEEL = (90, 95, 99, 99)
TUBE = (69, 72, 77, 143)
LIP = (106, 110, 114, 100)
DARK = (52, 54, 58, 54)
GAP = (24, 24, 26, 17)
PAD = (61, 60, 59, 46)
WALNUT = (180, 133, 85, 51)
NOSE, HEEL, AXIS = 313., 1734., 556.


def signed_power(x, p):
    return np.sign(x) * np.abs(x) ** p


def sections(rows, spacing=10):
    a = np.array(rows, float)
    x = a[:, 0]
    steps = [np.linspace(i, j, max(1, int(np.ceil((j-i)/spacing))), endpoint=False)
             for i, j in zip(x, x[1:])]
    return PchipInterpolator(x, a)(np.concatenate(steps + [x[-1:]]))


class Profile:
    """Connected rings, indexed across each surface so highlights roll over edges."""
    def __init__(self):
        self.xyz, self.faces, self.rgb = [], [], []
        self.size = 0

    def shell(self, rings, colors, close=True):
        m, n, _ = rings.shape
        i = np.arange((m-1)*n).reshape(-1, n)
        j = np.roll(i, -1, axis=1)
        f = np.stack((i, i+n, j+n, i, j+n, j), -1).reshape(-1, 3)
        c = np.broadcast_to(colors, (m-1, n, 4)).reshape(-1, 4)
        self.xyz.append(rings.reshape(-1, 3))
        self.faces.append(f+self.size)
        self.rgb.append(np.repeat(c, 2, axis=0))
        self.size += m*n
        if close:
            for ring, color in ((rings[0], c[:n]), (rings[-1, ::-1], c[-n:])):
                # Separate flat ends avoid dragging the wall normals inward.
                cap = np.vstack((ring, ring.mean(axis=0)))
                k = np.arange(n)
                self.xyz.append(cap)
                self.faces.append(np.column_stack((k, np.roll(k,-1), k*0+n))+self.size)
                self.rgb.append(color)
                self.size += n+1

    def body(self, rows, color, n=32, grain=False, spacing=14, recess=None, cheek=False, crown=False):
        # Each section gives upper and lower heights, half-width,
        # corner roundness and the lower edge's fore/aft offset.
        data = sections(rows, spacing)
        x, top, low, width, power, rake = data.T[:, :, None]
        theta = np.arange(n)[None, :] * (2*np.pi/n)
        if grain:
            # Vary the course and width of the growth rings. Both follow
            # the same changing sections as the carved surface.
            # Pair thin latewood bands with the wider lighter band beside them.
            step = 2*np.pi/n
            rng = np.random.default_rng(137)
            theta = np.repeat(theta, 2, axis=1)
            theta[:,1::2] += step*rng.uniform(.09, .24, n)
            theta += np.repeat(rng.uniform(-.26,.26,n),2)*step*np.sin(2*theta)**2
            bend = (.051*np.sin(x/54 + theta*3) + .025*np.sin(x/22-theta*5)
                    + .013*np.sin(x/10-theta*2) + .042*np.sin(x/80+theta*3)
                    + .133*np.exp(-((x-1584)/36)**2)*np.sin(theta*5+1.5))
            theta = theta + np.cos(theta)**2 * bend
        v = signed_power(np.sin(theta), power)
        w = signed_power(np.cos(theta), power)
        f = .5*(v+1)
        u, h, d = x+f*rake, top+f*(low-top), width*w
        if grain and not cheek:
            # Fuller cross section under the rolled lip of the fore-end.
            w = signed_power(np.cos(theta), power-.13)
            d = width*w*(1-.045*np.maximum(0,-v))
        if grain and cheek:
            # Cut the grip across the grain before fitting its end face.
            ceiling = 702.3 - (u-1403)*.29
            h = np.where((u>=1369)&(u<=1437), np.minimum(h, ceiling), h)
        if grain:
            # A continuous grain field, including the narrow grip and toe.
            a = (theta[1:]+theta[:-1])*.5
            l = (u[1:]+u[:-1])*.5
            p = (v[1:]+v[:-1])*.5
            knot = np.exp(-((l-1580)/53)**2 - (p/.36)**2)
            wave = 32*a + .009*l + 1.5*np.sin(l/85+a*3) + 1.7*knot
            line = np.zeros_like(p)
            line[:,::2] = rng.uniform(12,37,n)*np.maximum(0,
                np.sin(l[:,::2]*rng.uniform(.016,.047,n)+rng.uniform(0,6.28,n))+.08)
            tone = (3*np.sin(wave) + 2*np.sin(1.8*wave) + 2*np.cos(9*a+l*.02)
                    - line - 13*knot - 18*np.maximum(0,p)**2
                    + 9*np.exp(-((l-1440)/99)**2))
            tone += rng.normal(0,1.4,tone.shape) + 3*np.sin(l/43+7*a)
            color = np.array(color)+tone[..., None]*[1.,.88,.62,.02]
        # Roll off the lower cheeks and pull in the toe. Keep a full comb.
        if cheek:
            vlimit = np.clip((h-656)/115,0,1)
            d *= 1 - .079*vlimit + .047*np.clip((h-739)/31,0,1)
            d *= 1 - .039*np.clip((h-619)/31,0,1)
        if crown:
            # The crown arches over the flat receiver walls.
            lift = np.clip((573-h)/(573-top),0,1)
            d *= np.sqrt(1-.93*lift**2)
            if recess is not None:
                d *= 1 + .035*np.exp(-((h-559)/8)**2)
                h = recess(u,h,d)
            # Fine mottling in the blued finish.
            shade = np.random.default_rng(82).normal(0,1.7,(len(data)-1,n,1))
            side = (h[:-1]+h[1:])*.5
            shade[:,:,0] += 8*np.exp(-((side-547)/4)**2)-16*np.clip((side-612)/5,0,1)
            color = np.array(color) + shade*[1.,.93,.91,.2]
        self.shell(np.stack((u,h,d),-1), color)

    def turned(self, rows, colors, n=40, center=(0,AXIS,0), axis=0, close=True):
        # Rotate a bevel profile around one of the three local axes.
        angles = np.arange(n)*(2*np.pi/n)
        x,r = np.asarray(rows).T[:, :, None]
        p = np.stack((x+angles*0, r*np.sin(angles), r*np.cos(angles)), -1)
        col = np.asarray(colors)
        self.shell(np.roll(p, axis, axis=2)+center, col[:,None] if col.ndim==2 else col, close)

    def finish(self, length, back, bore):
        u,h,d = np.concatenate(self.xyz).T
        pitch = (length+back)/(HEEL-NOSE)
        p = np.column_stack((d*pitch, length-(u-NOSE)*pitch, bore-(h-AXIS)*pitch))
        return (p.astype('f'), np.concatenate(self.faces).astype('i'),
                np.clip(np.rint(np.concatenate(self.rgb)), 0, 255).astype('uint8'))


def furniture(m):
    m.body([
        (656,571,591,15,.80,0), (658,565,598,20,.77,1),
        (662,562,605,25,.75,2), (669,560,611,28.7,.71,3),
        (678,559.5,613.4,30,.70,3), (750,559.5,616.5,31,.65,0),
        (931,559,625,33.8,.61,0), (1001,559,627,34,.59,0),
        (1004,560,626,33,.60,0), (1006,562,624,31,.65,0)
    ], WALNUT, n=52, grain=True, spacing=8)
    # Tang, saddle, thumb hollow, flared grip, comb and curved butt.
    m.body([
        (1275,557,630,27,.71,-19), (1282,555,632,29.6,.70,-16),
        (1300,562.5,634,28.7,.68,-12), (1325,574,644,27,.72,-12),
        (1348,585,658,26,.85,-12), (1365,592,677,26.7,.91,-12),
        (1377,595.4,695,28.9,.89,-14), (1385,596.5,709,29.6,.85,-16),
        (1391,596.1,713.5,30,.79,-16), (1400,594,712.4,29.5,.72,-17),
        (1411,589.5,706.5,28.2,.73,-8), (1424,582.4,699,26.9,.83,0),
        (1434,581,695,26,.91,0), (1447,581,691.5,26,.92,0),
        (1460,582,694,26.2,.91,0), (1500,584.6,707,27.4,.86,0),
        (1600,591.5,742,29.9,.80,-3), (1690,597.8,770.8,32,.77,-9),
        (1719,600,779,32.4,.76,-12)
    ], WALNUT, n=72, grain=True, spacing=7, cheek=True)
    m.body([(1718,600,779,32.7,.76,-12), (1722,599.8,780,32.9,.76,-12),
            (1725,600,781,32.3,.76,-12), (1730,601,781.9,30.6,.76,-12),
            (1733,603.5,780,27.5,.76,-12), (1734,607,777,25,.78,-12)], PAD, n=64, cheek=True)
    m.body([(1722,600,779.8,33,.76,-12),(1724.3,600,780.5,33,.76,-12)],
           TUBE, n=64, cheek=True)
    # A rounded end-grain face below the flared grip.
    angle = np.arange(40)*np.pi/20
    edges = []
    for drop, radius in ((-7,.83),(-4,1),(-1,.99),(-.1,.94),(.4,.88)):
        u = 1403 + radius*34*np.cos(angle)
        edges.append(np.stack((u,703.5-(u-1403)*.29+drop,24*radius*np.sin(angle)),-1))
    m.shell(np.array(edges), np.array([(146,97,57,24),(164,113,71,29),
                                       (194,144,95,32),(173,122,75,27)])[:,None])
    for h in (628,744):
        m.turned([(-2,7),(-1,7),(-.4,6.5),(.1,5.5),(.5,4)],
                 [GAP,GAP,LIP,STEEL],24,(1734-(h-607)*12/170,h,0))


def metalwork(m):
    # A dark inset at the end and a rolled, tapered outer skin.
    m.turned([(339,.4),(339,10.7),(316,10.7),(313.7,11.3),(313,12.6),
              (313,13.7),(313.8,15),(315,16.7),(318,16),(660,16),
              (808,16.3),(856,17.4),(933,20.8),(975,21),(1008,21.2)],
             [GAP,GAP,DARK,STEEL,LIP,LIP,STEEL,TUBE,TUBE,TUBE,TUBE,TUBE,TUBE,TUBE],48)
    m.body([(334,539,542,9,.6,0),(335,536,542,10,.56,0),(341,534,542,10,.48,0),
            (358,534,542,10,.50,0),(365,535,542,9,.56,0),(384,538.8,542,5,.6,0),
            (386,540,542,4,.65,0)], DARK, 20)
    m.body([(335,531,537,2,.6,0),(338,526,537,3,.45,0),(343,522,537,2.75,.42,0),
            (355,521.5,537,3.1,.42,0),(358,522,537,2.7,.42,0),(359,530,537,2,.48,3),
            (363,534,537,1.8,.5,0)], STEEL, 16)
    m.body([(1004,533,624,30,.52,0),(1006,531,625,32,.48,0),
            (1017,531,625,32,.48,0),(1023,531,624.5,31,.48,0),
            (1027,531,624,29.7,.50,0),(1040,531,621,29.4,.5,0),
            (1041,534,621,29,.5,0)], TUBE, crown=True)
    def groove(u,h,d):
        # The port sits off centre. Keep a strip of metal along the far rail.
        edge = np.minimum(np.minimum(u-1037,1159-u), np.minimum(25-d,d+11))
        return h + np.clip(edge*.55,0,1) * np.clip((552-h)/10,0,1) * 10
    m.body([(1016,534,618,28,.56,0),(1023,534,619,29,.53,0),(1036,534,620,29,.51,0),
            (1041,534,621,29,.51,0),(1046,534,623,29,.50,0),(1086,534,623.5,29,.5,0),
            (1155,533.5,624,29.2,.5,0),(1159,533,624,29.2,.5,0),(1162,533,624,29.2,.5,0),
            (1195,533,625,29.3,.50,0),(1214,534,625,29.3,.52,0),
            (1230,537,626,29.4,.55,-3),(1258,545,627,29.6,.60,-12),
            (1278,553,628,29.5,.60,-18),(1282,554.5,628,28.9,.62,-21)],
           STEEL,72,spacing=6,recess=groove, crown=True)
    m.body([(1040,543,551,9,.58,0),(1043,542,551,14,.51,0),
            (1151,542,551,14,.51,0),(1156,544,551,10,.68,0)], GAP)
    m.turned([(1040,9),(1043,12),(1048,12.5),(1150,12.5),(1155,11),(1157,9)],
             [DARK,LIP,LIP,STEEL,DARK],32,(0,546.1,2))
    m.body([(1261,547,559,10,.53,0),(1267,548,562,11,.51,0),(1280,552,567,11,.48,0),
            (1297,558,573,10.5,.46,0),(1304,561,573,8,.53,0),
            (1306,563,573,5,.63,0)], DARK,24)
    for x,z,r in [(1163,604.5,4.7),(1245,571.5,4.5),(1247.5,604,5.1)]:
        for sign in (-1,1):
            m.turned([(23*sign,r),(29.5*sign,r),(30*sign,r-.7),(30.7*sign,r-1.4),(31.2*sign,r-2.1)],
                     [GAP,GAP,LIP,TUBE],20,(x,z,0),axis=2)
            if sign<0:
                for faces in m.faces[-3:]:
                    faces[:,[0,1]]=faces[:,[1,0]]


def guard(m):
    m.body([(1034,613,622,12,.6,0),(1044,615,624,17,.53,0),
            (1054,618,625,19,.48,0),(1251,618,628,19,.5,0),
            (1264,619,630,16,.5,0)], TUBE)
    m.body([(1128,621,625,8,.55,0),(1135,623,630,10,.55,0),
            (1277,624,631,10,.55,0),(1289,625,632,7,.6,0),
            (1292,627,632,3,.75,0)], DARK,20)

    def strip(rows, color):
        # Paired edges along the curved band preserve the opening.
        q = sections([(i,*row) for i,row in enumerate(rows)], .5)
        _,a,b,c,d,w = q.T[:,:,None]
        angle = np.arange(16)*np.pi/8
        f = .5 + .5*signed_power(np.sin(angle),.47)
        m.shell(np.stack((a+(c-a)*f,b+(d-b)*f,w*signed_power(np.cos(angle),.5)),-1), color)

    strip([(1133,628,1201,626,9),(1154,635,1188,632,10),(1165,645,1182,641,10),
           (1174,661,1181,656,10),(1183,671,1187,666,10),(1196,678,1198,672,10),
           (1219,680,1219,674,10),(1238,679,1236,673,10),(1250,673,1246,668,10),
           (1259,661,1253,658,10),(1264,643,1254,645,10),(1273,632,1243,631,10),
           (1284,629,1231,625,10)], TUBE)
    strip([(1217,626,1237,626,5),(1229,634,1242,635,5),
           (1235,646,1243,646,4),(1234,658,1240,659,4),
           (1229,668,1232,669,3)], DARK)
    m.turned([(0,5.8),(3,5.8),(3.4,4.4),(3.7,3.8)], [GAP,LIP,TUBE],24,(1277,630,0),axis=1)
    for sign in (-1,1):
        m.turned([(0,4),(2,4),(3,3)], [GAP,LIP],16,(1259,635,sign*10-1.5),axis=2)


def shared_rifle(length, back, bore):
    m = Profile()
    furniture(m)
    metalwork(m)
    guard(m)
    return m.finish(length, back, bore)
