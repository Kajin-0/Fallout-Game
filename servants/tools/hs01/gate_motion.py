"""Unarmed movement study helpers. Lengths in metres and angles in degrees."""
import numpy as np
from scipy.spatial.transform import Rotation
from thorax import normalized, shortest


def arc(x, y, u):
    return x @ Rotation.from_rotvec(u * Rotation.from_matrix(x.T @ y).as_rotvec()).as_matrix()


def chain(origin, goal, pole, a, b, minimum, maximum):
    """Project reach into a two-bone annulus and place the hinge in its pole plane."""
    def length(degrees):
        return np.sqrt(a*a + b*b + 2*a*b*np.cos(np.deg2rad(degrees)))
    ray = normalized(goal-origin)
    reach = np.clip(np.linalg.norm(goal-origin), length(maximum), length(minimum))
    pole = pole - origin
    inward = normalized(pole - ray*(ray @ pole))
    t = (a*a-b*b+reach*reach)/(2*reach)
    return origin + ray*t + inward*np.sqrt(max(a*a-t*t, 0)), origin + ray*reach


def basis(upper, distal):
    long = normalized(upper)
    hinge = normalized(np.cross(upper, distal))
    return np.column_stack((long, hinge, np.cross(long, hinge)))


def steer(rest, start, mid, end, twist_weights):
    """Align a calibrated hinge, sharing roll across the proximal shaft."""
    u, v = np.diff(rest,axis=0)
    a, b = mid-start, end-mid
    turn = basis(a,b) @ basis(u,v).T
    distal = basis(b,-a) @ basis(v,-u).T
    swing = shortest(u,a)
    return [arc(swing, turn, t) for t in twist_weights], distal


def forward(rig, rotations, shift):
    """World turns relative to standing -> actual rig local rotations -> FK."""
    targets = rotations @ rig.A
    parent = np.concatenate((np.eye(3)[None],targets[rig.parent[1:]]))
    delta = (parent @ rig.local).transpose(0,2,1) @ targets
    p,a = rig._forward(delta[None],shift[None])
    return p[0],a[0],delta


def swing(v, sign):
    x,y,z = normalized(v)
    a = np.rad2deg(np.arccos(np.clip(-z,-1,1)))
    return a*np.array([y,sign*x])/max(1e-9,np.hypot(x,y))


def sample_source(track, x, parents, loop=False):
    """Keep archived keys verbatim. In between, interpolate local poses only."""
    if x == int(x):
        return track[int(x)].copy()
    lo = int(x)
    hi = (lo+1)%len(track) if loop else min(lo+1,len(track)-1)
    if lo == hi:
        return track[lo].copy()
    a,b = track[lo],track[hi]
    w = x-lo
    def local(v):
        m = v.copy()
        m[1:] = np.linalg.inv(v[parents[1:]]) @ v[1:]
        return m
    u, v = local(a),local(b)
    m = (1-w)*u + w*v
    for j,pa in enumerate(parents):
        m[j,:3,:3] = arc(u[j,:3,:3],v[j,:3,:3],w)
        if pa>=0:
            m[j] = m[pa] @ m[j]
    return m
