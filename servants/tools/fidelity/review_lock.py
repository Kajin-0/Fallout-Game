"""R16 diagnostic export from the fitted P05.4 controls.

No rank-based selection, fitting over source registrations or automatic
publication. Check every pose after skinning. A diagnostic export may
contain *rejected* poses and records the status separately. Run with
the renderer's environment and rig_intersections.so in $O.
"""

import argparse
import json
from pathlib import Path
import numpy as np
from body_motion import Take
from pauldron import ShellRig
from prop_registry import common_rifle
from rifle_balance import propose
from rig_contact import Body, inspect, require_clear, sweep
from rig_lock import Lock, sample, forward
from rig import align, unit
from rifle_stance import rotate
from rifle_envelope import measure
import rifle_limits as limits
from tracks import encode, load_takes, revision, write_takes
from surface import crossings


def free_reach(q, m, t, direct):
    """Alternative FK path for the unoccupied support hand as it comes
    around the thigh. Preserve bone lengths, endpoints and the right arm."""
    p = m[9, :3, 3]
    d = m[11, :3, 3] - p
    U = align(d, d + np.array([-0.123, 0, 0]) * np.sin(np.pi * t) ** 2)
    m[9:12, :3, :3] = U @ m[9:12, :3, :3]
    m = forward(m, q.zero)
    if direct and t > 0.75:
        f = m[11, :3, 3] - m[10, :3, 3]
        palm = m[11, :3, :3] @ q.zero[11, :3, :3].T @ np.array([0, 0, -1.0])
        bend = -4.0 * np.sin(np.pi * (t - 0.75) * 4) ** 2
        m[11, :3, :3] = rotate(unit(np.cross(f, palm)), np.deg2rad(bend)) @ m[11, :3, :3]
    return m


def interval(q, mesh, key0, a, b, x, y, steps, locked=True, reach=False):
    """Check endpoint-exclusive rotation samples and linear vertex sweeps.
    Interpolate digit shapes in moving wrist coordinates. The shipped
    cels are discrete. This trajectory is a stress test, not playback."""
    if steps < 2:
        raise ValueError("Missing transition samples")
    if x.shape != y.shape or len(x) != mesh.nv + 908:
        raise ValueError("Expected two registered hands")
    m, r = a
    n, s = b
    if reach and (
        not locked
        or key0 not in [("huntingRifle/Walk", 7), ("huntingRifle/Stop5", 0)]
        or "9" in r.get("rifle_hold", {})
        or "9" not in s.get("rifle_hold", {})
    ):
        raise ValueError("Expected a free support hand approaching the rifle")
    previous = x
    for j in range(1, steps + 1):
        t = j / steps
        if j == steps:
            v = y
        else:
            mat = sample(m, n, t, q.zero if locked else None)
            if reach:
                mat = free_reach(q, mat, t, key0[1] == 7)
            q.restore(key0[0], key0[1], mat, r)
            if not locked:
                q.ease_yoke = r.get("rifle_yoke", False) or s.get("rifle_yoke", False)
                q.support_blend = (1 - t) * r.get("rifle_support", 0) + t * s.get("rifle_support", 0)
            v = mesh.vertices(q)
            for k, sl in [(7, slice(mesh.nv, mesh.nv + 454)), (11, slice(mesh.nv + 454, None))]:

                def local(m, x):
                    return (x[sl] - m[k, :3, 3]) @ m[k, :3, :3]

                v[sl] = ((1 - t) * local(m, x) + t * local(n, y)) @ mat[k, :3, :3].T + mat[k, :3, 3]
        yield t, v, sweep(mesh.tree, previous, v)
        previous = v


