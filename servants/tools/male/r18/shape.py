"""Small reversible fields on the existing actor vertices. x is anatomical right.
All distances are metres except named slider amplitudes in millimetres.
No changes to materials, topology, animation, skinning or camera.
"""
import hashlib
import numpy as np

def digest(v):
    return hashlib.sha256(np.ascontiguousarray(v).tobytes()).hexdigest()

def step(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)

def band(x, lo, at, end, hi):
    return step((x-lo)/(at-lo))*step((hi-x)/(hi-end))

def offsets(name, v, w):
    x,y,z = v.T.astype(np.float64)
    a = abs(x)
    dx,dy = np.zeros_like(x),np.zeros_like(y)
    # The existing sleeve and upper leg transitions are isolated in rest space.
    # Protect the armpit and the inseam while rounding the outside quad.
    outer = step((a-.071)/.079)
    thigh = w[:,12]+w[:,16]
    flank = step((a-.085)/.095)
    hip = w[:,0]
    right = np.sign(x)
    if name == 'Metal':
        # Keep the plate, both spiked cuffs and the belt out of the selection.
        # Follow the angle of the upper arm. The elbow notch is just above the guard.
        limb = step((w[:,5]+w[:,9]+w[:,6]+w[:,10]-.36)/.55)*step((a-.255)/.039)
        arm = band(z,1.222,1.284,1.312,1.371)*limb
        d = a-(.315-.274*(z-1.222))
        dx += arm*right*np.tanh(d/.062)*5.0
        dy += arm*(4.7*step((y+.107)/.078)-2.8*step((-.099-y)/.070))
        elbow = band(z,1.204,1.226,1.234,1.266)*limb
        dx -= elbow*right*step((d-.018)/.049)*2.1
        # Tuck the cloth immediately below the belt, do not move its metalwork.
        waist = band(z,.940,.984,.990,1.023)*hip
        dx -= 3.5*right*flank*waist
        dy -= 1.7*step((y-.04)/.066)*waist
        # Offset the front and lateral thigh only, above knee hardware.
        quad = band(z,.579,.695,.75,.915)*thigh*outer
        dx += right*4.5*step((a-.145)/.099)*quad
        dy += 4.3*step((y-.013)/.11)*quad
    elif name == 'Jacket':
        # Bring the leather over the pecs very slightly forward. Leave
        # the neck, lapel tips, zipped centre, short sleeve and pad alone.
        rib = step((w[:,1]-.48)/.48)
        front = step((y-.005)/.075)*band(a,.014,.055,.122,.194)
        dy += 5.3*front*band(z,1.185,1.29,1.352,1.424)*rib
        # Take in just the soft part above the hem, easing out before the belt.
        waist = band(z,1.094,1.142,1.16,1.244)*rib
        dx -= 3.6*right*flank*waist
        dy -= 1.4*step((y-.035)/.059)*waist
        # Small axillary fold at the side seam, away from the shoulder.
        dx += 2.1*right*flank*band(z,1.216,1.273,1.295,1.36)*rib
    elif name == 'Leather':
        # Only the exposed strip of hide between the belt pouches and
        # the breastpiece. Ease the side contour toward the ribs.
        leather = band(z,1.176,1.211,1.218,1.279)*band(a,.087,.154,.186,.221)
        dx -= 3.1*right*leather
        dy -= 1.2*step((y-.046)/.069)*leather
        # Small biceps apex below the shoulder rim. Keep the armpit clear.
        skin = step((a-.247)/.045)
        belly = band(z,1.22,1.274,1.302,1.354)*skin
        dy += 3.6*belly*step((y+.085)/.063)
        dx += 2.4*right*belly*step((a-.301)/.058)
        # Ease the forearm bulge into the existing glove.
        taper = band(z,1.022,1.096,1.132,1.181)*skin
        dx -= right*2.85*taper*step((a-.327)/.064)
        dy -= 1.7*taper*np.tanh((y+.065)/.05)
    elif name == 'Combat':
        # A short, almost straight trouser section between hip and knee.
        # Bias the roll to the lateral and front faces of the thigh. Keep
        # the gathered knee, inner seam, seat, belt and gloves fixed.
        cloth = band(z,.617,.729,.757,.884)*outer*step((thigh-.18)/.68)
        dx += right*4.0*cloth*step((a-.166)/.076)*step((y+.077)/.068)
        dy += 3.8*cloth*step((y-.027)/.096)
    else:
        raise KeyError(name)
    return np.column_stack([dx,dy,np.zeros_like(x)])*.001

def sparse(name, v, w, strength=1.):
    d = offsets(name,v,w)*strength
    # Store the actual rounded differences, including their basis values.
    changed = np.asarray(v+d, dtype=v.dtype)
    ids = np.flatnonzero((changed!=v).any(1))
    return dict(ids=ids.astype('i'), original=v[ids], offset=changed[ids].astype(np.float64)-v[ids],
                basis=digest(v), shaped=digest(changed), strength=strength)

def apply(v, patch, strength=1.):
    assert digest(v)==str(patch['basis'])
    out = v.copy()
    ids = patch['ids']
    out[ids] += strength*patch['offset']
    if strength==1.:assert digest(out)==str(patch['shaped'])
    return out
