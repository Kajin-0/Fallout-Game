"""Synthetic regression checks. No private meshes required."""

import numpy as np
from scipy.spatial.transform import Rotation

from smg_exchange import clearance_weight, guide, seat
from smg_fold import hinge


def test():
    values = np.array([clearance_weight(i / 512) for i in range(256, 385)])
    np.testing.assert_allclose(values[[0, 64, -1]], [0, 1, 0], atol=1e-12)
    assert 0.68 < 0.5 + values.argmax() / 512 < 0.69
    assert np.max(abs(np.diff(values))) < 0.09
    for t in [0.5, 0.75]:
        sign = 1 if t == 0.5 else -1
        assert abs(clearance_weight(t + sign * 1e-6)) < 1e-8
    with np.testing.assert_raises(ValueError):
        clearance_weight(0.8)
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


def test_regression():
    from smg_audit import stance_delta
    from smg_patch import Patches
    from smg_review05 import exchange, fractions

    bank = np.zeros((16, 2, 12))
    bank[:, :, 3:] = np.eye(3).ravel()
    bank[11, 0, 0] = -1.0
    bank[11, 1, 0] = 0.4
    seat_pos = np.array([0.0, 0.22, -0.08])
    origin = (np.zeros(3), np.eye(3))
    for key in range(15):
        assert 0.5 in fractions("test", "Inspect", key, "Inspect", False)
        for t in [0.0, 0.125, 0.5, 0.875]:
            m, c = exchange(bank, key, t, origin, seat_pos)
            if key == 11 and t == 0:
                assert c == 2 and m[1, 0] == 0.4 and m[0, 0] == -1.0
            if key == 11 and t > 0:
                assert c == 1 and m[0, 0] > 0
            if key in (2, 12):
                np.testing.assert_allclose(m[0, 3:], np.eye(3).ravel())
                assert m[0, 0] == 0
    r = np.random.default_rng(4).normal(size=(64, 3)) * 0.008
    f = np.arange(60).reshape(-1, 3)
    patch = Patches(r, [1, 3], np.arange(64), f)
    u = r.copy()
    u[5, 0] += 0.008
    v = patch.correct(u, np.array([[1, 2], [1, 4]]))
    np.testing.assert_array_equal(v[[1, 3]], r[[1, 3]])
    assert np.linalg.norm(r - v) < np.linalg.norm(r - u)
    pos = np.zeros((76, 3))
    assert stance_delta(pos, pos + 1, np.zeros(3), np.ones(3), 0) == 0
    print("Two-part handoff, clearance patch and stance tests passed")


if __name__ == "__main__":
    test()
    test_regression()
