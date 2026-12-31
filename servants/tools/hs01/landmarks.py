"""Estimate an articulated centerline in the registered standing surface.

The exterior constrains plausible positions. It cannot locate internal anatomy uniquely.
All coordinates are in actor metres. No skin or joint is written to the source.
"""

from dataclasses import dataclass
import numpy as np


@dataclass
class Node:
    name: str
    parent: str
    point: np.ndarray
    family: str
    confidence: str
    evidence: str
    surface: str = "body"
    tip: np.ndarray | None = None


class Sections:
    """Positive ray parity plus first hit along each signed axis, in metres."""

    def __init__(self, triangles):
        self.tri = np.asarray(triangles, float)
        self.low = self.tri.min(1)
        self.high = self.tri.max(1)

    def line(self, p, axis):
        x, y = (axis + 1) % 3, (axis + 2) % 3
        keep = (
            (self.low[:, x] <= p[x])
            & (p[x] <= self.high[:, x])
            & (self.low[:, y] <= p[y])
            & (p[y] <= self.high[:, y])
        )
        a, b, c = self.tri[keep].transpose(1, 0, 2)
        b, c, d = b - a, c - a, p - a
        det = b[:, x] * c[:, y] - c[:, x] * b[:, y]
        with np.errstate(divide="ignore", invalid="ignore"):
            u = (d[:, x] * c[:, y] - c[:, x] * d[:, y]) / det
            v = (b[:, x] * d[:, y] - d[:, x] * b[:, y]) / det
            dist = b[:, axis] * u + c[:, axis] * v - d[:, axis]
        return np.unique(
            dist[(abs(det) > 1e-15) & (u >= -1e-9) & (v >= -1e-9) & (u + v <= 1 + 1e-9)].round(8)
        )

    def probe(self, p):
        hits = []
        votes = 0
        for i in range(3):
            d = self.line(p, i)
            for sign in [-1, 1]:
                ds = sign * d[sign * d > 1e-8]
                hits.append(float(np.min(ds, initial=np.inf)))
                votes += len(ds) % 2
        return votes, np.array(hits)


def estimate(home, standing, faces, hand_meshes):
    # Right +X, anterior +Y, superior +Z. Do not enforce bilateral symmetry.
    body = Sections(standing[faces])
    sections = {"body": body}
    nodes = []

    def add(k, parent, p, family, confidence, why, surface="body", tip=None):
        nodes.append(Node(k, parent, np.asarray(p, float), family, confidence, why, surface, tip))

    def point(z, depth):
        # Depth fraction in a sagittal cut. Skip any interior or disconnected shells.
        x = np.interp(z, home[[0, 2], 2], home[[0, 2], 0])
        ds = body.line([x, 0, z], 1)
        if len(ds) < 2:
            raise ValueError("Incomplete trunk section")
        return np.array([x, ds[0] + depth * (ds[-1] - ds[0]), z])

    add("root", "", [0, 0, 0], "base", "control", "Game ground origin", "world")
    add("pelvis", "root", home[0], "base", "high", "Existing pelvis pivot between hip centers")
    last = "pelvis"
    for k, z, d in [
        ("lumbar1", 1.011, 0.38),
        ("lumbar2", 1.087, 0.42),
        ("lumbar3", 1.16, 0.42),
        ("thoracic1", 1.236, 0.36),
        ("thoracic2", 1.317, 0.31),
        ("thoracic3", 1.402, 0.33),
        ("cervical1", 1.461, 0.40),
        ("cervical2", 1.495, 0.47),
        ("cervical3", 1.528, 0.51),
    ]:
        add(
            k,
            last,
            point(z, d),
            "neck" if k.startswith("cervical") else "spine",
            "low",
            f"Sagittal cut at {z*1000:.0f} mm, {d:.0%} from posterior. Inferred curvature",
        )
        last = k
    add("head", last, home[3], "neck", "medium", "Rigid head pivot above neck", tip=point(1.715, 0.48))
    for side, s, h, l in [("R", 1, 5, 12), ("L", -1, 9, 16)]:

        def nm(k):
            return k + "." + side

        def joint(
            k,
            parent,
            p,
            family,
            why="Registered standing pivot",
            confidence="high",
            surface="body",
            tip=None,
        ):
            add(
                nm(k),
                nm(parent) if parent not in ("thoracic3", "pelvis") else parent,
                p,
                family,
                confidence,
                why,
                surface,
                tip,
            )

        sh, el, wr = home[h : h + 3]
        # Effective sternoclavicular and acromioclavicular pivots.
        sc = point(1.454, 0.79) + [s * 0.024, 0, 0]
        ac = sh + [-s * 0.038, -0.012, 0.024]
        joint(
            "clavicle",
            "thoracic3",
            sc,
            "girdle",
            "Anterior chest slice, inferred medial clavicle",
            "low",
        )
        joint(
            "scapula",
            "clavicle",
            ac,
            "girdle",
            "Inferred AC pivot superior and medial to sleeve pivot",
            "low",
        )

        def segment(k, parent, a, b, family, n):
            joint(k, parent, a, family)
            prev = k
            for j in range(1, n):
                name = k + "Twist" + str(j)
                joint(
                    name,
                    prev,
                    a + (b - a) * j / n,
                    family,
                    f"Collinear roll helper {j}/{n}, no extra hinge",
                    "control",
                )
                prev = name
            return prev

        arm = segment("upperArm", "scapula", sh, el, "arm", 3)
        fore = segment("forearm", arm, el, wr, "fore", 3)
        v, f, groups = hand_meshes[side]

        def rings(i, n):
            section = nm("shell" + str(i))
            sections[section] = Sections(v[f[groups[f[:, 0]] == i]])
            return v[groups == i].reshape(n, -1, 3).mean(1), section

        palm, shell = rings(0, 6)
        joint("wrist", fore, wr, "hand", "Registered cuff and independent palm origin", "high", shell)
        joint(
            "palm",
            "wrist",
            palm[2] * 0.3 + palm[3] * 0.7,
            "hand",
            "Between palm sections 2 and 3",
            "medium",
            shell,
        )
        for i, digit in enumerate(("index", "middle", "ring", "little", "thumb"), 1):
            thumb = i == 5
            r, section = rings(i, 7 if thumb else 8)
            last = "palm"
            for k, (label, t) in enumerate(
                zip(
                    ("CMC", "MCP", "IP") if thumb else ("MCP", "PIP", "DIP"),
                    (0.24, 2.3, 4.35) if thumb else (0.18, 3.04, 5.05),
                )
            ):
                j = int(t)
                name = digit + label
                joint(
                    name,
                    last,
                    r[j] + (t - j) * (r[j + 1] - r[j]),
                    "digits",
                    f"{digit} cross-section {t:.2f} in the resting hand, landmark inferred",
                    "low" if thumb else "medium",
                    section,
                    r[-1] if k == 2 else None,
                )
                last = name
        hip, knee, ankle, toe = home[l : l + 4]
        thigh = segment("thigh", "pelvis", hip, knee, "leg", 3)
        shin = segment("shin", thigh, knee, ankle, "shin", 2)
        joint("ankle", shin, ankle, "foot")
        direction = toe - ankle
        direction[2] = 0
        joint(
            "toe",
            "ankle",
            toe,
            "foot",
            "Registered shoe flex line, phalanges obscured",
            "medium",
            tip=toe + 0.054 * direction / np.linalg.norm(direction),
        )
    if len(nodes) != 76:
        raise ValueError("Unexpected layout")
    return nodes, sections
