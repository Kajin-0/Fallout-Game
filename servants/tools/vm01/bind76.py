"""Offline clothing bind for two registered adult male bodies, in metres.

Use the absolute world controls supplied by the approved bake. Redistribute
skin mass within a chain by longitudinal position. Never edit the input pose.
"""
import numpy as np
from scipy.sparse import csr_matrix
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation


def ramp(t):
    u = np.clip(t, 0., 1.)
    return u*u*(3-2*u)


def weights(name, r, inherited, fitted, head, plate, rest, faces):
    if name not in ('Metal', 'Combat'):
        raise ValueError(name)
    x, y, z = r.T
    w = inherited.copy().astype(float)
    arm = w[:, 4:12].sum(1)
    blend = ramp((np.abs(x)-.144)/.087)*ramp((z-1.02)/.14)*ramp((1.47-z)/.13)
    blend *= ramp(arm/.65) * (.86 if name == 'Combat' else .67)
    w += (fitted-inherited)*blend[:, None]
    b = np.zeros((len(w), 76))

    def line(mass, first, last, stations):
        axis = rest[last]-rest[first]
        u = (r-rest[first])@axis/(axis@axis)
        for k, (a, t) in enumerate(stations):
            if k:
                prev = stations[k-1][1]
                left = ramp((u-prev)/(t-prev))
            else:
                left = 1
            if k+1 < len(stations):
                right = 1-ramp((u-t)/(stations[k+1][1]-t))
            else:
                right = 1
            b[:, a] += mass*left*right

    b[:, 1] = w[:, 0]
    line(w[:, 1], 1, 7, [(2,.07),(3,.26),(4,.43),(5,.62),(6,.8),(7,.95)])
    line(w[:, 2], 8, 11, [(8,0),(9,.36),(10,.7)])
    b[:, 11] = w[:, 3]
    for i, offset in enumerate([0, 32]):
        j, k, u, l = 4+4*i, 12+4*i, 14+offset, 37+offset
        b[:, u-2] = w[:, j]*.7
        b[:, u-1] = w[:, j]*.3
        line(w[:, j+1], u, u+3, [(u,.14),(u+1,.51),(u+2,.83)])
        line(w[:, j+2], u+3, u+6, [(u+3,.12),(u+4,.52),(u+5,.89)])
        hw = w[:, j+3]
        line(hw, u+6, u+7, [(u+6,0),(u+7,1)])
        # Keep the cuff on the forearm. Skin the terminal glove to its
        # local finger row only where the mesh actually has finger detail.
        ix = np.flatnonzero((hw > .8) & (z < rest[u+6,2]-.057))
        dist, ids = cKDTree(rest[u+8:u+23]).query(r[ix], k=2)
        share = .56*ramp((rest[u+6,2]-.055-z[ix])/.042)*ramp((.046-dist[:,0])/.022)
        b[ix] *= 1-share[:,None]
        b[ix, ids[:,0]+u+8] += share*.7
        b[ix, ids[:,1]+u+8] += share*.3
        line(w[:, k], l, l+3, [(l,.12),(l+1,.5),(l+2,.83)])
        line(w[:, k+1], l+3, l+5, [(l+3,.14),(l+4,.77)])
        b[:, l+5] = w[:, k+2]
        b[:, l+6] = w[:, k+3]
        # A rigid cap rides the socket. Use the surrounding garment for blending.
        side = (x if i == 0 else -x)
        sel = (side > .16) & (z > 1.34) & (plate | (z > 1.447))
        mix = ramp((side[sel]-.16)/.054)*ramp((z[sel]-1.34)/.068)
        b[sel] *= 1-mix[:,None]
        b[sel,u-2] += mix*.64
        b[sel,u] += mix*.36
    # Diffuse gradients along connected cloth only. Do not mix nearby
    # surfaces across the axilla, between legs or through the cuff.
    from scipy.sparse import coo_matrix, diags
    edges = np.vstack([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]])
    i, j = edges.T
    graph = coo_matrix((np.ones(len(i)), (i,j)), shape=(len(r),len(r))).tocsr()
    graph += graph.T
    graph = diags(1/np.maximum(1,graph.sum(1).A1)) @ graph
    ramping = np.maximum.reduce([
        ramp((z-.76)/.12)*ramp((1.12-z)/.1)*ramp((.32-abs(x))/.08),
        ramp((z-1.08)/.16)*ramp((1.54-z)/.12)*ramp((abs(x)-.08)/.1),
        ramp((z-.34)/.09)*ramp((.68-z)/.1)])
    ramping[head] = 0
    for _ in range(6):
        b += .67*ramping[:,None]*(graph@b-b)
    for i,off in enumerate((0,32)):
        side = x*(1-2*i)
        pauldron = (side>.15)&(z>1.34)
        amount = ramp((side-.153)/.065)*ramp((z-1.344)/.091)
        # The outer plate has one rigid frame. The entire rim uses
        # the same distribution regardless of painted colour.
        b[pauldron] *= (1-amount[pauldron,None])
        b[pauldron,12+off] += amount[pauldron]*.67
        b[pauldron,14+off] += amount[pauldron]*.33
        # Rigid boot shell with narrow transitions into the greave and toe.
        ends = (side>0)&(z<.21)
        amount = ramp((.206-z[ends])/.095)
        toe = .40*ramp((y[ends]-.052)/.07)
        b[ends] *= 1-amount[:,None]
        b[ends,42+off] += amount*(1-toe)
        b[ends,43+off] += amount*toe
    b[head] = 0
    b[head,11] = 1
    b[b < .00001] = 0
    b /= b.sum(1)[:,None]
    assert np.isfinite(b).all() and np.max(abs(b.sum(1)-1)) < 1e-6
    result = csr_matrix(b)
    result.dominant = b.argmax(1)
    return result


