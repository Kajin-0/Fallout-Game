"""Offline schedule and pose validation for supplied VF01 matrices."""

import numpy as np
from . import digest


def schedule(plan):
    seq = plan["sweeps"] + plan["compounds"]
    if plan["fps"] != 24 or plan["facings"] != "NE E SE SW W NW".split():
        raise ValueError("Unexpected sampling or view order")
    pos = 0
    expected = [
        (f"{prefix}{n + 1:02}", size)
        for prefix, count, size in [("S", 40, 48), ("C", 8, 72), ("H", 4, 72)]
        for n in range(count)
    ]
    for (name, length), row in zip(expected, seq, strict=True):
        if (row["id"], row["start"], row["end"], row.get("holdout", False)) != (
            name,
            pos,
            pos + length,
            name.startswith("H"),
        ):
            raise ValueError(f"Invalid sequence at {name}")
        pos += length
    if [r["id"] for r in seq if r["pilot"]] != plan["pilot_order"] or len(
        plan["pilot_order"]
    ) != 8:
        raise ValueError("Pilot sequence mismatch")
    return seq


def indices(ms, repeats=1, fps=24):
    """Nearest display samples at frame centres. Carry phase through loop boundaries."""
    a = np.asarray(ms, dtype=float)
    if (
        a.ndim != 1
        or len(a) == 0
        or not np.all(np.isfinite(a) & (a > 0))
        or repeats < 1
        or fps <= 0
    ):
        raise ValueError("Missing or invalid exposure")
    bounds = np.cumsum(np.tile(a, repeats))
    t = (0.5 + np.arange(round(bounds[-1] * fps / 1000))) * 1000 / fps
    return np.searchsorted(bounds, t, side="right") % len(a)


def verify_pose_stream(poses, channels):
    if (
        poses.shape[1:] != (channels, 4, 4)
        or poses.ndim != 4
        or not len(poses)
        or not np.all(np.isfinite(poses))
    ):
        raise ValueError("Invalid pose array")
    r = poses[:, :, :3, :3]
    if (
        not np.allclose(r @ r.swapaxes(-1, -2), np.eye(3), atol=1e-8, rtol=0)
        or np.min(np.linalg.det(r)) < 0.999999
        or not np.allclose(poses[:, :, 3], [0, 0, 0, 1])
    ):
        raise ValueError("Nonrigid input")


def verify_flex(plan, poses, pilot, locked):
    seq = schedule(plan)
    if len(poses) != seq[-1]["end"] + 1 or len(pilot) != 433 or len(locked) != 4:
        raise ValueError("Missing endpoint or evidence")
    verify_pose_stream(poses, pilot.shape[1])
    cursor = 0
    for row in seq:
        chunk = poses[row["start"] : row["end"] + 1]
        if not all(np.array_equal(v, pilot[0]) for v in [chunk[0], chunk[-1]]):
            raise ValueError("Missing shared neutral")
        if row["pilot"]:
            if chunk.tobytes() != pilot[cursor : cursor + len(chunk)].tobytes():
                raise ValueError("Pilot changed")
            cursor += len(chunk) - 1
        if row.get("holdout") and digest(chunk.tobytes()) != locked[row["id"]]:
            raise ValueError("Reserved motion changed")
    if cursor != 432:
        raise ValueError("Incomplete pilot")


def verify_keys(samples, stream, originals):
    seen = set()
    for m, key in zip(stream, samples, strict=True):
        if key is None:
            continue
        action, i = key
        if i < 0 or m.tobytes() != originals[action][i].tobytes():
            raise ValueError("Key changed")
        seen.add((action, i))
    if seen != {(k, i) for k, v in originals.items() for i in range(len(v))}:
        raise ValueError("Missing action key")
    return len(seen)


def face_order(vertices, faces):
    """Interleave the quantized bind coordinates to keep nearby faces together."""
    c = vertices[faces].mean(1)
    cells = np.clip(
        (c - c.min(0)) * 1023 / np.maximum(np.ptp(c, axis=0), 1e-12), 0, 1023
    ).astype(np.int32)
    code = np.zeros(len(c), np.int32)
    for axis, values in enumerate(cells.T):
        for shift in range(10):
            code |= ((values >> shift) & 1) << (3 * shift + axis)
    return np.argsort(code, kind="stable")


class Crossings:
    """Count strict sampled edge/triangle intersections, grouped by material region."""

    def __init__(self, lib, bind, faces, labels, stride=1, separation=0):
        import ctypes as ct

        self.vertices = np.ascontiguousarray(bind, np.float64)
        self.labels = np.ascontiguousarray(labels, np.int32)
        f = np.ascontiguousarray(faces, np.int32)
        if (
            self.vertices.shape != (len(labels), 3)
            or self.labels.ndim != 1
            or f.ndim != 2
            or f.shape[1] != 3
            or f.min() < 0
            or f.max() >= len(labels)
            or self.labels.min() < 0
            or self.labels.max() > 255
            or stride < 1
            or separation < 0
        ):
            raise ValueError("Invalid contact mesh")
        self.faces = f[face_order(self.vertices, f)]
        self.size = int(self.labels.max()) + 1
        self.stride = stride
        self.separation = separation
        self.test = ct.CDLL(str(lib)).crossings
        ptr = ct.c_void_p
        self.test.argtypes = [
            ptr,
            ptr,
            ptr,
            ct.c_int,
            ptr,
            ct.c_int,
            ct.c_int,
            ct.c_double,
            ptr,
        ]
        self.test.restype = ct.c_int

    def __call__(self, posed):
        x = np.ascontiguousarray(posed, np.float64)
        if x.shape != self.vertices.shape or not np.isfinite(x).all():
            raise ValueError("Invalid contact surface")
        pairs = np.zeros((self.size, self.size), dtype=np.int32)
        n = self.test(
            x.ctypes.data,
            self.vertices.ctypes.data,
            self.faces.ctypes.data,
            len(self.faces),
            self.labels.ctypes.data,
            self.size,
            self.stride,
            self.separation,
            pairs.ctypes.data,
        )
        if n < 0 or n != pairs.sum():
            raise ValueError("Invalid contact count")
        return pairs


