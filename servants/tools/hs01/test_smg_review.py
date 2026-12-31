"""Tests for the SMG study using synthetic data only."""

import ctypes as c
import sys
from types import SimpleNamespace

import numpy as np

from contact import Surface
from smg_body import native_tracks
from smg_track import actions, interpolate, pose


def verify(lib):
    q = np.eye(3)
    z = np.diag([-1.0, -1.0, 1.0])
    a = pose(np.zeros(3), q)
    b = pose(np.ones(3), z)
    v = interpolate(a, b, 0.5)
    np.testing.assert_allclose(v[:3], 0.5)
    np.testing.assert_allclose(np.linalg.det(v[3:].reshape(3, 3)), 1.0)
    try:
        pose(np.zeros(3), 1.002 * q)
    except ValueError:
        pass
    else:
        raise AssertionError("Scale change accepted")
    edges = list(actions({"Walk": 8, "Stop6": 4, "Idle": 1, "Fire": 9, "React": 12}))
    assert ("Walk", 6, "Stop6", 0, "branch") in edges
    assert ("Walk", 7, "Walk", 0, "wrap") in edges
    assert ("React", 5, "React", 6, "within") not in edges
    anchor = np.arange(45).reshape(-1, 3) * 0.01
    tracks = np.tile(np.eye(4), (4, 13, 1, 1))
    tracks[:, 12, :3, 3] = 0.25
    ref = tracks.copy()
    target, _pivots = native_tracks(
        tracks, anchor, SimpleNamespace(points=np.zeros((76, 3)))
    )
    np.testing.assert_array_equal(tracks, ref)
    np.testing.assert_allclose(target[0, 7, :3, 3], anchor[14] + 0.25)
    points = np.array(
        [
            [0, 0, 0],
            [1, 0, 0],
            [0, 1, 0],
            [0.1, 0.1, -1],
            [0.1, 0.1, 1],
            [0.6, 0.6, 0.0],
        ]
    )
    h = Surface(lib, points, [[0, 1, 2]])
    k = Surface(lib, points, [[3, 4, 5]])
    call = h.lib.between
    call.argtypes = [c.c_void_p] * 4 + [c.c_int]
    call.restype = c.c_int
    out = np.full((4, 2), -1, "i")
    assert call(h.index, k.index, points.ctypes.data, out.ctypes.data, len(out)) == 1
    assert not out[0].any()
    points[3:, 1] += 2
    assert call(h.index, k.index, points.ctypes.data, out.ctypes.data, len(out)) == 0
    print(
        "Passed rigid interpolation, non-stretch rejection, branches, native pivots and paired BVHs"
    )


if __name__ == "__main__":
    verify(sys.argv[1])
