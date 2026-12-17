"""Render the 3D Radscorpion (Shift14_Radscorpion.blend) across all 204 Fallout 2 Adult Radscorpion poses
and pack into build33/art/adult.webp + build33/art/frames.json (exact Build 31 schema).
Run with Blender 4.3+:
  blender -b -t 8 /home/User/lastdraw-15-build/Shift14_Radscorpion.blend -P render_rad3d.py -- [--preview]
"""
import bpy, sys, os, time, json, math
import numpy as np
from math import pi, sin, cos, radians
from mathutils import Vector as V

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREVIEW = '--preview' in args

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
ART_DIR = os.path.join(OUT_DIR, 'art')
PROOF_DIR = os.path.join(OUT_DIR, 'proof')
TMP_DIR = os.path.join(OUT_DIR, 'tmp_frames')
os.makedirs(ART_DIR, exist_ok=True)
os.makedirs(PROOF_DIR, exist_ok=True)
os.makedirs(TMP_DIR, exist_ok=True)

s = bpy.context.scene
cam = s.camera

# 1. Remove shape keys & decimate raw 860k Meshy geometry to crisp ~75k verts (11x faster Cycles BVH sync, identical at 200px)
def prep_mesh(name, ratio):
    o = bpy.data.objects[name]
    bpy.context.view_layer.objects.active = o
    # Bake exact 'Rest' coordinates into mesh before dropping shape keys
    if o.data.shape_keys:
        co = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
        o.data.shape_keys.key_blocks['Rest'].data.foreach_get('co', co)
        o.shape_key_clear()
        o.data.vertices.foreach_set('co', co)
        o.data.update()
    if o.animation_data:
        o.animation_data_clear()
    mod = o.modifiers.new('Dec33', 'DECIMATE')
    mod.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=mod.name)
    for poly in o.data.polygons:
        poly.use_smooth = True
    co = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
    o.data.vertices.foreach_get('co', co)
    p = co.reshape(-1, 3).copy()
    # Convert to rad.py local space: pincers at -Y, tail at +Y, feet at Z=0
    p[:, :2] *= -1.0
    p[:, 2] -= p[:, 2].min()
    return o, p

t0 = time.time()
objs = [
    prep_mesh('Adult | Carapace, pincers and stinger', 0.085),
    prep_mesh('Pair 1', 0.14),
    prep_mesh('Pair 3', 0.14),
]
print(f"Prepped 3D meshes in {time.time()-t0:.2f}s:", [(o.name, len(p)) for o, p in objs])

