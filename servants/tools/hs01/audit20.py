"""Read the registered actor through LockedRig. Only evaluate the historical weights."""

import json
from pathlib import Path
import numpy as np


def rel(m, parents):
    return np.linalg.inv(m[parents]) @ m[1:]


def audit(q, poses):
    root = Path(q.root) / "registered"
    records = json.loads((root / "Vault-scene.json").read_text())["bones"]
    names = q.names
    if len(names) != 20 or records[names[0]]["parent"] is not None:
        raise ValueError("Require the 20-transform Vault registration")
    parents = np.array([names.index(records[k]["parent"]) for k in names[1:]])
    if np.any(parents >= np.arange(1, 20)):
        raise ValueError("Invalid parents")
    with np.load(root / "Vault-skin.npz") as geo:
        w = geo["weights"]
        for name, ref in [("names", names), ("bind", q.neutral), ("zero", q.zero)]:
            np.testing.assert_array_equal(geo[name], ref)
    np.testing.assert_array_equal(w[q.source.body], q.w)
    np.testing.assert_allclose([records[k]["rest"] for k in names], q.neutral, atol=3e-6)
    if w.min() < 0 or not np.isfinite(w).all():
        raise ValueError("Invalid weights")
    np.testing.assert_allclose(w.sum(1), 1, atol=1e-6)
    np.testing.assert_allclose(q.neutral @ q.bind, np.tile(np.eye(4), (20, 1, 1)), atol=1e-10)
    offset = rel(q.zero, parents)[:, :3, 3]
    delta = np.linalg.norm(offset - rel(q.neutral, parents)[:, :3, 3], axis=1)
    bones = []
    for j, k in enumerate(names):
        bones.append(
            dict(
                index=j,
                name=k,
                parent=records[k]["parent"] or "world",
                body_affected=int((q.w[:, j] > 0).sum()),
                body_mass=round(float(q.w[:, j].sum()), 3),
                protected_affected=int((w[q.source.head, j] > 0).sum()),
                stand_bind_pivot_delta_mm=round(float(delta[j - 1]) * 1e3, 5) if j else "",
                bind_det=round(float(np.linalg.det(q.neutral[j, :3, :3])), 8),
                orthogonality_max=float(
                    abs(q.neutral[j, :3, :3].T @ q.neutral[j, :3, :3] - np.eye(3)).max()
                ),
                inverse_error=float(abs(q.neutral[j] @ q.bind[j] - np.eye(4)).max()),
                body_dominant=int((q.w.argmax(axis=1) == j).sum()),
                bind_length_mm=round(1000 * records[k]["length"], 2),
            )
        )
    xyz = q.source.v
    e = np.unique(np.sort(np.stack((q.faces, np.roll(q.faces, 1, 1)), -1).reshape(-1, 2), 1), axis=0)
    base = np.linalg.norm(xyz[e[:, 0]] - xyz[e[:, 1]], axis=1)
    mask = (base > 0.002) & ~q.source.keep[e].all(1)
    e = e[mask]
    base = base[mask]
    x, y, z = xyz.T
    zones = {
        "torso": (abs(x) < 0.15) & (z > 1.02) & (z < 1.36),
        "collar": (abs(x) < 0.18) & (z > 1.42) & (z < 1.56),
    }
    for side, h in [("R", 1), ("L", -1)]:
        for name, low, high, lo in [
            ("shoulder", 1.36, 1.56, 0.16),
            ("elbow", 1.15, 1.25, 0.22),
            ("cuff", 0.89, 1.01, 0.29),
        ]:
            zones[name + "." + side] = (x * h > lo) & (z > low) & (z < high)
    zones = {name: np.where(m[e].all(1))[0] for name, m in zones.items()}
    rows = []
    for clip, index, m in poses:
        m = m.astype(float)
        q.restore("body/Diagnostic", index, m, {"hands": ["rest", "rest"]})
        v = q.deform()
        if clip == "bind":
            np.testing.assert_allclose(v, xyz, atol=1e-6)
        strain = np.linalg.norm(v[e[:, 0]] - v[e[:, 1]], axis=1) / base - 1
        err = abs(strain)
        off = np.linalg.norm(rel(m, parents)[:, :3, 3] - offset, axis=1) * 1e3
        row = dict(
            clip=clip,
            key=index,
            worst_pivot=names[1 + off.argmax()],
            parent_shift_mm=round(float(max(off)), 4),
        )
        for name, ids in zones.items():
            row[name + "_edges"] = len(ids)
            row[name + "_p95_pct"] = round(np.percentile(err[ids], 95) * 100, 2)
            row[name + "_compressed20_pct"] = round(float(np.mean(strain[ids] < -0.2)) * 100, 2)
            row[name + "_stretched20_pct"] = round(float(np.mean(strain[ids] > 0.2)) * 100, 2)
        rows.append(row)
    q.audit()
    return bones, rows