def validate(q, mesh, lock, key, i, m, row, previous):
    q.restore(key, i, m, row)
    lock.check(q, m)
    if limits.active(q.tag):
        limits.audit(q, m, previous)
    v = mesh.vertices(q)
    if limits.active(q.tag) and not measure(q, m, v[q.source.body])[0]:
        raise ValueError((q.tag, "Deformed support failed"))
    stats, _, _ = inspect(mesh, v)
    if q.prop:
        obj, f, _ = common_rifle(q)
        if (crossings(obj[f], v[mesh.faces]) >= 0).any():
            raise ValueError((q.tag, "Rifle crossing"))
    # Direct previews are allowed for local folds. A torso crossing
    # defeats the point of this diagnostic and must not be exported.
    if stats["torso_arm"] or stats["hand_body"] != stats["cuff"] or stats["hand_hand"]:
        raise ValueError((q.tag, "Unresolved trunk or hand contact", stats))
    return stats


def require_transition(q, mesh, lock, start, end, steps=4):
    """Fail closed, including between controls that pass individually."""
    vertices = []
    for key, i, m, row in (start, end):
        q.restore(key, i, m, row)
        lock.check(q, m)
        vertices.append(mesh.vertices(q))
        require_clear(inspect(mesh, vertices[-1])[0])
    for t, v, events in interval(q, mesh, start[:2], start[2:], end[2:], *vertices, steps):
        if len(events):
            raise ValueError(("Swept crossing", start[:2], end[:2], t, len(events)))
        if t < 1:
            lock.check(q, q.matrices())
            require_clear(inspect(mesh, v)[0])


def prepare(q, mesh, lock, src, source, diagnostic=False):
    entries = json.loads((src / "manifest.json").read_text())["entries"]
    results = {}
    rejected = {}
    for key, take in source.items():
        if not key.startswith("huntingRifle/") or entries[key]["revision"] != revision(take):
            raise ValueError("Expected only fitted rifle controls with matching revisions")
        c = key.split("/")[1]
        poses = []
        rows = []
        for i, (m, row) in enumerate(take):
            if row.get("prop") and not row.get("rifle_yoke"):
                raise ValueError("Expected the original yoke controls")
            u, z = propose(q, c, i, m, row)
            u = u.astype(m.dtype)
            feet = [14, 15, 18, 19]
            if not np.array_equal(m[feet, :3, 3], u[feet, :3, 3]):
                raise ValueError("Moved foot")
            if limits.active(c + str(i)) and z["prop"] != row["prop"]:
                raise ValueError("Moved firing registration")
            stats = validate(q, mesh, lock, key, i, u, z, poses[-1] if i else None)
            try:
                require_clear(stats)
            except ValueError:
                if not diagnostic:
                    raise
                rejected[q.tag] = stats
            # Rejected controls never enter a feasible set, even if the
            # neighboring controls had the same defect in the baseline.
            if poses and not diagnostic:
                require_transition(
                    q,
                    mesh,
                    lock,
                    (key, i - 1, poses[-1], rows[-1]),
                    (key, i, u, z),
                    8 if c in ("Fire", "Raise", "Lower") else 4,
                )
            poses.append(u)
            rows.append(z)
        new = Take(np.stack(poses), rows, take.source + " + R16 rotation-only collision diagnostic")
        entries[key].update(
            source=new.source,
            revision=revision(new),
            control_revision=revision(new),
            baseline=revision(take),
        )
        results[key] = new
    limits.joins(q, results)
    return entries, results, rejected


def export(masters, source, output, diagnostic=False):
    q = ShellRig(masters, "Vault")
    lock = Lock(q)
    mesh = Body(q)
    for folder in ("controls", "bridges"):
        src = source / folder / "Vault"
        dst = output / folder / "Vault"
        entries, results, issues = prepare(q, mesh, lock, src, load_takes(src), diagnostic)
        dst.mkdir(parents=True)
        write_takes(dst, results)
        (dst / "manifest.json").write_text(encode(dict(actor="Vault", entries=entries)) + "\n")
        (dst / "collisions.json").write_text(encode(dict(rejected=issues, review_only=True)) + "\n")
        print(folder, len(issues), "rejected keys", flush=True)
    q.audit()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("masters", "source", "output"):
        parser.add_argument(name, type=Path)
    parser.add_argument(
        "--diagnostic", action="store_true", help="Keep failed poses for human review only"
    )
    args = parser.parse_args()
    export(args.masters, args.source, args.output, args.diagnostic)
