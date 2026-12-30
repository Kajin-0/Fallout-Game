"""Recover the skinned exercise study with a private neutral and binding.

Usage: python guarded.py <private-directory> <compiled-contact-library> 8
The library is built with c++ -O3 -shared -fPIC -std=c++17 contact.cpp.
No protected mesh, neutral fit or weights are included here.
"""

import argparse
from pathlib import Path
import numpy as np
from replay import load_fit
from skin76 import ElevationSkin
from motion import Motion
from contact import Generator, Gate, Surface, Blocked
from exercises import exercises, sample


def proposals(motion, study):
    requested = exercises()[study - 1][2]
    yield requested
    # Review choices, not new joint limits. Keep the original phase law
    # and avoid discontinuities from per-frame hard clamping.
    factors = {1: 0.685, 2: 0.4, 3: 0.9, 6: 0.75, 7: 0.70, 9: 0.25, 11: 0.75, 13: 0.45}
    if study == 8:
        yield dict(requested, **{"shoulderOut.R": 30.0})
    elif study in factors:
        goal = {k: motion.rest[k] + factors[study] * (v - motion.rest[k]) for k, v in requested.items()}
        if study == 3:
            goal["armTurn.L"] = 40.0
        yield goal


def solve(generator, study, substeps=4):
    if not 1 <= study <= len(exercises()) or substeps < 2:
        raise ValueError("Unknown movement or missing subframes")
    end = 119 * substeps
    i = np.arange(end + 1)
    phase = np.minimum(i, end - i) / end
    last = None
    for goal in proposals(generator.motion, study):
        ctrl = sample(generator.motion.rest, goal, phase)
        try:
            p, a, records = generator.generate(ctrl)
        except Blocked as err:
            last = err
            continue
        return goal, p[::substeps], a[::substeps], records
    raise last


def open_study(path, library):
    rig = load_fit(path / "neutral.npz")
    with np.load(path / "surface.npz", allow_pickle=False) as f:
        v, faces, g, rings = [f[k] for k in ("rest", "triangles", "shells", "rings")]
    with np.load(path / "binding.npz", allow_pickle=False) as f:
        skin = ElevationSkin(rig, v, f["weights"], np.load(path / "local.npy", allow_pickle=False), g)
    surface = Surface(library, v, faces)
    return Generator(Motion(rig), skin, Gate(surface, v, g, rings, rig.points[[20, 52]]))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("library", type=Path)
    parser.add_argument("study", type=int, choices=range(1, 15))
    args = parser.parse_args()
    gen = open_study(args.directory, args.library.resolve())
    goal, p, a, audits = solve(gen, args.study)
    print(exercises()[args.study - 1][0], goal)
    print(len(audits), "samples passed for", len(p), "playback frames")
