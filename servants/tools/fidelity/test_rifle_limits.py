"""Negative tests on an isolated rifle control bank.

Run with the same masters and controls arguments as check_rifle, followed
by the actor names. No poses, fixtures or assets are written by this test.
"""

import argparse
from pathlib import Path
from unittest.mock import patch

import numpy as np
from scipy.spatial.transform import Rotation

from pauldron import ShellRig
from rifle_pose import swivel
from rifle_envelope import Envelope
import rifle_limits as limits
from tracks import load_takes


def turn(axis, degrees):
    return Rotation.from_rotvec(limits.unit(axis) * np.radians(degrees)).as_matrix()


def exercise(root, bank, actor):
    q = ShellRig(root, actor)
    key = "huntingRifle/Fire"
    m, row = load_takes(bank / actor)[key][0]
    q.restore(key, 0, m, row)
    limits.audit(q, m)
    p = q.p
    upper, fore = limits.unit(np.diff(p[9:12], axis=0))
    hinge = limits.unit(np.cross(upper, fore))
    palm = q.d[11] @ limits.rot(-90)
    passed = []

    def reject(name, test, field, previous=None):
        try:
            limits.audit(q, test, previous)
        except ValueError as exc:
            if field not in str(exc):
                raise AssertionError((actor, name, field, str(exc))) from exc
            passed.append(name)
        else:
            raise AssertionError((actor, name, "accepted malformed arm"))

    def rotate(joint, R):
        u = m.copy()
        u[joint:12, :3, :3] = R @ u[joint:12, :3, :3]
        u[joint:12, :3, 3] = (p[joint:12] - p[joint]) @ R.T + p[joint]
        return u

    # Keep lengths and the rigid transforms intact in the angular tests.
    reject("backward elbow", rotate(10, turn(hinge, -120)), "flexion")
    reject("off-plane hinge", rotate(10, turn(upper, 55)), "plane_error")
    reject("shoulder lift", rotate(9, turn(hinge, 120)), "chest_swing")
    reject("upper twist", rotate(9, turn(upper, 145)), "chest_twist")
    reject("clavicle swing", rotate(8, turn(q.d[1, :, 2], 100)), "clavicle")
    u = m.copy()
    u[10, :3, :3] = turn(fore, 145) @ u[10, :3, :3]
    reject("forearm roll", u, "roll")
    reject("wrist fold", rotate(11, turn(palm[:, 2], 115)), "wrist")
    reject("wrist flip", rotate(11, turn(palm[:, 1], 160)), "wrist_spin")
    reject("wrist deviation", rotate(11, turn(palm[:, 0], 65)), "wrist_side")
    u = m.copy()
    u[10, 0, 3] += 0.05
    reject("dislocated elbow", u, "length_mm")
    u = m.copy()
    u[8, 2, 3] += 0.03
    reject("detached socket", u, "Detached")
    u = m.copy()
    u[10, :3, 0] *= -1
    reject("reflected frame", u, "proper")
    u = m.copy()
    u[10, 2, 0] = np.nan
    reject("non-finite frame", u, "Nonfinite")
    jump = rotate(11, turn(palm[:, 1], 145))
    reject("join flip", m, "Discontinuous", jump)

    # Intercept the actual pre-ranking mask. Even a geometrically
    # reachable wrist must not reach argsort when its chain is illegal.
    real_allowed = limits.allowed
    counts = []

    def track(rig, data):
        ok = real_allowed(rig, data)
        counts.append((len(ok), int(ok.sum())))
        return ok

    real_sort = np.argsort

    def sort(scores, **kwargs):
        total, kept = counts[-1]
        if not 0 < len(scores) == kept < total:
            raise AssertionError("ranking before filter")
        return real_sort(scores, **kwargs)

    with patch.object(limits, "allowed", track), patch.object(np, "argsort", sort):
        chains = swivel(q, 9, p[11], palm)
    if not len(chains):
        raise AssertionError("valid control lost")
    passed.append("filter before sort")
    with patch.object(np, "argsort", side_effect=AssertionError("ranked invalid arm")):
        for label, target, frame, prev in [
            ("unreachable target", p[11] + [0, 2, 0], palm, None),
            ("reversed palm", p[11], palm @ limits.rot(z=180), None),
            ("no continuous candidate", p[11], palm, jump),
        ]:
            if len(swivel(q, 9, target, frame, previous=prev)):
                raise AssertionError(label)
            passed.append(label)

    env = Envelope(q)
    body = q.deform()[q.source.body]
    if not env.accepts(env.measure(m, body)):
        raise AssertionError("valid sleeve lost")
    # Keep all bone transforms fixed. Only perturb the final skin.
    for j, label in [(9, "collapsed cap"), (10, "shifted elbow"), (11, "shifted wrist")]:
        ids = env.markers[j][0]
        edited = body.copy()
        if j == 9:
            edited[ids] = p[j] + 0.32 * (edited[ids] - p[j])
        else:
            edited[ids, 1] += 0.12
        if env.accepts(env.measure(m, edited)):
            raise AssertionError(label)
        passed.append(label)
    print(actor, len(passed), counts[0], ", ".join(passed))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("masters", type=Path)
    p.add_argument("folder", type=Path)
    p.add_argument("actors", nargs="+")
    args = p.parse_args()
    for actor in args.actors:
        exercise(args.masters, args.folder, actor)
