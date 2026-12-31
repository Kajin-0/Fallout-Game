"""Synthetic tests with no private asset dependencies."""

import numpy as np
from types import SimpleNamespace
from pose_shapes import influences
from selective import distances, classify, Guarded
from contact import Blocked


def test_capsules():
    a = np.array([[0.0, 0.0, 0.0]] * 4)
    b = np.array([[2.0, 0.0, 0.0]] * 4)
    c = np.array([[1.0, -1.0, 0.0], [1.0, 2.0, 0.0], [-1.0, 0.0, 1.0], [4.0, 0.0, 0.0]])
    d = np.array([[1.0, 1.0, 0.0], [1.0, 2.0, 0.0], [2.0, 0.0, 1.0], [3.0, 0.0, 0.0]])
    for h in [distances(a, b, c, d), distances(c, d, b, a)]:
        np.testing.assert_allclose(h, [0, 2, 1, 1])


def test_keys():
    knots = np.array([10, 45, 110, 160])

    def weights(x):
        t = np.zeros(len(knots))
        for i, v in influences(x, knots):
            t[i] = v
        t[0] = 1 - t[1:].sum()
        return t

    for i, k in enumerate(knots):
        np.testing.assert_allclose(weights(k), np.eye(4)[i])
        assert abs(weights(k + 1e-4) - weights(k - 1e-4)).max() < 1e-9
    for k in range(-180, 181):
        assert weights(k).min() > -1e-12


def test_fold_rules():
    # Tiny intersecting pocket faces. Same posed crossing from distant
    # surfaces must fail. Hands are never admitted as garment folds.
    v = (
        np.array(
            [
                [-2.0, 0.0, 0.0],
                [2.0, 0.0, 0.0],
                [0.0, 2.0, 0.0],
                [0.0, -1.0, -1.0],
                [0.0, 1.0, 1.0],
                [0.0, 2.0, -1.0],
            ]
        )
        * 1e-3
    )
    rest = v + [0.202, -0.04, 1.28]
    mesh = SimpleNamespace(face=np.array([0, 0]), f=np.arange(6).reshape(2, 3))

    def soft():
        return bool(classify(mesh, rest, v, dict(bad=np.array([[0, 1]])))[0][0])

    assert soft()
    v *= 6
    assert not soft()
    v /= 6
    rest[:3, 1] += 0.043
    assert not soft()
    rest[:3, 1] -= 0.043
    mesh.face[0] = 1
    assert not soft()


def test_atomic():
    points = np.zeros((3, 1, 3))
    points[1, 0, 1] = 1
    motion = SimpleNamespace(evaluate=lambda _: (points, np.ones((3, 1))))
    skin = SimpleNamespace(deform=lambda p, a: p)
    policy = SimpleNamespace(
        assess=lambda v, p, a: (dict(valid=p[0, 1] == 0), None, None)
    )
    try:
        Guarded(motion, skin, policy).generate({})
    except Blocked as exc:
        assert exc.indices == [1]
    else:
        raise AssertionError("rejected middle pose admitted")


if __name__ == "__main__":
    test_capsules()
    test_keys()
    test_fold_rules()
    test_atomic()
    print(
        "Segment distances, cubic blends, soft and hard contacts, and atomic rejection passed."
    )
