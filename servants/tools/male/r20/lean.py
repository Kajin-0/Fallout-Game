"""Costume-specific R20 fit fields on the verified R19 registrations.

Positions are metres in bind space. The fields below return millimetres.
The same coordinates drive every pose, view and resolution of an outfit.
"""
import numpy as np
from shape import apply, sparse, step, band, digest
import athletic

PARENT = dict(Metal=.97, Jacket=1.05, Leather=.98, Combat=.98)


def metal(x, y, z, arm, last, trial):
    # Independent leg, ribcage and arm studies.
    legs, ribs, arms = {
        'soft':   (.63, .48, .54),
        'medium': (1.12, .90, 1.05),
        'strong': (.95, 1.10, .91),
        'final':  (1.04, 1.05, .96),
    }[trial]
    a, side = abs(x), np.sign(x)
    # Work on the original leg centreline. Feather both sides separately,
    # leaving room inside the stride. Avoid the greave and the kneecap.
    cloth = step((.36-arm)/.25)
    outer = step((a-.135)/.109)
    inner = band(a,.012,.059,.086,.155)
    quad = band(z,.621,.722,.800,.971)*cloth
    front = step((y+.012)/.139)
    back = step((-.002-y)/.111)
    wide = step((a-.022)/.101)
    dx = side*legs*(11*inner*quad - 26*outer*quad)
    dy = legs*wide*cloth*(14*back*band(z,.596,.745,.813,.950)
                         -26*front*band(z,.630,.737,.803,.965))
    # Relieve the seat below the belt without tightening the waist.
    seat = band(z,.814,.928,.984,1.085)*cloth
    dy += legs*wide*12*back*seat
    dx += side*cloth*outer*(3*band(z,.973,1.010,1.025,1.081)
                              -7*legs*band(z,.826,.900,.922,1.004))
    # Fit the harness closer. Constant offsets on the broad faces of the
    # front and rear plates, blending across the side straps and stopping
    # short of the shoulder rims, belt and projecting shoulder hardware.
    front_plate = step((y+.010)/.091)
    rear_plate = step((-.019-y)/.093)
    shell = step((.243-a)/.067)*band(z,1.165,1.220,1.377,1.465)
    shell *= 1-step((a-.087)/.081)*step((z-1.313)/.063)
    dy += ribs*shell*(10*rear_plate-8*front_plate)
    # Shallow leather over the obliques and the exposed underarm wedge.
    flank = band(a,.133,.180,.212,.253)*band(y,-.155,-.070,.063,.124)
    web = band(z,1.301,1.339,1.355,1.403)
    dx -= ribs*side*flank*(20*web+11*band(z,1.157,1.206,1.278,1.350))
    # Ease the outside of the biceps, preserve the elbow break and keep
    # the inside off the ribs as the arm folds around the rifle.
    bicep = step((a-.243)/.047)*band(z,1.217,1.268,1.353,1.394)
    ax, ay = last[:2]
    dx -= arms*bicep*(.94*ax+side*4*step((a-.298)/.073))
    dy -= arms*bicep*(.85*ay+3*np.tanh((y+.093)/.053))
    dx += arms*side*band(a,.219,.260,.267,.322)*band(z,1.211,1.256,1.274,1.317)*6
    if trial == 'final':
        # Keep the leading quad at mid-stride and take a little more off
        # the high outer seam. Lengthen the lateral sweep below the pad.
        dy += 6*front*wide*cloth*band(z,.636,.726,.801,.969)
        dx -= side*outer*cloth*(5*band(z,.781,.895,.918,.997)
                                +4*band(z,.566,.660,.684,.730)*step((.081-y)/.057))
        # Recover some front depth in profile, undercut the arm at the
        # open side of the shirt, and soften the transition at the elbow.
        # The central breastplate is the contact plane on the forward fall.
        dy += ribs*8*shell*front_plate
        dy -= 5*band(a,.116,.177,.196,.236)*band(z,1.181,1.22,1.331,1.383)*band(y,.023,.064,.079,.120)
        dx -= 4*side*flank*band(z,1.172,1.221,1.257,1.312)
        dx -= 3*side*step((a-.304)/.069)*band(z,1.176,1.242,1.258,1.298)
    return dx, dy


