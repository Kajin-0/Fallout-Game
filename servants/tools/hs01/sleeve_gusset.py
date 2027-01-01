"""Static open-arm garment pattern and folded neutral for a registered sleeve.

Inputs are in metres. The same material samples and seam surround the panel
in the open drape and the closed fold. No skeleton or texture edits.
"""
import numpy as np
from scipy.sparse.csgraph import dijkstra
from scipy.ndimage import gaussian_filter, map_coordinates


def ease(u):
    q = np.clip(u, 0., 1.)
    return q*q*(3.-2.*q)


def length(x, chain):
    return np.linalg.norm(np.diff(x[chain], axis=0), axis=1).sum()


def fold_pattern(rest, work, chain, sign):
    """Fit a returned strip between the trunk and sleeve, one side at a time.

    Start from an open working drape. Cut for about two thirds of its length
    on grain. The middle of the strip turns over a rounded, rising ridge.
    Widen the throat in the local transverse direction below that ridge.
    Keep both ends in their original positions. Reuse the material indices
    at the two walls, including the line of the welded return.
    """
    addition = .66*length(work, chain) - length(rest, chain)
    rise = np.clip(.55*addition, .038, .073)
    x, y, z = rest.T
    summit = rest[chain, 2].max()
    bottom = rest[chain[[0,-1]], 2].max()
    # The crease slopes towards the sternum on its posterior run.
    line = sign*rest[chain[np.argmax(rest[chain, 2])],0]
    across = sign*x - line - .125*(y-rest[chain[np.argmax(rest[chain, 2])],1])
    sides = ease((.060-np.abs(across))/.040)
    ends = ease((y+.120)/.042)*ease((.040-y)/.050)
    # A mostly linear wall ending in two smooth fillets.
    u = np.clip((z-bottom)/(summit-bottom), 0., 1.)
    height = (.67*u+.33*ease(u))*ease((summit+.165-z)/.165)
    h = ends*sides*height
    panel = rest.copy()
    panel[:,2] += rise*h
    # Separate the two walls. Leave room for the return near the apex.
    throat = ease((z-bottom)/.041)*ease((summit+.086-z)/.068)
    panel[:,0] += sign*.008*ends*sides*throat*np.tanh(across/.004)
    return panel


def drape(x, ids, t, turns, control, azimuth, grid, sign, shaft):
    """Reconstruct a shallow, bias-cut fold on the open annulus.

    The turn direction varies from back to front. Both boundaries and
    the distal upper arm are held. The medial cloth follows the crease
    into the chest. The working and extreme drapes share that cut.
    """
    # Fit the crown across adjacent meridians and carry the open form
    # through to the lining. Azimuth wraps, longitudinal rows do not.
    guide = gaussian_filter(control[grid], (1.65, 2.05, 0),
                            mode=('nearest','wrap','nearest'))
    field = np.pad(guide, ((4,4),(0,0),(0,0)), mode='edge')
    q = np.stack([32*t+3, 88*azimuth])
    fair = np.stack([map_coordinates(h, q, mode='grid-wrap', order=3)
                     for h in field.transpose(2,0,1)], axis=1)
    m = ease((t-.028)/.155)*ease((.695-t)/.204)
    m *= ease((.322-np.abs(turns+.008))/.145)
    m *= ease((.193-shaft)/.035)
    # A soft roll resolves the turn between the inner arm and side wall.
    across = turns+.033+.23*(t-.41)
    roll = np.exp(-((t-.398)/.19)**2)*np.exp(-(across/.17)**2)
    delta = .76*(fair-x[ids])
    delta[:,0] += sign*.005*roll
    delta[:,1] -= .012*roll
    delta[:,2] += .006*roll
    result = x.copy()
    result[ids] += m[:,None]*delta
    return result


def stretches(rest, drape, faces):
    """Principal stretches on true triangles, independent of UV scale."""
    def basis(x):
        q, a, b = x[faces].transpose(1,0,2)
        u, v = a-q, b-q
        scale = np.linalg.norm(u,axis=1)
        height = np.linalg.norm(np.cross(u,v),axis=1)/scale
        return np.stack([scale,(u*v).sum(1)/scale,np.zeros(len(q)),height],
                        axis=1).reshape(-1,2,2)
    return np.linalg.svd(basis(drape)@np.linalg.inv(basis(rest)),compute_uv=False)


def material_neighbourhood(graph, faces, chain, radius=.04):
    """Freeze the strip on *original* material, including thin boundary cells."""
    d = dijkstra(graph, indices=chain, min_only=True)
    return d[faces].mean(axis=1) < radius


def seat_return(rest, opened, chain, sign):
    """Close the lower lip of the return in standing.

    Hold the garment away from the underarm fixed. The two walls come
    together at the entrance, then separate inside the pocket. Restrict
    the raised ridge to the gap between the arm and the trunk.
    """
    x, y, z = rest.T
    peak = rest[chain[np.argmax(rest[chain, 2])]]
    lateral = sign*(x-peak[0])-.125*(y-peak[1])
    cover = ease((.039-np.abs(lateral))/.024)
    cover *= ease((y+.104)/.028)*ease((.019-y)/.031)
    new = rest.copy()
    new[:,2] += cover*(opened[:,2]-z)
    lip = ease((new[:,2]-1.266)/.050)
    new[:,0] += cover*lip*(opened[:,0]-x)
    # Gather the two flanks towards the fold where it returns. Leave
    # the weld and the end landmarks in place.
    gather = ease((z-1.226)/.022)*(1.-lip)*cover
    new[:,0] -= sign*gather*.54*lateral
    return new


def cut_texture_cells(shaped, charts):
    """Cut the new pattern with the registered, face-varying UV chart.

    The structural material vertices lead each index list. Interpolate
    the inserted chart samples from their parent triangle. Independently
    bending the nearly collinear subdivisions can fold a thin UV sliver.
    """
    result = shaped.copy()
    for ids, bary in charts:
        result[ids] = bary @ shaped[ids[:bary.shape[1]]]
    return result
