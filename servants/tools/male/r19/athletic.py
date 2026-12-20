"""Local R19 offsets on the verified R18 fit, measured in metres in bind space."""
import numpy as np
from shape import apply, sparse, step, band, digest

PARENT = dict(Metal=.98, Jacket=.87, Leather=.94, Combat=.90)

def surface_field(name, v18, w, trial):
    x, y, z = v18.astype(float).T
    a, side = abs(x), np.sign(x)
    dx, dy = np.zeros_like(x), np.zeros_like(x)
    # Use smooth ramps in physical space. No dependence on a camera or pose.
    arm_bones = w[:, 4:12].sum(1)
    trouser = step((.35-arm_bones)/.30)
    thigh = trouser * step((a-.015)/.070)
    if name == 'Metal':
        # Scalloped pauldron rims end above 1.39. The side harness is
        # below 1.31. The small exposed wedge between them can flare.
        lat = band(z, 1.303, 1.348, 1.36, 1.408)*band(a, .175, .199, .209, .236)
        dx += side*10*lat*band(y, -.129, -.080, .039, .108)
        # The peak on the rear head of the triceps sits above the biceps.
        arm = step((a-.248)/.05)
        outside = step((a-(.271-.32*(z-1.286)))/.092)
        crest = band(z, 1.211, 1.306, 1.331, 1.397)
        back = step((-.055-y)/.083)
        front = step((y+.086)/.077)
        dx += side*arm*(23*outside+3*back)*crest
        dy -= 15*arm*back*band(z, 1.218, 1.306, 1.34, 1.394)
        dy += 15*arm*front*band(z, 1.209, 1.268, 1.297, 1.375)
        # Define the break before the forearm without contacting the cuffs.
        elbow = band(z, 1.149, 1.193, 1.206, 1.265)*arm
        dx -= side*10*elbow*step((a-.318)/.070)
        dy -= 8*elbow*np.tanh((y+.102)/.057)
        # Natural waist just inside the belt. Keep the hip and seat.
        waist = band(z, .938, 1.013, 1.020, 1.084)*trouser
        dx -= side*14*step((a-.061)/.122)*waist
        dy -= 8*step((y-.027)/.083)*waist
        # Long lateral sweep into the padded knee, more anterior projection
        # at mid-thigh and a shallow posterior curve below the seat.
        quad = band(z, .558, .693, .751, .950)*thigh
        lateral = step((a-.154)/.098)
        dx += side*17*quad*lateral
        dy += 20*quad*step((y-.001)/.121)
        dy -= 9*thigh*step((-.008-y)/.096)*band(z, .610, .755, .819, .971)
        dx -= side*6*band(a, .028, .087, .094, .170)*quad
        if trial == 'final':
            # Keep the exterior sweep long and the inside of the biceps free.
            # Ease back the short round bulge seen against the cuff in motion.
            taper = band(z, 1.190, 1.296, 1.342, 1.394)
            dx += side*arm*((19*outside+1.5*back)*taper-(23*outside+3*back)*crest)
            dx += side*5*elbow*step((a-.318)/.070)
            dy += 4*elbow*np.tanh((y+.102)/.057)
            dy += 5*arm*back*band(z, 1.218, 1.306, 1.34, 1.394)
            dy -= 5*arm*front*band(z, 1.209, 1.268, 1.297, 1.375)
            # Blend the back into the exposed rib wedge. Stay off the straps.
            dx -= side*10*lat*band(y, -.129, -.080, .039, .108)
            web = band(z, 1.303, 1.347, 1.355, 1.403)*band(a,.159,.200,.211,.262)
            dx += side*11*web*band(y, -.129, -.080, .039, .108)
            dx += side*3*step((a-.061)/.122)*waist
            shift = band(z, .622, .734, .779, .953)*thigh
            dx += side*(17*lateral-6*band(a,.028,.087,.094,.170))*(shift-quad)
            dy += (19*shift-20*quad)*step((y-.001)/.121)
    elif name == 'Jacket':
        # Keep the central fastening quiet. The lapel and yoke fall onto
        # the same soft ramp as the surrounding panel without a hard step.
        panel = step((.238-a)/.085)
        breast = band(a, .002, .065, .125, .191)*step((y-.003)/.076)
        dy += 20*breast*band(z, 1.188, 1.30, 1.348, 1.445)
        dy -= 14*panel*band(z, 1.214, 1.343, 1.386, 1.475)*step((-.115-y)/.076)
        flank = band(a, .065, .158, .182, .245)
        dx += side*17*flank*band(z, 1.226, 1.307, 1.348, 1.414)
        cinch = band(z, 1.155, 1.202, 1.210, 1.278)*flank
        dx -= side*11*cinch
        dy += 7*cinch*step((-.083-y)/.086)
        dy -= 6*cinch*step((y-.021)/.072)
        # Right arm emerges from the short sleeve. Keep studs and
        # elbow cap on the opposite long sleeve at rest.
        skin = step((x-.217)/.062)
        roll = skin*band(z,1.188,1.254,1.272,1.322)
        dx += 16*roll*step((x-.268)/.066)
        dy += roll*(11*step((y+.101)/.060)-9*step((-.111-y)/.077))
        elbow = skin*band(z,1.115,1.165,1.185,1.24)
        dx -= 7*elbow*step((x-.315)/.062)
        dy -= 4*elbow*np.tanh((y+.125)/.050)
        sleeve = step((-x-.220)/.066)*band(z,1.264,1.310,1.333,1.396)
        dx -= 12*sleeve*step((-x-.250)/.086)
        dy += 9*sleeve*np.tanh((y+.111)/.053)
        # Ease the trouser fronts up to but clear of the knee guards.
        cloth = thigh*band(z,.657,.732,.780,.930)
        dy += 9*cloth*step((y-.002)/.113)
        dx += side*8*cloth*step((a-.153)/.095)
        if trial == 'final':
            # Slight relief where the narrow sleeve turns toward the elbow.
            # Avoid scooping the seam at the pocket.
            dx -= 3*roll*step((x-.268)/.066)
            dx += side*3*cinch
            dy -= 3*breast*band(z, 1.188, 1.30, 1.348, 1.445)
            # Keep the outer shoulder cap outside the soft sleeve.
            dx += 12*sleeve*step((-x-.250)/.086)*step((z-1.328)/.033)
            dy -= 9*sleeve*np.tanh((y+.111)/.053)*step((z-1.328)/.033)
            # The trailing inside of the right sleeve sweeps past the
            # rear side panel. Fade the rib and yoke away from that fold.
            relief = step((x-.074)/.071)*step((-.021-y)/.047)*band(z,1.188,1.263,1.369,1.47)
            dx *= 1-relief
            dy *= 1-relief
            # The opposite seam rests on the ground in the forward fall.
            fold = band(a,.139,.190,.226,.261)*band(z,1.171,1.235,1.273,1.326)*step((-.01-y)/.057)
            dx *= 1-fold
            dy *= 1-fold
    elif name == 'Leather':
        # Only the soft edges of the abdominal hide and the back. Keep
        # the breastplate perimeter, pockets and the belt attachments.
        flank = band(a,.087,.152,.184,.222)
        waist = band(z,1.183,1.218,1.222,1.276)*flank
        dx -= side*11*waist
        dy -= 6*step((y-.039)/.099)*waist
        spine = step((-.111-y)/.057)*band(z,1.202,1.329,1.385,1.479)
        dy -= 12*step((.237-a)/.081)*spine
        dx += side*12*band(a,.062,.169,.205,.258)*spine
        # Preserve air in the armpit. Lengthen the posterior head
        # and bring out the front of the biceps lower down.
        skin = step((a-.263)/.048)
        outer = step((a-.290)/.077)
        dx += side*16*outer*band(z,1.218,1.291,1.318,1.377)
        dy -= 11*skin*step((-.087-y)/.071)*band(z,1.218,1.302,1.315,1.375)
        dy += 10*skin*step((y+.067)/.076)*band(z,1.215,1.272,1.29,1.365)
        # Reduce the parallel-sided forearm below the elbow.
        taper = skin*band(z,1.025,1.089,1.155,1.238)
        dx -= side*10*taper*step((a-.311)/.079)
        dy -= 6*taper*np.tanh((y+.077)/.052)
        dx -= side*6*outer*band(z,1.165,1.199,1.204,1.263)
        # Leave the full diagonal strap on the right in place, with
        # separate ramps above and below it. The other side sweeps through.
        upper = band(z,.822,.866,.881,.986)
        lower = band(z,.570,.632,.643,.694)
        quad = thigh*np.where(x>0, .78*(upper+lower), band(z,.593,.714,.784,.968))
        dx += side*14*quad*step((a-.145)/.095)
        dy += 16*quad*step((y+.003)/.105)
        dy -= 7*quad*step((-.009-y)/.085)
        if trial == 'final':
            # Roll off before the rear pad rivet and the lower edge of
            # the shoulder band. Let the thigh strap define the leg break.
            rim = step((a-.108)/.070)*step((z-1.310)/.061)
            dx *= 1-rim
            dy *= 1-rim
            fade = .39*step((.735-z)/.046)*step((x-.015)/.070)
            dx *= 1-fade
            dy *= 1-fade
            dx += side*3*outer*band(z,1.165,1.199,1.204,1.263)
            # Let the inseam slide past the other leg on the rifle stride.
            dy *= 1-step((.133-a)/.067)*step((1.042-z)/.063)
    elif name == 'Combat':
        # Independent sleeve contours between cuff lip and shoulder shell.
        # The near arm and far arm do not have the same anterior offset.
        sleeve = step((a-.244)/.055)
        roll = band(z,1.249,1.318,1.345,1.413)*sleeve
        dx += side*21*roll*step((a-.247)/.087)
        mid = np.where(x>0,-.100,-.060)
        dy -= 13*roll*step((mid-y)/.072)
        dy += 14*sleeve*step((y-mid)/.075)*band(z,1.248,1.298,1.327,1.398)
        # Support the shell from below. Use a small side tuck just under
        # the belt and leave the vertical keepers and crotch unmodified.
        hip = trouser*band(z,.944,1.005,1.025,1.081)
        dx -= side*10*hip*step((a-.114)/.073)
        seat = thigh*band(z,.782,.901,.943,1.065)
        dy -= 12*seat*step((-.042-y)/.085)
        # Lateral and anterior heads have different apex heights.
        vastus = thigh*band(z,.606,.728,.782,.959)
        dx += side*17*vastus*step((a-.151)/.092)
        dy += 20*thigh*step((y-.003)/.111)*band(z,.620,.758,.808,.983)
        dy -= 9*vastus*step((-.006-y)/.085)
        if trial == 'final':
            # The bunched knee needs a longer transition to the quadriceps.
            # Keep the two inner cloth faces from crowding on the stride.
            leg = step((1.138-z)/.067)
            dx *= 1-.24*leg*step((.987-z)/.089)
            dy *= 1-.25*leg
            dy *= 1-step((.14-a)/.070)*leg
            # Ease the break where the sleeve approaches the guard.
            dx -= side*4*roll*step((a-.247)/.087)*step((1.345-z)/.058)
            # When carrying a rifle, the rear of the right sleeve folds
            # against the shell. The opposite front folds during a fall.
            rear = step((x-.207)/.044)*step((-.079-y)/.065)
            inside = step((-x-.207)/.044)*step((y+.089)/.088)
            compression = step((z-1.197)/.065)*(.88*rear+.75*inside*step((z-1.271)/.080))
            rim = step((z-1.347)/.046)
            dx *= (1-compression)*(1-rim)
            dy *= (1-compression)*(1-rim)
    else:
        raise KeyError(name)
    return .001*np.column_stack([dx,dy,np.zeros_like(z)])