def project_drift(points, cameras, pixels_per_m):
    """Maximum screen-space distance from the first point in each view."""
    delta = np.asarray(points) - points[0]
    return np.linalg.norm(
        np.einsum("nd,vkd->nvk", delta, cameras) * pixels_per_m, axis=-1
    )


def motion_metrics(points):
    """Largest per-vertex step and centred second difference, in source units."""
    x = np.asarray(points, dtype=np.float64)
    if x.ndim != 3 or x.shape[-1] != 3 or not len(x) or not np.isfinite(x).all():
        raise ValueError("Expected finite samples, probes and XYZ")
    steps = np.zeros(len(x))
    accel = np.zeros(len(x))
    d = np.diff(x, axis=0)
    steps[1:] = np.linalg.norm(d, axis=-1).max(axis=1)
    accel[1:-1] = np.linalg.norm(np.diff(d, axis=0), axis=-1).max(axis=1)
    return steps, accel


def paired_metrics(native, corrected, edges, rest):
    """Use exactly the same supplied edge indices for both stages."""
    e = np.asarray(edges)
    bind = np.asarray(rest)
    if e.ndim != 2 or e.shape[1] != 2 or e.min() < 0 or e.max() >= len(bind):
        raise ValueError("Invalid edge set")
    i, j = e.T
    d = np.linalg.norm(bind[i] - bind[j], axis=1)
    if not np.all(np.isfinite(d) & (d > 0)):
        raise ValueError("Invalid bind length")
    result = {}
    masks = []
    for key, v in (("native", native), ("R01", corrected)):
        if v.shape != bind.shape:
            raise ValueError("Wrong topology")
        a = np.linalg.norm(v[i] - v[j], axis=1) / d
        if not np.isfinite(a).all():
            raise ValueError("Non-finite ratio")
        masks.append(a < 0.5)
        result[key] = dict(
            p01=float(np.quantile(a, 0.01)),
            p99=float(np.quantile(a, 0.99)),
            under_half=int(masks[-1].sum()),
            over2=int((a > 2).sum()),
        )
    result["new_short"] = int((masks[1] & ~masks[0]).sum())
    return result


def split_results(plan, rows):
    """Independent scores for sweeps, combined cases and untouched holdouts."""
    seq = schedule(plan)
    if set(rows) != {a["id"] for a in seq}:
        raise ValueError("Missing or extra scores")
    return {
        phase: {a["id"]: rows[a["id"]] for a in seq if a["id"].startswith(prefix)}
        for phase, prefix in zip("ABC", "SCH")
    }


def stance(points, planted, cameras, pixels_per_m, travel=None):
    """Per-view drift from each plant onset. Keep released points unscored."""
    xyz = np.asarray(points, dtype=float)
    mask = np.asarray(planted, dtype=bool)
    if xyz.shape != (len(mask), 3) or mask.ndim != 1 or pixels_per_m <= 0:
        raise ValueError("Invalid contact trajectory")
    if travel is not None:
        if np.shape(travel) != xyz.shape:
            raise ValueError("Missing root travel")
        xyz = xyz + travel
    if not np.isfinite(xyz).all():
        raise ValueError("Non-finite contact")
    out = np.full((len(mask), len(cameras)), np.nan)
    changes = np.flatnonzero(np.diff(np.r_[False, mask, False]))
    for start, end in changes.reshape(-1, 2):
        out[start:end] = project_drift(xyz[start:end], cameras, pixels_per_m)
    return out


def relative_rotations(poses, parents, rest):
    """Parent-relative skinning rotations expressed as changes from neutral."""
    r = poses[:, :, :3, :3]
    if len(parents) != r.shape[1] or rest.shape != poses.shape[1:]:
        raise ValueError("Channel count mismatch")

    def local(m):
        result = m.copy()
        for i, parent in enumerate(parents):
            if parent is not None:
                result[..., i, :, :] = (
                    m[..., parent, :, :].swapaxes(-1, -2) @ m[..., i, :, :]
                )
        return result

    return local(r) @ local(rest[:, :3, :3]).swapaxes(-1, -2)


def neighbours(index, frames, radius):
    """Source indices for slow review including both sides of a transition."""
    if not 0 <= index < frames or radius < 0:
        raise ValueError("Invalid review interval")
    return range(max(0, index - radius), min(frames, index + radius + 1))
