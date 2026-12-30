"""Run with the renderer environment and the registered master directory."""

from pathlib import Path
import sys
import numpy as np
from pauldron import ShellRig
from rig import align
from rig_lock import Lock, forward
from rig_contact import Body, Tree, classify, inside, components, sweep, inspect, require_clear


def synthetic():
    v = np.array([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1.0]], float)
    f = np.array([[0, 1, 2], [0, 2, 3], [0, 1, 3], [1, 2, 3]])
    x = np.vstack([v, 0.12 * v + 0.09])
    faces = np.vstack([f, f + 4])
    comp = np.repeat([0, 1], 4)
    tree = Tree(x, faces, comp)
    assert not len(tree.scan(x)[0])
    assert np.all(inside(tree, x, comp)[4:, 0] == 3)
    x[4:, 0] += 0.61
    assert len(tree.scan(x)[0])
    x[4:] += 1
    assert not len(tree.scan(x)[0]) and not inside(tree, x, comp).any()
    tri = np.vstack((v[:3], v[:3] * 0.2 + [0.06, 0.02, 0]))
    tree = Tree(tri, np.arange(6).reshape(2, 3), [0, 0])
    assert tree.scan(tri)[0].tolist() == [[0, 1, 2]]
    tri[3:, 2] = [-1, 1, 1]
    assert tree.scan(tri)[0].tolist() == [[0, 1, 1]]
    tri[3:, 2] = -1
    end = tri.copy()
    end[3:, 2] = 1
    assert not len(tree.scan(tri)[0]) and not len(tree.scan(end)[0])
    assert len(sweep(tree, tri, end)) >= 3
    assert not len(sweep(tree, tri, tri + [0.02, 0, 0]))
    # Two faces around a common pivot may fold through each other.
    fan = np.array([[0.0, 0.0, 0.0], [1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.3, 0.4, -1.0], [0.3, 0.4, 1.0]])
    tree = Tree(fan, [[0, 1, 2], [0, 3, 4]], [0, 1])
    assert tree.scan(fan)[0].tolist() == [[0, 1, 1]]
    fan[3:, 0] = -0.3
    assert not len(tree.scan(fan)[0])
    print("shared vertex crossing and point contact distinguished")
    print("swept tunnel, rigid translation passed")
    print("nested, crossed, separated, coplanar and within-region passed")


def test(root):
    q = ShellRig(root, "Vault")
    lock = Lock(q)
    mesh = Body(q)
    m = forward(q.zero, q.zero)

    def check(m):
        q.restore("huntingRifle/Idle", 0, m, dict(hands=["rest", "rest"]))
        lock.check(q, m)

    check(m)
    for i, j, k, value in [(5, 0, 3, 0.001), (9, 1, 1, 0.05), (12, 2, 2, 0.2), (1, 0, 0, np.nan)]:
        bad = m.copy()
        bad[i, j, k] += value
        try:
            check(bad)
        except ValueError:
            continue
        raise AssertionError("Failed to catch bad controller")
    check(m)
    for key in ["ease_yoke", "support_blend"]:
        setattr(q, key, True)
        try:
            lock.check(q, m)
        except ValueError:
            setattr(q, key, False)
            continue
        raise AssertionError(key)
    for change in ("w", "v", "scale", "neutral", "zero", "names", "bind"):
        old = getattr(q, change)
        if change == "names":
            replacement = list(reversed(old))
        elif change == "scale":
            replacement = 1.01
        else:
            replacement = old.copy()
            replacement.flat[-1] += 0.01
        setattr(q, change, replacement)
        try:
            lock.check_source(q)
        except ValueError:
            pass
        else:
            raise AssertionError(change)
        finally:
            setattr(q, change, old)
    print("mutated rest mesh, weights, hierarchy, reference, inverse bind and scale rejected")
    for label, bent in [("standing", False), ("left humerus through ribs", True)]:
        if bent:
            m[9, :3, :3] = align(q.home[10] - q.home[9], [0.23, 0.03, -0.17]) @ m[9, :3, :3]
            m = forward(m, q.zero)
        check(m)
        v = mesh.vertices(q)
        hits, x = mesh.tree.scan(v)
        n = int(classify(mesh, hits)["upperL_chest"].sum())
        assert bool(n) == bent
        print(label, "left upper vs torso", n, "raw pairs", len(hits))
        votes = inside(mesh.tree, v, components(mesh))
        assert np.any(votes)
        if bent:
            try:
                require_clear(inspect(mesh, v)[0])
            except ValueError:
                pass
            else:
                raise AssertionError("interpenetrating upper arm accepted")


if __name__ == "__main__":
    from rifle_intervals import edges

    graph = list(edges())
    assert len(set(graph)) == len(graph) == 116
    assert len({key for link in graph for key in link}) == 100
    assert (("Fire", 1), ("Fire", 6)) in graph
    synthetic()
    test(Path(sys.argv[1]))
