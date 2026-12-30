"""One indexed hybrid exterior mesh for the generic long gun.

Loft space runs from muzzle to heel, down and across. The last transform
puts the whole object into the inherited +Y forward attachment frame.
Dimensions in this file are drawing units, not world coordinates.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator

# RGB pigment and highlight strength in the plate renderer.
STEEL = (88, 93, 99, 72)
TUBE = (71, 74, 79, 105)
LIP = (106, 110, 114, 100)
DARK = (52, 54, 58, 54)
GAP = (24, 24, 26, 17)
PAD = (61, 60, 59, 46)
WALNUT = (186, 140, 94, 41)
NOSE, HEEL, AXIS = 313., 1734., 556.6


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
            # Press a long thumb hollow into both cheeks. Its bottom rolls
            # into the full-width belly. Preserve the lip beneath the tube.
            w = signed_power(np.cos(theta), power-.13)
            shoulder = (u-748)/110
            valley = (h-582.7)/13.9
            depth = 1 - np.abs(shoulder)**8 - np.abs(valley)**2
            hollow = np.clip(depth*1.5,0,1)
            hollow *= hollow*(3-2*hollow)
            d = (width-6.8*hollow)*w*(1-.027*np.maximum(0,-v))
            # Saddle for the top rail. The heel of the panel sweeps down.
            h += 8*np.clip((u-862)/20,0,1)*np.clip((584-h)/16,0,1)*np.abs(w)
        if grain and cheek:
            # Cut the grip across the grain before fitting its end face.
            ceiling = 700.5 - (u-1403)*.29
            h = np.where((u>=1369)&(u<=1437), np.minimum(h, ceiling), h)
        if grain:
            # A continuous grain field, including the narrow grip and toe.
            a = (theta[1:]+theta[:-1])*.5
            l = (u[1:]+u[:-1])*.5
            p = (v[1:]+v[:-1])*.5
            knot = np.exp(-((l-1580)/53)**2 - (p/.36)**2)
            wave = 32*a + .009*l + 1.5*np.sin(l/85+a*3) + 1.7*knot
            line = np.zeros_like(p)
            line[:,::2] = rng.uniform(10,32,n)*np.maximum(0,
                np.sin(l[:,::2]*rng.uniform(.016,.047,n)+rng.uniform(0,6.28,n))+.08)
            tone = (3*np.sin(wave) + 2*np.sin(1.8*wave) + 2*np.cos(9*a+l*.02)
                    - line - 10*knot - 18*np.maximum(0,p)**2
                    + 9*np.exp(-((l-1440)/99)**2))
            tone += rng.normal(0,1.4,tone.shape) + 3*np.sin(l/43+7*a)
            # Broken pores follow each growth band across the carving.
            pores = np.sin(85*a+2*np.sin(l/38+7*a)+.021*l)
            tone += 3.8*pores + 2.3*np.sin(44*a + l/13) - 6*p
            tone -= 11*np.maximum(0,pores)**7*(.5+.5*np.sin(l/14 + a*3))
            if cheek:
                tone -= 10*knot*np.cos(24*p + (l-1584)/15)
                tone -= 7*np.clip((l-1625)/70,0,1)
            if not cheek:
                tone -= 10*(hollow[1:]+hollow[:-1])
                tone += 12*np.exp(-((h[:-1]-593)/4)**2)*(np.abs(shoulder[:-1])<1)
            color = np.array(color)+tone[..., None]*[1.,.88,.62,.02]
        # Roll off the lower cheeks and pull in the toe. Keep a full comb.
        if cheek:
            vlimit = np.clip((h-656)/115,0,1)
            d *= 1 - .106*vlimit + .047*np.clip((h-739)/31,0,1)
            d *= 1 - .048*np.clip((h-619)/31,0,1)
        if crown:
            # The crown arches over the flat receiver walls.
            lift = np.clip((560-h)/(560-top),0,1)
            d *= np.sqrt(1-.93*lift**2)
            if recess is not None:
                d *= 1 + .035*np.exp(-((h-559)/8)**2)
                h = recess(u,h,d)
            # Fine mottling in the blued finish.
            shade = np.random.default_rng(82).normal(0,1.7,(len(data)-1,n,1))
            side = (h[:-1]+h[1:])*.5
            shade[:,:,0] += 13*np.exp(-((side-547)/3)**2)-16*np.clip((side-612)/5,0,1)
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
        (635,581,626,26,.8,0),(636,570,630,28,.73,1),
        (640,566,633,31,.65,1),(646,565,634,33,.68,0),
        (660,565,637,35.5,.7,0),(682,565,638.5,37,.69,0),
        (809,565,638,37.4,.69,0),(850,565,638,37.5,.69,0),
        (862,565,638,37.4,.7,0),(875,567,638,37.4,.7,0),
        (909,568,638,37.3,.7,0),(915,569,637.5,36.4,.7,0),
        (917,574,635,34,.72,0),(917.6,584,631,31,.78,0)
    ], WALNUT, n=64, grain=True, spacing=5)
    # Tang, saddle, thumb hollow, flared grip, comb and curved butt.
    m.body([
        (1276,557,628,27,.71,-19), (1282,554,631,29.6,.70,-16),
        (1300,561,634,28.7,.68,-12), (1325,573.6,640,27,.72,-12),
        (1348,584.6,655,26,.85,-12), (1365,591.5,671,26.7,.91,-12),
        (1377,595.3,692,28.9,.89,-14), (1385,596,708,29.6,.85,-16),
        (1391,595.6,710.5,30,.79,-16), (1400,594,708,29.5,.72,-17),
        (1411,589.5,701.5,28.2,.73,-8), (1424,582.4,696,26.9,.83,0),
        (1434,581,691,26,.91,0), (1447,581.3,689,26,.92,0),
        (1460,582,692,26.2,.91,0), (1500,584.6,707,27.4,.86,0),
        (1600,591.6,744,29.9,.80,-3), (1690,597.8,770.8,32,.77,-9),
        (1710,599.7,777,32.4,.76,-12)
    ], WALNUT, n=72, grain=True, spacing=7, cheek=True)
    m.body([(1709,599.7,777,32.7,.76,-12), (1715,600,779,32.9,.76,-12),
            (1725,600,781,32.3,.76,-12), (1730,601,781.9,30.6,.76,-12),
            (1733,603.5,780,27.5,.76,-12), (1734,607,777,25,.78,-12)], PAD, n=64, cheek=True)
    m.body([(1710,599.7,777.8,33,.76,-12),(1713.3,600,778.6,33,.76,-12)],
           TUBE, n=64, cheek=True)
    # A rounded end-grain face below the flared grip.
    angle = np.arange(40)*np.pi/20
    edges = []
    for drop, radius in ((-7,.83),(-4,1),(-1,.99),(-.1,.94),(.4,.88)):
        u = 1403 + radius*33*np.cos(angle)
        edges.append(np.stack((u,701.4-(u-1403)*.29+drop,23*radius*np.sin(angle)),-1))
    m.shell(np.array(edges), np.array([(146,97,57,24),(164,113,71,29),
                                       (194,144,95,32),(173,122,75,27)])[:,None])
    for h in (628,744):
        m.turned([(-2,7),(-1,7),(-.4,6.5),(.1,5.5),(.5,4)],
                 [GAP,GAP,LIP,STEEL],24,(1734-(h-607)*12/170,h,0))


def metalwork(m):
    # A dark inset at the end and a rolled, tapered outer skin.
    m.turned([(338,.3),(338,11.8),(316,11.8),(313.5,12.7),(313,13.6),
              (313.4,14.3),(314.8,15.5),(317,16),(635,16),(840,16),
              (861,16.3),(925,18.8),(985,20.1),(1009,20.1)],
             [GAP,GAP,DARK,STEEL,LIP,LIP,STEEL,TUBE,TUBE,TUBE,TUBE,TUBE,TUBE],48)
    # Lower tube, rolled end cap, ferrule and single encircling band.
    m.turned([(511.4,14),(512,16.5),(514,18.9),(521.2,19.1),(522,18.6),
              (523,19.4),(531,19.4),(534,18),(628,18),(629,19.7),
              (631,22.2),(635.5,23),(640,22),(920,18),(1009,18)],
             [DARK,LIP,STEEL,GAP,DARK,TUBE,DARK,TUBE,DARK,STEEL,TUBE,DARK,TUBE,TUBE],
             center=(0,603.8,0))
    m.turned([(510.4,3.7),(511.5,4.3)],GAP,20,(0,603.8,0))
    m.body([(531.8,542,622,20,.65,0),(533.6,539,625,22.2,.75,0),
            (535.5,538,626,23.2,.79,0),(552,538,626,23.2,.79,0),
            (555,539,625,22.6,.62,0),(556,541,623,20,.62,0)],STEEL,48)
    m.body([(628,568,590,8,.57,0),(631,566,594,12,.55,0),
            (639,564,594,15,.53,0)],DARK,20)
    m.body([(915,573,591,21,.53,0),(919,574,592,24,.44,0),
            (1006,573,592,25,.44,0)],DARK)
    m.body([(334,537,542,8,.6,0),(336,533,542,8,.55,0),
            (354,533,542,8,.53,0),(369,536,542,7,.55,0),
            (388,540,542,3,.7,0)],DARK,24)
    m.body([(339,530,536,2,.56,0),(341,525,536,3.4,.5,0),
            (351,525,536,3.4,.5,0),(355,533,536,2,.61,1)],STEEL,20)
    m.body([(864,537,542,8,.48,0),(869,536,542,10,.47,0),
            (894,533,542,11,.53,0),(911,534,542,12,.4,0)],DARK,24)
    for side in (-1,1):
        m.turned([(900,3.8),(902,5),(907,4.8),(908,4)],STEEL,16,(0,530,side*7.8))
    m.body([(1003.5,533,625,28,.52,0),(1006,532,626,29,.48,0),
            (1017,532,626,29.5,.48,0),(1023,532,626,29.5,.48,0),
            (1027,532,626,29.7,.50,0),(1040,533,623,29.4,.5,0),
            (1041,533,621,29,.5,0)], TUBE, crown=True)
    def groove(u,h,d):
        # The port sits off centre. Keep a strip of metal along the far rail.
        edge = np.minimum(np.minimum(u-1040,1152-u), np.minimum(29-d,d-16))
        return h + np.clip(edge*.45,0,1)*np.clip((556-h)/12,0,1)*7
    m.body([(1016,534,618,28,.56,0),(1023,534,619,29,.53,0),(1036,533,620,29,.51,0),
            (1041,533,621,29,.51,0),(1046,533,623,29,.50,0),(1086,533,623.5,29,.5,0),
            (1155,533.5,624,29.2,.5,0),(1159,533,624,29.2,.5,0),(1162,533,624,29.2,.5,0),
            (1195,532.8,624,29.3,.50,0),(1214,533,625,29.3,.52,0),
            (1230,536.3,624,29.4,.55,-3),(1258,544,625,29.6,.60,-12),
            (1278,552.4,625,29.5,.60,-18),(1282,554.5,625,28.9,.62,-21)],
           STEEL,72,spacing=6,recess=groove, crown=True)
    # Narrow bottom reveal and beveled dark insert.
    m.body([(1037,618,621,13,.5,0),(1043,618,624,20,.52,0),
            (1129,618,625,20,.52,0),(1138,618,625,14,.52,0)],GAP)
    m.body([(1053,621,625,9,.55,0),(1058,621,625.5,14,.52,0),
            (1126,621,626,14,.52,0),(1135,621,626,10,.52,0)],STEEL)
    m.turned([(1040,3),(1044,5.8),(1148,5.8),(1152,3)],
             [GAP,TUBE,GAP],28,(0,548,22))
    for x,z,r in [(1179,605.5,4.3),(1248,605.2,5.1)]:
        for sign in (-1,1):
            m.turned([(23*sign,r),(29.5*sign,r),(30*sign,r-.7),(30.7*sign,r-1.4),(31.2*sign,r-2.1)],
                     [GAP,GAP,LIP,TUBE],20,(x,z,0),axis=2)
            if sign<0:
                for faces in m.faces[-3:]:
                    faces[:,[0,1]]=faces[:,[1,0]]


def guard(m):
    m.body([(1034,613,622,12,.6,0),(1044,615,624,17,.53,0),
            (1054,618,623,17,.48,0),(1251,618,625,17,.5,0),
            (1264,619,630,16,.5,0)], TUBE)
    m.body([(1128,621,625,8,.55,0),(1135,623,628,10,.55,0),
            (1277,624,629,10,.55,0),(1289,625,630,7,.6,0),
            (1292,627,630,3,.75,0)], DARK,20)

    def strip(rows, color):
        # Paired edges along the curved band preserve the opening.
        q = sections([(i,*row) for i,row in enumerate(rows)], .5)
        _,a,b,c,d,w = q.T[:,:,None]
        angle = np.arange(16)*np.pi/8
        f = .5 + .5*signed_power(np.sin(angle),.47)
        m.shell(np.stack((a+(c-a)*f,b+(d-b)*f,w*signed_power(np.cos(angle),.5)),-1), color)

    strip([(1133,627,1201,626,9),(1155,632,1188,632,10),(1168,641,1182,641,10),
           (1174,661,1181,656,10),(1183,668,1187,665,10),(1196,674,1198,669,10),
           (1219,676,1219,671,10),(1238,674,1236,670,10),(1250,668,1246,666,10),
           (1259,657,1253,654,10),(1264,643,1254,645,10),(1273,632,1243,631,10),
           (1284,629,1231,625,10)], TUBE)
    strip([(1217,626,1237,626,5),(1229,634,1242,635,5),
           (1235,646,1243,646,4),(1234,658,1240,659,4),
           (1233,665,1236,666,3)], DARK)
    m.turned([(0,5.8),(3,5.8),(3.4,4.4),(3.7,3.8)], [GAP,LIP,TUBE],24,(1277,630,0),axis=1)
    for sign in (-1,1):
        m.turned([(0,4),(2,4),(3,3)], [GAP,LIP],16,(1259,635,sign*10-1.5),axis=2)


def shared_rifle(length, back, bore):
    m = Profile()
    furniture(m)
    metalwork(m)
    guard(m)
    return m.finish(length, back, bore)
