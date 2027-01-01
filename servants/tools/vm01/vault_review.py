"""Offline review track utilities. Units are metres in a right-handed Z-up rig."""
import numpy as np
from scipy.spatial.transform import Rotation
from track import unit, between, bend


def orient(p, a, start, end, rot):
    p[start:end] = (p[start:end] - p[start]) @ rot.T + p[start]
    a[start:end] = rot @ a[start:end]


def basis(direction, palm):
    z = -unit(np.asarray(direction))
    y = unit(np.cross(z, palm))
    return np.array([np.cross(y,z), y, z]).T


def neck(p,a,angles):
    for j,w in enumerate((.16,.24,.32,.28),8):
        orient(p,a,j,12,Rotation.from_euler('xyz',w*np.array(angles),degrees=True).as_matrix())


def reach(p,a,wrist,pole,hand):
    """Independent left wrist frame after shoulder and elbow solve."""
    initial=a[52].copy()
    bend(p,a,46,49,52,69,np.asarray(pole),np.asarray(wrist),1)
    orient(p,a,52,69,hand @ initial @ a[52].T)


def matched_lengths(p,a,ref):
    # Remove shortening from a resampled chord before setting the pole.
    for off in (0,32):
        for j,k,end in [(14,17,37),(17,20,37),(37,40,44),(40,42,44)]:
            j+=off
            k+=off
            delta=p[k]-p[j]
            p[k:end+off]+=unit(delta)*np.linalg.norm(ref[k]-ref[j])-delta


def held_implement(clip, socket):
    """Place the shared animation-class mesh on an existing grip socket.

    E uses the generic stick, including for PID 20. Inventory and ground
    FIDs have their own artwork. A hidden prop stays hidden on transitions.
    """
    if socket is None:
        return None
    from melee_props import implement
    family, _, _ = clip.partition('/')
    vertices, triangles, materials = implement(family)
    pose = np.asarray(socket)
    return vertices @ pose[3:].reshape(3, 3).T + pose[:3], triangles, materials
