"""Synthetic regression checks. No private meshes required."""

import numpy as np
from scipy.spatial.transform import Rotation
from smg_exchange import guide, seat
from smg_fold import hinge


def test():
    center = np.array([0, 0.22, -0.08])
    base = (np.ones(3), Rotation.from_euler("z", 1.0).as_matrix())
    end = seat((np.zeros(3), np.eye(3)), center)
    np.testing.assert_array_equal(guide(base, center, end, 0), seat(base, center))
    for t in np.linspace(0, 1, 61):
        a = guide(base, center, end, t)
        np.testing.assert_allclose(np.linalg.det(a[3:].reshape(3, 3)), 1, atol=1e-10)
        if t <= 0.55:
            np.testing.assert_allclose(a[3:], base[1].ravel())
    np.testing.assert_allclose(guide(base, center, end, 1), end, atol=1e-12)
    r = np.linspace(-0.18, 0.18, 101)
    v = np.stack([np.zeros_like(r), np.full_like(r, -0.125), r], axis=1)
    I = np.eye(3)
    args = (np.zeros(3), np.zeros(3), I[2])
    np.testing.assert_array_equal(hinge(v, v, *args, I, I, 0.165), v)
    a = Rotation.from_euler("x", 1.03).as_matrix()
    w = hinge(v, v, *args, a, a.T, 0.165)
    assert np.all(np.diff(w[:, 2]) > 0)
    print("Hinge and guided exchange passed")


if __name__ == "__main__":
    test()
