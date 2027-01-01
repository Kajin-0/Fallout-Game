"""Conforming iso-contours on a triangular garment, with per-corner UVs.

Vertices created on an edge are shared by both incident faces, while texture
coordinates are interpolated on the parent face independently. The maps also
allow integration on the same original material after subdivision.
"""
import numpy as np
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import spsolve
from skin76 import norm, edges
from sleeve_bind import graph


def arm_coordinate(v, triangles, rig):
    g = graph(v, triangles)
    g.data = 1 / np.maximum(.002, g.data)
    lap = (diags(g.sum(1).A1) - g).tocsr()
    result = np.zeros(len(v))
    for j, sign in ((14, 1), (46, -1)):
        unit = rig.A[j, :, 1]
        u = v - rig.points[j]
        x = sign*v[:, 0]
        station = u @ unit
        radius = norm(u - station[:, None]*unit)
        origin = (x < .119) | ((v[:, 2] < 1.191) & (x < .202))
        # Prescribe only the proximal cut. The free side takes a constant
        # harmonic value down the sleeve, so the far cuff has no cut.
        distal = (station > .208) & (station < .40) & (x > .220) & (radius < .130)
        distal |= (x > .269) & (v[:, 2] < 1.18) & (v[:, 2] > .765)
        free = ~(origin | distal)
        value = distal.astype(float)
        value[free] = spsolve(lap[free][:, free], -(lap[free] @ value))
        result += value
    return np.clip(result, 0, 1)


def split(vertices, faces, uv, scalar, levels):
    """Cut a body chart only. Preserve triangle winding and surface identity."""
    vertices = np.asarray(vertices)
    values = np.array(scalar, float)
    count = len(vertices)
    idx = np.arange(len(faces))
    faces = np.asarray(faces, int)
    corners = np.broadcast_to(np.eye(3), (len(faces), 3, 3)).copy()
    src = csr_matrix(diags(np.ones(count)))
    contours = []
    for h in levels:
        coords = values[faces]
        selected = (coords.min(1) < h) & (coords.max(1) > h)
        tri = faces[selected]
        if np.any(coords[selected] == h):
            raise ValueError("Use regular levels between sampled vertex values")
        cur = np.flatnonzero(selected)
        # Rotate so vertex A is the isolated point of each cut triangle.
        side = values[tri] > h
        side = side == (side.sum(1) == 1)[:, None]
        perm = (side.argmax(1)[:, None] + np.arange(3)) % 3
        a, b, c = np.take_along_axis(tri, perm, 1).T
        q = np.arange(len(perm))[:, None]
        A, B, C = corners[selected][q, perm].transpose(1, 0, 2)
        pairs = np.vstack([np.c_[a, b], np.c_[a, c]])
        links, inverse = np.unique(np.sort(pairs, axis=1), axis=0, return_inverse=True)
        start = len(values)
        first, last = links.T
        s = (h-values[first])/(values[last]-values[first])
        extra = diags(1-s) @ src[first] + diags(s) @ src[last]
        from scipy.sparse import vstack
        src = vstack([src, extra], format="csr")
        values = np.r_[values, np.full(len(links), h)]
        p, t = (start + inverse.ravel()).reshape(2, -1)
        P = A + ((h-values[a])/(values[b]-values[a]))[:, None]*(B-A)
        T = A + ((h-values[a])/(values[c]-values[a]))[:, None]*(C-A)
        contours.append(np.c_[p, t])
        # Use the shorter diagonal of the remaining quad.
        xyz = src @ vertices
        right = norm(xyz[p]-xyz[c]) < norm(xyz[t]-xyz[b])
        I = np.column_stack
        def pair(x, y):
            return np.where(right.reshape((-1,)+(1,)*(x.ndim-1)), x, y)
        faces = np.concatenate([faces[~selected], I([a,p,t]),
            pair(I([p,b,c]),I([p,b,t])), pair(I([p,c,t]),I([b,c,t]))])
        def corners3(*x):
            return np.stack(x, axis=1)
        corners = np.concatenate([corners[~selected], corners3(A,P,T),
            pair(corners3(P,B,C),corners3(P,B,T)),pair(corners3(P,C,T),corners3(B,C,T))])
        idx = np.r_[idx[~selected], np.tile(idx[cur],3)]
    mapped = corners @ uv[idx]
    return src, faces, mapped, idx, corners, contours
