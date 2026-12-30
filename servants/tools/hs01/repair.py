"""Generate the R1 studies from retained private inputs.

Build the existing contact.cpp as for guarded.py. Call this module with
the private directory, library and study number. No playback is available
if a single sample in the proposed trajectory is rejected.
"""

from pathlib import Path
import argparse
import numpy as np
from contact import Generator, Surface, Gate, Blocked
from exercises import exercises
from motion import Motion
from sleeve_field import Field
from replay import load_fit
from trajectory import excursion


def open_study(directory, library):
    rig = load_fit(directory / "neutral.npz")
    with np.load(directory / "surface.npz", allow_pickle=False) as f:
        rest, faces, shells, rings = [f[k] for k in ("rest", "triangles", "shells", "rings")]
    with np.load(directory / "binding.npz", allow_pickle=False) as f:
        skin = Field(
            rig, rest, faces, shells, np.load(directory / "local.npy", allow_pickle=False), f["weights"]
        )
    gate = Gate(Surface(library, rest, faces), rest, shells, rings, rig.points[[20, 52]])
    return Generator(Motion(rig), skin, gate)


def alternative(study):
    # Explicit secondary paths. Neither substitutes for the requested test.
    # Keep the four fingers at full curl. Thumb opposition is still unresolved.
    if study == 6:
        return {"oppose.L": 2.0, "thumbMCP.L": 2.0, "thumbIP.L": 4.0}
    # Let the free arm clear the rotating hip.
    if study == 8:
        return {"shoulderOut.R": 30.0}
    return {}


def solve(generator, study, subdivisions=4):
    ctrl = excursion(generator.motion, study, subdivisions=subdivisions)
    goal = exercises()[study - 1][2]
    rejected = None
    try:
        track = generator.generate(ctrl)
    except Blocked as exc:
        if not alternative(study):
            raise
        rejected = exc.indices
        goal = goal | alternative(study)
        track = generator.generate(excursion(generator.motion, study, goal, subdivisions))
    return goal, rejected, track


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("directory", type=Path)
    cli.add_argument("library", type=Path)
    cli.add_argument("study", type=int, choices=range(1, 15))
    args = cli.parse_args()
    goal, rejected, (xyz, axes, records) = solve(
        open_study(args.directory, args.library.resolve()), args.study
    )
    if rejected:
        print("Original proposal rejected at", len(rejected), "samples")
    print("Admitted", goal, len(records), "samples", len(xyz[::4]), "frames")