def jacket(x, y, z, arm, last, trial):
    # The short sleeve, zipped panels and elbow patch are asymmetric.
    panel, sleeve, legs = {
        'soft':   (.54, .53, .60),
        'medium': (.87, .96, .99),
        'strong': (1.2, 1.1, 1.24),
        'final':  (.94, .86, .81),
    }[trial]
    a, side = abs(x), np.sign(x)
    flap = band(a,.009,.072,.127,.193)*step((y-.013)/.079)
    dy = -panel*12*flap*band(z,1.184,1.298,1.348,1.431)
    yoke = step((-.097-y)/.073)*band(z,1.220,1.310,1.364,1.422)
    dy += panel*8*yoke*step((.189-a)/.068)
    # Recover a little ease just over the seam and lead up to the pad.
    seam = band(a,.069,.163,.182,.227)
    dx = panel*side*seam*(3*band(z,1.156,1.200,1.205,1.257)
                          -13*band(z,1.211,1.281,1.331,1.390))
    # Roll into the cap on the covered side. Maintain the elbow patch.
    roll = step((-x-.218)/.099)*band(z,1.273,1.322,1.335,1.387)
    dx += sleeve*9*roll
    dy -= sleeve*6*roll*np.tanh((y+.104)/.060)
    # Taper the exposed arm through the elbow but not the glove or cuff.
    skin = step((x-.221)/.063)*band(z,1.176,1.248,1.277,1.322)
    dx -= sleeve*10*skin*step((x-.276)/.065)
    dy -= sleeve*6*skin*np.tanh((y+.101)/.060)
    # Keep the depth in profile. Lose lateral width in the front views.
    sweep = band(z,.647,.753,.818,.964)*step((.29-arm)/.21)
    dx += legs*side*sweep*(5*band(a,.018,.054,.088,.143)-14*step((a-.148)/.079))
    if trial == 'final':
        # Carry the shoulder slope into the elbow without shrinking the
        # whole sleeve. Preserve clearance at the rear standing seam.
        dx += 4*step((-x-.238)/.08)*band(z,1.268,1.289,1.305,1.354)
        dx += 3*skin*step((x-.276)/.065)*step((z-1.262)/.051)
        dy += 3*skin*step((y+.090)/.079)
        dx -= side*sweep*3*band(a,.017,.055,.087,.150)
        dx -= side*band(z,.840,.902,.925,.984)*step((a-.147)/.067)*4*step((.28-arm)/.18)
        corner = band(a,.112,.172,.220,.259)*step((-.024-y)/.056)*band(z,1.164,1.237,1.277,1.324)
        dx *= 1-corner
        dy *= 1-corner
    return dx, dy


def leather(x, y, z, arm, last, trial):
    taper, hide, leg = {
        'soft':   (.54, .52, .56),
        'medium': (.97, .88, .85),
        'strong': (1.20, 1.13, 1.07),
        'final':  (.99, .71, .81),
    }[trial]
    a, side = abs(x), np.sign(x)
    # Let the deltoid turn in beneath the shoulder rim. The outside
    # crest is higher than the inside. Retain a subtle forearm roll.
    outer = step((a-.276)/.084)
    high = band(z,1.209,1.277,1.306,1.366)*step((a-.229)/.059)
    fore = band(z,1.014,1.077,1.131,1.193)*step((a-.252)/.041)
    dx = -side*taper*(17*high*outer+6*fore*step((a-.289)/.095))
    dy = -taper*(6*high+4*fore)*np.tanh((y+.075)/.061)
    # Soften the angular transition from the back panel into the belt.
    # Avoid the front breastpiece and all three belt attachments.
    back = step((-.104-y)/.065)*step((.229-a)/.072)
    dy += hide*6*back*band(z,1.221,1.316,1.360,1.427)
    edge = band(a,.113,.171,.192,.239)
    dx += side*hide*edge*(4*band(z,1.175,1.212,1.219,1.26)
                          -9*band(z,1.233,1.267,1.273,1.305))
    # Preserve the entire diagonal strap band. The other leg has
    # a continuous long sweep down to the crease at the knee.
    loose = band(z,.568,.686,.792,.959)
    strapped = (band(z,.820,.866,.881,.974)+.65*band(z,.552,.617,.638,.690))
    quad = leg*np.where(x>0,strapped,loose)*step((.30-arm)/.25)
    dx -= side*quad*(14*step((a-.146)/.089)-5*band(a,.017,.057,.079,.158))
    dy -= quad*step((a-.079)/.062)*6*step((y+.005)/.124)
    if trial == 'final':
        # Soften the break at the elbow and keep the forearm from
        # reading hollow from behind. Hold the back edge of the strap.
        dy += 2.5*fore*np.tanh((y+.075)/.061)
        dx -= side*4*outer*band(z,1.177,1.225,1.233,1.278)
        dx *= 1-.41*step((x-.042)/.081)*step((.716-z)/.065)
        dy *= 1-.65*step((.980-z)/.064)
        # The back of the left arm meets the side in the low shot.
        # Leave that underside and the opposing patch of hide in place.
        touch = step((-x-.135)/.059)*band(z,1.175,1.226,1.352,1.398)
        back_fold = step((-.071-y)/.066)
        rib_fold = step((.265-a)/.043)*step((.101-y)/.051)
        free = 1-touch*np.maximum(back_fold,rib_fold)
        dx *= free
        dy *= free
    return dx, dy


