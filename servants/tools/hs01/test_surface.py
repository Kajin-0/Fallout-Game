"""Run against a compiled contact.cpp without any private data."""

from pathlib import Path
import sys
import numpy as np
from scipy.spatial import ConvexHull
from contact import Blocked, Generator, Surface, Gate


def check(library):
    corners = 2 * np.array(list(np.ndindex(2, 2, 2)), float) - 1
    mesh = np.vstack((corners, 0.213 * corners + [2.0, 0.031, 0.061]))
    triangles = ConvexHull(corners).simplices
    surface = Surface(library, mesh, np.vstack((triangles, triangles + 8)))
    gate = Gate(surface, mesh, np.repeat([0, 1], 8), np.zeros(16, int))

    class Shift:
        def evaluate(self, c):
            return np.array(c, float).reshape(-1, 1), np.zeros((len(c), 1))

        def deform(self, x, r):
            v = mesh.copy()
            v[8:, 0] += x[0]
            return v

    solver = Shift()
    for dx in (0.0, -4.0):
        gate.frame(solver, [dx], None)
    assert gate.inspect(solver.deform([-2], None))["contained"] == [(1, 0)]
    assert gate.inspect(solver.deform([-1.1], None))["crossings"] > 0
    generate = Generator(solver, solver, gate)
    generate.generate([0.0, -4.0])
    try:
        generate.generate([0.0, -1.0, -2.0, -3.0, -4.0])
    except Blocked as err:
        assert err.indices == [1, 2, 3]
    else:
        raise AssertionError("accepted a move through a solid")
    # A shared vertex alone must not exempt an intersecting pair.
    for tip in [1.0, -0.1]:
        v = np.array([[0, 0, 0], [2.0, 0.0, 0], [0, 2.0, 0], [tip, 1, 1], [tip, 1, -1]])
        test = Surface(library, v, np.array([[0, 1, 2], [0, 3, 4]]))
        assert len(test.pairs(v)) == int(tip > 0)
    print(
        "Separated endpoints, crossing, enclosure, intermediate rejection and vertex adjacency passed."
    )


if __name__ == "__main__":
    check(Path(sys.argv[1]).resolve())