def guard(v, d, faces):
    """Keep a locally affine displacement over thin, nearly collinear triangles."""
    if faces is None:
        return d
    out = d.copy()
    f = faces[np.any(np.any(d[faces]!=0, axis=2), axis=1)]
    def normals(a):
        u,b,c = a[f].astype(float).transpose(1,0,2)
        return np.cross(b-u,c-u)
    a = normals(v)
    area = (a*a).sum(1)
    for _ in range(8):
        b = normals((v+out).astype(v.dtype))
        ratio = (a*b).sum(1)/np.maximum(area, 1e-28)
        bad = f[((ratio < .40) | (ratio > 1.85)) & (area > 1.e-18)]
        if not len(bad):
            return out
        for tri in bad:
            p = v[tri].astype(float)
            k = np.argmax(np.linalg.norm(np.roll(p,1,0)-np.roll(p,-1,0),axis=1))
            i,j,h = tri[k],tri[(k+1)%3],tri[(k+2)%3]
            e = v[h].astype(float)-v[j]
            t = np.clip((v[i]-v[j])@e/(e@e),0,1)
            if np.any(d[i]):
                out[i] = (1-t)*out[j]+t*out[h]
    raise ArithmeticError('Inspect local ramp near '+str(bad[:3]))


def compose(name, v, w, faces, strength, trial='final'):
    # Retain both reference states. A renderer consumes the combined offset
    # once from the original. The optional second slider is relative to R18.
    before = apply(v,sparse(name,v,w,PARENT[name]))
    d = guard(before, surface_field(name,before,w,trial)*strength, faces)
    result = (before+d).astype(v.dtype)
    ids = np.flatnonzero(np.any((result!=v)|(before!=v),axis=1)).astype('i')
    return dict(ids=ids, original=v[ids], offset=result[ids].astype(float)-v[ids],
                parent=before[ids], basis=digest(v), r18=digest(before),
                shaped=digest(result), strength=strength, trial=trial)


def slider(v, patch, value):
    assert digest(v)==str(patch['basis'])
    ids = patch['ids']
    out = v.copy()
    end = patch['original'].astype(float)+patch['offset']
    start = patch['parent'].astype(float)
    out[ids] = start+value*(end-start)
    if value in (0,1):
        assert digest(out)==str(patch['shaped' if value else 'r18'])
    return out
