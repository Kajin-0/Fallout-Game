"""Check both stages against every pre-recorded surface digest on original inputs."""

import argparse
import json
import multiprocessing as mp
from pathlib import Path
import numpy as np
from . import Frozen, digest, MANIFEST


def array_hash(array):
    return digest(np.ascontiguousarray(array).tobytes())


def check(key):
    pose, expected = jobs[key]
    native = mesh.pose(pose)[0]
    before = array_hash(native)
    surfaces = solver.pair(pose, native)
    if before != array_hash(native) or array_hash(pose) != key:
        raise ValueError("Mutation during replay")
    for name, v in zip(("P05", "R01"), surfaces):
        if array_hash(v) != expected[name]:
            raise ValueError(f"{name} geometry mismatch at {key}")
    return key


def main():
    global jobs, mesh, solver
    from native_body import Native

    p = argparse.ArgumentParser(description=__doc__)
    for k in ("masters", "actions", "original"):
        p.add_argument(k, type=Path)
    p.add_argument("--workers", type=int, default=1)
    args = p.parse_args()
    mesh = Native(args.masters, MANIFEST["actor"])
    solver = Frozen(mesh, args.original)
    expected = json.loads((args.original / "comparison.json").read_text())

    def poses(path):
        with np.load(path, allow_pickle=False) as buf:
            if buf["names"].tolist() != mesh.names:
                raise ValueError("Incorrect channel order")
            return buf["poses"]

    pilot = poses(args.original / "poses.npz")
    archive = dict(mesh.clips)
    for file in sorted(args.actions.glob("issue*.npz")):
        archive[file.stem[6:].capitalize() or "Survey"] = poses(file)
    if (len(pilot), len(archive), sum(map(len, archive.values()))) != (433, 11, 112):
        raise ValueError("Incomplete archive")
    jobs = {}
    for frames, records in [(pilot, expected["pilot"])] + [
        (v, expected["archive"][k]) for k, v in archive.items()
    ]:
        for m, row in zip(frames, records["samples"], strict=True):
            key = array_hash(m)
            if key != row["pose"] or (key in jobs and jobs[key][1] != row["geometry"]):
                raise ValueError("Incorrect pose or reference")
            jobs[key] = m, row["geometry"]
    with mp.get_context("fork").Pool(args.workers) as pool:
        verified = set(pool.map(check, list(jobs), chunksize=2))
    if verified != set(jobs):
        raise ValueError("Incomplete verification")
    mesh.assert_intact()
    print(
        json.dumps(
            dict(
                version=MANIFEST["version"],
                pilot=len(pilot),
                archive=sum(map(len, archive.values())),
                distinct=len(verified),
                stages=["P05", "R01"],
                bit_exact=True,
            )
        )
    )


if __name__ == "__main__":
    main()