def combat(x, y, z, arm, last, trial):
    sleeve, hip, knee = {
        'soft':   (.64, .50, .54),
        'medium': (.97, .94, 1.),
        'strong': (1.22, 1.25, 1.19),
        'final':  (1.06, 1.14, .94),
    }[trial]
    a, side = abs(x), np.sign(x)
    # The reference fills the opposite sleeve higher under the rim.
    # Keep the shell, pack, gauntlet and shoulder guard unchanged.
    cap = band(z,1.247,1.314,1.337,1.404)*step((a-.230)/.092)
    cuff = band(z,1.229,1.260,1.272,1.308)
    dx = side*sleeve*(np.where(x<0,13.,4.)*cap-5*cuff*step((a-.267)/.067))
    dy = sleeve*cap*np.where(x<0,-5*step((-.080-y)/.073),3*step((y+.086)/.063))
    # Unpinch the upper trousers, letting them fall from the belt.
    lower = step((.29-arm)/.20)
    outer = step((a-.124)/.099)*lower
    dx += side*hip*outer*10*band(z,.870,.985,1.018,1.075)
    seat = step((a-.058)/.083)*lower*band(z,.756,.905,.968,1.058)
    dy -= hip*seat*10*step((-.029-y)/.085)
    # Remove the isolated bulge above the knee and carry the fabric
    # further through the fold, stopping well before the boot rim.
    low = band(z,.535,.606,.641,.712)
    high = band(z,.617,.720,.755,.866)
    dx += side*outer*knee*(8*low-7*high)
    dy += knee*step((a-.083)/.056)*lower*(step((y-.006)/.104)*(6*low-6*high)
                                          -5*low*step((-.012-y)/.069))
    if trial == 'final':
        # Hold lateral depth on the trailing leg. The crease should
        # change slope gradually, without a second bulge at the knee.
        dx += side*outer*(4*high-2*low+3*band(z,.778,.851,.883,.947))
        dy -= 2*lower*step((a-.067)/.099)*step((-.019-y)/.074)*high
        # Round the outside sleeve, fading into both guards.
        dx -= 4*step((-x-.271)/.060)*band(z,1.243,1.281,1.302,1.345)
        dy *= 1-step((x-.187)/.059)*step((z-1.202)/.058)
    return dx, dy


FIELDS = dict(Metal=metal, Combat=combat, Leather=leather, Jacket=jacket)


def compose(name, v, w, faces, strength=1., trial='final'):
    prior = athletic.compose(name, v, w, faces, PARENT[name])
    parent = apply(v, prior)
    previous = athletic.slider(v, prior, 0)
    last = (parent.astype(float)-previous).T*1000
    x, y, z = parent.astype(float).T
    dx, dy = FIELDS[name](x, y, z, w[:,4:12].sum(1), last, trial)
    d = np.column_stack((dx,dy,np.zeros_like(z)))*(.001*strength)
    d = athletic.guard(parent, d, faces)
    result = (parent+d).astype(v.dtype)
    ids = np.flatnonzero(np.any((result!=v)|(parent!=v),axis=1)).astype('i')
    return dict(ids=ids, original=v[ids], offset=result[ids].astype(float)-v[ids],
                parent=parent[ids], basis=digest(v), r19=digest(parent),
                shaped=digest(result), strength=strength, trial=trial)


def slider(v, patch, value):
    assert digest(v)==str(patch['basis'])
    ids = patch['ids']
    out = v.copy()
    end = patch['original'].astype(float)+patch['offset']
    start = patch['parent'].astype(float)
    out[ids] = start+value*(end-start)
    if value in (0,1):
        assert digest(out)==str(patch['shaped' if value else 'r19'])
    return out