# 2. Create organic 3D glossy dark-crimson blood puddle mesh for 'bleed' & 'pool' poses
def create_blood_pool():
    # Subdivided organic irregular puddle right on ground plane (z = 0.005)
    n_rad = 48
    verts = [(0.0, 0.0, 0.006)]
    faces = []
    # Multi-ring smooth organic puddle contour
    rings = [0.35, 0.70, 1.00]
    for ri, r_frac in enumerate(rings):
        for k in range(n_rad):
            ang = 2.0 * pi * k / n_rad
            # Asymmetric organic Fallout 2 blood pool shape
            lobe = (
                1.0
                + 0.22 * sin(2 * ang + 0.5)
                + 0.14 * cos(3 * ang - 0.8)
                + 0.08 * sin(5 * ang + 1.1)
            )
            rx = 0.62 * lobe * r_frac
            ry = 0.82 * lobe * r_frac
            x = rx * cos(ang) + 0.04
            y = ry * sin(ang) - 0.04
            z = 0.008 if ri < 2 else 0.002
            verts.append((x, y, z))
    # Center fan
    for k in range(n_rad):
        faces.append((0, 1 + k, 1 + (k + 1) % n_rad))
    # Outer rings
    for ri in range(len(rings) - 1):
        b0 = 1 + ri * n_rad
        b1 = 1 + (ri + 1) * n_rad
        for k in range(n_rad):
            kn = (k + 1) % n_rad
            faces.append((b0 + k, b1 + k, b1 + kn, b0 + kn))
    me = bpy.data.meshes.new('BloodPool33')
    me.from_pydata(verts, [], faces)
    me.update()
    for poly in me.polygons:
        poly.use_smooth = True
    mat = bpy.data.materials.new('BloodPoolMat33')
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (0.065, 0.002, 0.002, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.24
        if 'Specular IOR Level' in bsdf.inputs:
            bsdf.inputs['Specular IOR Level'].default_value = 0.32
        if 'Coat Weight' in bsdf.inputs:
            bsdf.inputs['Coat Weight'].default_value = 0.12
    me.materials.append(mat)
    ob = bpy.data.objects.new('BloodPool33', me)
    s.collection.objects.link(ob)
    ob.hide_render = True
    return ob

blood_obj = create_blood_pool()

# 3. Mathematical 3D pose deformation engine matching all Fallout 2 Adult Radscorpion pose groups
def smooth(v):
    u = np.clip(v, 0.0, 1.0)
    return u * u * (3.0 - 2.0 * u)

# Tail spline parameterization from rad.py (exact rest centerline of the 3D scorpion's segmented tail)
TAIL_ANG = np.array([-1.45, -1.0, -0.6, 0.0, 0.5, 1.0, 1.55, 2.08, 2.62, 3.13, 3.63])
TAIL_YC  = np.array([0.55, 0.69, 0.798, 0.855, 0.79, 0.688, 0.46, 0.27, 0.19, 0.178, 0.24])
TAIL_ZC  = np.array([0.301, 0.35, 0.51, 0.76, 1.0, 1.134, 1.21, 1.175, 1.06, 0.94, 0.79])
# Compute arc-length & tangent angles along the rest tail centerline
_dy = np.gradient(TAIL_YC)
_dz = np.gradient(TAIL_ZC)
TAIL_DS = np.hypot(_dy, _dz)
TAIL_S = np.concatenate([[0.0], np.cumsum(0.5 * (TAIL_DS[:-1] + TAIL_DS[1:]))])
TAIL_THETA0 = np.arctan2(_dz, _dy) # tangent angle in (Y, Z) plane along rest tail

def deform_tail_spline(Y, Z, y, z, target_thetas, blend):
    """Smoothly re-pose the segmented 3D tail along an arbitrary target curvature curve (zero kinks/stretching)."""
    phi = np.arctan2(z - 0.786, y - 0.48)
    phase = np.where((phi < 0.0) & (y < 0.411) & (z > 0.58), phi + 2.0 * pi, phi)
    # Integrate target centerline from tail root (0.55, 0.301) preserving exact arc lengths
    ny = np.empty_like(TAIL_YC)
    nz = np.empty_like(TAIL_ZC)
    ny[0], nz[0] = TAIL_YC[0], TAIL_ZC[0]
    for k in range(1, len(TAIL_ANG)):
        ds = TAIL_S[k] - TAIL_S[k - 1]
        tm = 0.5 * (target_thetas[k - 1] + target_thetas[k])
        ny[k] = ny[k - 1] + ds * cos(tm)
        nz[k] = nz[k - 1] + ds * sin(tm)
    # Local cross-section offset (u, v) rotated by delta tangent angle (target - rest)
    dtheta = target_thetas - TAIL_THETA0
    # Wrap dtheta smoothly to avoid 2pi jumps
    dtheta = (dtheta + pi) % (2 * pi) - pi
    u = y - np.interp(phase, TAIL_ANG, TAIL_YC)
    v = z - np.interp(phase, TAIL_ANG, TAIL_ZC)
    dt = np.interp(phase, TAIL_ANG, dtheta)
    ct, st = np.cos(dt), np.sin(dt)
    r = blend * smooth((z - 0.30) / 0.20) * smooth((y - 0.30) / 0.18 + (z - 0.42) * 4.0)
    Y[:] = Y * (1.0 - r) + r * (np.interp(phase, TAIL_ANG, ny) + u * ct - v * st)
    Z[:] = Z * (1.0 - r) + r * (np.interp(phase, TAIL_ANG, nz) + u * st + v * ct)

# Target tail tangent angle profiles (radians in Y-Z plane, where +Y = backward, -Y = forward, +Z = up)
# Rest tail starts pointing back-up (~0.3 rad), curves up (1.57), arcs forward (3.14), tips down-forward (-2.1)
TAIL_STRETCH_BACK = np.array([0.24, 0.18, 0.15, 0.14, 0.18, 0.26, 0.38, 0.52, 0.68, 0.85, 1.02])
TAIL_VERTICAL_UP  = np.array([0.88, 1.18, 1.40, 1.54, 1.64, 1.70, 1.74, 1.80, 1.92, 2.08, 2.32])
# Exact forward horizontal strike over the carapace (matches Fallout 2 Frame 3!)
TAIL_STRIKE_FWD   = np.array([1.35, 1.92, 2.42, 2.78, 3.04, 3.16, 3.24, 3.30, 3.38, 3.52, 3.74])
TAIL_RECOIL_HIGH  = np.array([0.75, 1.12, 1.50, 1.85, 2.15, 2.42, 2.68, 2.95, 3.25, 3.55, 3.85])
TAIL_CROUCH_TUCK  = np.array([0.22, 0.48, 0.92, 1.48, 2.05, 2.55, 2.92, 3.25, 3.55, 3.90, 4.25])

def rot_yz(Y, Z, cy, cz, angle):
    dy, dz = Y - cy, Z - cz
    ca, sa = cos(angle), sin(angle)
    return cy + dy * ca - dz * sa, cz + dy * sa + dz * ca

def rot_xz(X, Z, cx, cz, angle):
    dx, dz = X - cx, Z - cz
    ca, sa = cos(angle), sin(angle)
    return cx + dx * ca - dz * sa, cz + dx * sa + dz * ca

def pose_verts(p, j, kind, idx):
    """Return deformed vertices in Blender world space (front = +Y after final xy negation)."""
    x, y, z = p.T
    w = np.abs(x)
    sign = np.sign(x)
    q = p.copy()
    X, Y, Z = q.T

    # Masks matching rad.py geometry
    if j == 0:
        pair = np.where(y > 0.30, 3, 1)
        leg = smooth((w - 0.165) / 0.147) * ((y > -0.019) & (z < 0.41))
        leg *= np.where(y > 0.30, smooth((w - 0.115) / 0.205), 1.0)
        pincers = smooth((w - 0.12) / 0.205) * smooth((-y - 0.09) / 0.15)
        tail = smooth((y - 0.43) / 0.32 + (z - 0.35) * 1.65) * smooth((z - 0.27) / 0.24 + smooth((y - 0.5) / 0.33))
    else:
        pair = 0 if j == 1 else 2
        leg = smooth((w - 0.175) / 0.17)
        pincers = None
        tail = None
    rear = (pair == 3)
    stride = leg * smooth((w - 0.18) / np.where(rear, 0.21, 0.377))
    foot = leg * smooth((0.285 - z) / 0.24)

    if kind == 'walk':
        a = idx * pi / 4.0
        phase = a + pi * (pair + (x > 0)) - 0.23 * pair
        u = (phase / (2.0 * pi)) % 1.0
        swing = np.maximum(np.sin(2.0 * pi * (u - 0.5)), 0.0)
        Y += stride * (0.132 - 0.264 * (1.0 - np.abs(u * 2.0 - 1.0)))
        Z += leg * (0.025 + foot * 0.064) * swing
        X += sign * stride * 0.045 * swing
        Z += (1.0 - foot) * (0.011 * cos(2 * a) + 0.014 * x * sin(a))
        X += (1.0 - foot) * 0.014 * sin(a)
        if j == 0:
            Y -= pincers * (0.04 * cos(a) * sign)
            Z += pincers * (0.03 * sin(a + 0.4) * sign)
            theta = tail * (0.047 * sin(a - 0.7))
            Y[:] = 0.58 + (Y - 0.58) * np.cos(theta) - (Z - 0.3) * np.sin(theta)
            Z[:] = 0.3 + (y - 0.58) * np.sin(theta) + (Z - 0.3) * np.cos(theta)
            X += tail * (0.075 * np.cos(a - 0.42 * z))

    elif kind == 'strike':
        # 11-frame classic Fallout 2 Adult Radscorpion tail strike:
        # 0: anticipate back | 1: stretched low back | 2: whipped straight up | 3: CONTACT horizontal slam forward!
        # 4: hold/recoil forward | 5-7: arc back overhead | 8-10: return smoothly to arched neutral
        if j == 0:
            if idx == 0:
                th = 0.55 * TAIL_THETA0 + 0.45 * TAIL_STRETCH_BACK
                deform_tail_spline(Y, Z, y, z, th, 1.0)
                Z -= (1.0 - foot) * 0.03
                Y += pincers * 0.05
            elif idx == 1:
                deform_tail_spline(Y, Z, y, z, TAIL_STRETCH_BACK, 1.0)
                Z -= (1.0 - foot) * 0.06
                Y += pincers * 0.07; X += pincers * sign * 0.05; Z += pincers * 0.06
            elif idx == 2:
                deform_tail_spline(Y, Z, y, z, TAIL_VERTICAL_UP, 1.0)
                Z -= (1.0 - foot) * 0.04
                Y -= pincers * 0.04; X -= pincers * sign * 0.06; Z += pincers * 0.12
            elif idx == 3:
                # Peak forward horizontal strike!
                deform_tail_spline(Y, Z, y, z, TAIL_STRIKE_FWD, 1.0)
                Y -= (1.0 - foot) * 0.12
                Z -= (1.0 - foot) * 0.06
                Y -= pincers * 0.10; X -= pincers * sign * 0.10; Z -= pincers * 0.05
            elif idx == 4:
                th = 0.78 * TAIL_STRIKE_FWD + 0.22 * TAIL_RECOIL_HIGH
                deform_tail_spline(Y, Z, y, z, th, 1.0)
                Y -= (1.0 - foot) * 0.09
                Z -= (1.0 - foot) * 0.04
                Y -= pincers * 0.07; X -= pincers * sign * 0.07
            else:
                # Frames 5..10 smoothly return from high recoil to Rest
                t = (idx - 4) / 6.0  # 1/6 .. 1.0
                if t < 0.45:
                    u = t / 0.45
                    th = (1 - u) * (0.5 * TAIL_STRIKE_FWD + 0.5 * TAIL_RECOIL_HIGH) + u * TAIL_RECOIL_HIGH
                else:
                    u = (t - 0.45) / 0.55
                    u = u * u * (3 - 2 * u)
                    th = (1 - u) * TAIL_RECOIL_HIGH + u * TAIL_THETA0
                deform_tail_spline(Y, Z, y, z, th, 1.0 - 0.15 * (t == 1.0))
                Y -= (1.0 - foot) * 0.05 * (1.0 - t)
        else:
            # Brace legs slightly during strike lunge
            lunge = [0.0, 0.03, -0.02, -0.08, -0.05, -0.03, -0.01, 0, 0, 0, 0][idx]
            Y += (1.0 - foot) * lunge

    elif kind == 'hit':
        # 6-frame Fallout 2 Hit recoil (Frame 0-1: rear up & fling pincers up wide; 2-4: settle; 5: neutral Rest!)
        amt = [0.85, 1.0, 0.65, 0.35, 0.12, 0.0][idx]
        if amt > 0.0:
            # Pitch entire body upward around rear legs (y=0.35, z=0.05) — keeps rear feet planted!
            pitch = -0.46 * amt  # lifts -Y front up into +Z!
            body_w = np.clip(1.0 - foot * np.where(y > 0.15, 0.9, 0.25), 0.0, 1.0)
            ny, nz = rot_yz(Y, Z, 0.38, 0.04, pitch)
            Y[:] = Y + (ny - Y) * body_w
            Z[:] = Z + (nz - Z) * body_w
            Y += 0.10 * amt * (1.0 - foot)
            if j == 0:
                Z += pincers * (0.28 * amt)
                X += pincers * sign * (0.22 * amt)
                Y += pincers * (0.14 * amt)
                # Tail whips slightly back from impact
                th = (1.0 - 0.45 * amt) * TAIL_THETA0 + (0.45 * amt) * TAIL_STRETCH_BACK
                deform_tail_spline(Y, Z, y, z, th, 0.75 * amt)

    elif kind == 'dodge':
        # 5-frame Fallout 2 Dodge / Pincer Claw Advance (0=neutral -> 4=low crouch + pincers thrust & snap forward!)
        u = idx / 4.0
        crouch = smooth(u)
        Z[:] = Z * (1.0 - 0.17 * crouch)
        Y -= (1.0 - foot) * (0.09 * crouch)
        X += sign * stride * (0.05 * crouch)
        if j == 0:
            # Pincers thrust forward (-Y), widen mid-way then snap closed at frame 4!
            flare = sin(u * pi) * 0.13 - (u ** 2) * 0.12
            Y -= pincers * (0.20 * crouch)
            X += pincers * sign * flare
            Z += pincers * (0.10 * sin(u * pi) - 0.04 * crouch)
            th = (1.0 - 0.65 * crouch) * TAIL_THETA0 + (0.65 * crouch) * TAIL_CROUCH_TUCK
            deform_tail_spline(Y, Z, y, z, th, 0.85 * crouch)

    elif kind in ('back', 'pool', 'bleed'):
        # Classic Fallout 2 upside-down flipped-on-back Radscorpion (legs curled up, pincers folded inward, tail curled flat)
        # 1. Curl legs tightly inward & slightly toward belly before flipping
        if j == 0:
            X -= pincers * sign * 0.18
            Y += pincers * 0.18
            Z -= pincers * 0.14
            # Tuck tail neatly to one side & closer to body so flipped silhouette sits compact & grounded
            th = 0.35 * TAIL_THETA0 + 0.65 * TAIL_CROUCH_TUCK
            deform_tail_spline(Y, Z, y, z, th, 0.9)
            X += tail * 0.18
            Z -= tail * 0.24
        # Curl walking legs inward toward center & upward (in pre-flip coords: lower Z & smaller |X| -> after 180 roll, legs curl UP in the air!)
        X -= leg * sign * 0.24
        Z += foot * 0.14
        # 2. Roll 180 degrees around Y axis (x -> -x, z -> -z) and ground carapace on z = 0.02
        nx, nz = rot_xz(X, Z, 0.0, 0.24, pi)
        X[:], Z[:] = nx, nz
        # Flatten extreme tail protrusion downward slightly so inverted carapace rests solidly on concrete
        Z[:] = np.where(Z < 0.02, 0.02 + (Z - 0.02) * 0.22, Z)
        Z -= min(0.0, float(Z.min()) - 0.015) if len(Z) else 0.0
        # Slight natural tilt (~8 deg) so dead scorpion doesn't look artificially symmetric
        nx, nz = rot_xz(X, Z, 0.0, 0.18, 0.14)
        X[:], Z[:] = nx, np.maximum(0.015, nz)

    elif kind == 'fall':
        # 8-frame Fallout 2 Knockdown Backwards (0-3: rear up high onto hind legs/tail flailing pincers; 4-7: roll 180 onto back!)
        if idx <= 3:
            u = (idx + 1) / 4.0  # 0.25 .. 1.0
            pitch = -0.92 * smooth(u) # rears up dramatically!
            ny, nz = rot_yz(Y, Z, 0.45, 0.06, pitch)
            Y[:], Z[:] = ny, nz
            if j == 0:
                X += pincers * sign * (0.28 * u)
                Z += pincers * (0.18 * u)
                th = (1.0 - 0.5 * u) * TAIL_THETA0 + (0.5 * u) * TAIL_STRETCH_BACK
                deform_tail_spline(Y, Z, y, z, th, 0.7 * u)
            else:
                Z += foot * (0.16 * u)
            Z[:] = np.maximum(0.015, Z)
        else:
            # Frames 4..7 transition smoothly from reared-up topple -> upside-down 'back' pose!
            t = (idx - 3) / 4.0  # 0.25, 0.50, 0.75, 1.0
            e = smooth(t)
            # Curl legs & pincers progressively
            if j == 0:
                X -= pincers * sign * (0.18 * e - 0.22 * (1 - e))
                Y += pincers * (0.18 * e)
                Z -= pincers * (0.14 * e)
                th = (1 - e) * TAIL_THETA0 + e * (0.35 * TAIL_THETA0 + 0.65 * TAIL_CROUCH_TUCK)
                deform_tail_spline(Y, Z, y, z, th, 0.9 * e)
                X += tail * (0.18 * e)
                Z -= tail * (0.24 * e)
            X -= leg * sign * (0.24 * e)
            Z += foot * (0.14 * e)
            # Combine fading rear-up pitch with rolling onto back (0 -> pi)
            pitch = -0.80 * (1.0 - e)
            ny, nz = rot_yz(Y, Z, 0.40, 0.14, pitch)
            Y[:], Z[:] = ny, nz
            nx, nz = rot_xz(X, Z, 0.0, 0.24, pi * e + 0.14 * e)
            X[:], Z[:] = nx, nz
            Z[:] = np.where(Z < 0.02, 0.02 + (Z - 0.02) * 0.22, Z)
            Z[:] = np.maximum(0.015, Z)

    # Convert back to Shift14_Radscorpion.blend world coordinates (front = +Y)
    q[:, :2] *= -1.0
    return q

# 4. Render setup (exact Shift14 studio lighting, orthographic 22.5° elevation, 6 Fallout 2 directions)
s.render.engine = 'CYCLES'
s.cycles.samples = 8
s.cycles.use_denoising = False
s.cycles.max_bounces = 2
s.render.use_persistent_data = True
s.render.film_transparent = True
s.render.image_settings.file_format = 'PNG'
s.render.image_settings.color_mode = 'RGBA'
s.render.resolution_percentage = 100
s.view_settings.exposure = 0.14

W, H = 380, 320
PPM = 105.0
OFF = 96.0
ELEV = radians(22.5)
CENTER = V((0.0, 0.0, OFF / (PPM * cos(ELEV))))
cam.data.type = 'ORTHO'
cam.data.ortho_scale = max(W, H) / PPM
s.render.resolution_x = W
s.render.resolution_y = H

# Row order 0..5 matches adult.js toward(): NE, E, SE, SW, W, NW
ROW_DIRS = [('NE', 150), ('E', 90), ('SE', 30), ('SW', -30), ('W', -90), ('NW', -150)]

def set_camera(az_deg):
    az = radians(az_deg)
    cam.location = CENTER + 8.0 * V((sin(az) * cos(ELEV), cos(az) * cos(ELEV), sin(ELEV)))
    cam.rotation_euler = (CENTER - cam.location).to_track_quat('-Z', 'Y').to_euler()

def apply_pose(kind, idx):
    # Compute global ground shift so inverted poses stay grounded consistently across all 3 mesh parts
    qs = [pose_verts(p, j, kind, idx) for j, (o, p) in enumerate(objs)]
    if kind in ('back', 'pool', 'bleed', 'fall'):
        zmin = min(float(q[:, 2].min()) for q in qs)
        shift = 0.014 - zmin
        for q in qs:
            q[:, 2] += shift
    for (o, _), q in zip(objs, qs):
        o.data.vertices.foreach_set('co', q.ravel())
        o.data.update()
    # Blood pool visibility & scale
    if kind == 'pool':
        blood_obj.hide_render = False
        blood_obj.scale = (1.0, 1.0, 1.0)
    elif kind == 'bleed':
        sc = [0.38, 0.62, 0.84, 1.0][idx]
        blood_obj.hide_render = False
        blood_obj.scale = (sc, sc, 1.0)
    else:
        blood_obj.hide_render = True
    bpy.context.view_layer.update()

def render_one(out_path, az_deg):
    set_camera(az_deg)
    s.render.filepath = out_path
    bpy.ops.render.render(write_still=True)

if PREVIEW:
    # Fast 12-pose visual contact sheet matching build31/proof/combat.webp layout!
    samples = [
        (4, 'strike', 0), (4, 'strike', 1), (4, 'strike', 2), (4, 'strike', 3),
        (2, 'hit', 0),    (2, 'hit', 2),    (3, 'dodge', 4),  (3, 'hit', 5),
        (5, 'fall', 1),   (5, 'fall', 4),   (5, 'back', 0),   (5, 'pool', 0),
    ]
    t_start = time.time()
    for i, (r, kind, idx) in enumerate(samples):
        apply_pose(kind, idx)
        p_out = os.path.join(TMP_DIR, f'prev_{i:02d}.png')
        render_one(p_out, ROW_DIRS[r][1])
    print(f"Rendered 12 preview poses in {time.time()-t_start:.1f}s -> {TMP_DIR}")
    sys.exit(0)

# FULL 204-FRAME RENDER (exact Build 31 adultFrames31 schema; packed by pack3d.py)
JOBS = []
for idx in range(8):  JOBS.append(('walk',   idx, [0, 1, 2, 3, 4, 5]))
for idx in range(11): JOBS.append(('strike', idx, [0, 1, 2, 3, 4, 5]))
for idx in range(6):  JOBS.append(('hit',    idx, [0, 1, 2, 3, 4, 5]))
for idx in range(5):  JOBS.append(('dodge',  idx, [0, 1, 2, 3, 4, 5]))
JOBS.append(('back', 0, [0, 1, 2, 3, 4, 5]))
JOBS.append(('pool', 0, [0, 1, 2, 3, 4, 5]))
for idx in range(8):  JOBS.append(('fall',   idx, [5]))  # stored in fall[0][idx], rendered NW (row 5)
for idx in range(4):  JOBS.append(('bleed',  idx, [5]))  # stored in bleed[0][idx], rendered NW (row 5)

sting_tips = [[0, 0] for _ in range(6)]
t_all = time.time()
done = 0
for kind, idx, rows in JOBS:
    apply_pose(kind, idx)
    if kind == 'strike' and idx == 3:
        o0 = objs[0][0]
        co = np.empty(len(o0.data.vertices) * 3, dtype=np.float32)
        o0.data.vertices.foreach_get('co', co)
        pts = co.reshape(-1, 3)
        hi = pts[pts[:, 2] > 0.45]
        tip_w = hi[np.argmax(hi[:, 1])]
        for r in range(6):
            az = radians(ROW_DIRS[r][1])
            right_v = np.array([-cos(az), sin(az), 0.0])
            up_v = np.array([-sin(az) * sin(ELEV), -cos(az) * sin(ELEV), cos(ELEV)])
            sting_tips[r] = [round(float(np.dot(tip_w, right_v)) * PPM), round(-float(np.dot(tip_w, up_v)) * PPM)]

    for r in rows:
        store_row = 0 if kind in ('fall', 'bleed') else r
        p_out = os.path.join(TMP_DIR, f'{kind}_{store_row}_{idx}.png')
        render_one(p_out, ROW_DIRS[r][1])
        done += 1
    if done % 24 == 0 or done == 204:
        print(f"Rendered {done}/204 frames ({time.time()-t_all:.1f}s)", flush=True)

with open(os.path.join(ART_DIR, 'sting_tips.json'), 'w') as f:
    json.dump(sting_tips, f)
    f.write('\n')
print(f"ALL 204 3D frames rendered in {time.time()-t_all:.1f}s! Sting tips: {sting_tips}")