def skin(r, weights, rest, basis, parents, p, a):
    """Sign-corrected dual quaternion blending. All frames are world frames."""
    rot = a @ basis.transpose(0,2,1)
    t = p - (rot @ rest[:,:,None])[:,:,0]
    q = Rotation.from_matrix(rot).as_quat()
    for j in range(1, len(q)):
        if q[j] @ q[parents[j]] < 0:
            q[j] *= -1
    dual = .5*np.c_[q[:,3:]*t+np.cross(t,q[:,:3]), -(q[:,:3]*t).sum(1)]
    both = np.c_[q,dual]
    z = weights @ both
    # For sparse non-neighbour influences, align to each vertex's dominant link.
    dom = weights.dominant
    row, col = weights.nonzero()
    bad = (q@q.T)[dom[row],col] < 0
    if bad.any():
        np.add.at(z,row[bad],-2*weights.data[bad,None]*both[col[bad]])
    z /= np.linalg.norm(z[:,:4],axis=1)[:,None]
    v,s,d,f = z[:,:3],z[:,3:4],z[:,4:7],z[:,7:]
    return r + 2*(np.cross(v,np.cross(v,r)+s*r+d)+s*d-f*v)


def garment(v, r, old_weights, p):
    """Ease the soft sleeve and seat as the hip closes. Limit the cloth
    response even if a shared reference joint path passes into armour."""
    for i, off in enumerate((0,32)):
        j, k = 5+4*i, 12+4*i
        knee, hip = p[40+off], p[37+off]
        fold = ramp((knee[2]-hip[2]+.23)/.32)
        if fold == 0:
            continue
        near = ramp((.31-np.linalg.norm(p[17+off]-knee))/.21)
        along = ramp((r[:,2]-.94)/.23)*ramp((1.45-r[:,2])/.16)
        arm = old_weights[:,j:j+2].sum(1)
        v += (arm*along*near*fold)[:,None]*np.array([-.014*(1-2*i),.019,0])
        seat = old_weights[:,k]*ramp((r[:,2]-.72)/.16)*ramp((-r[:,1]-.028)/.095)
        v[:,1] -= .013*seat*fold
    return v
