"""Offline Vault male equipment adapter. Registered matrices are in metres.

The input registration owns the palm frames, finger curls and prop sockets.
The archived clavicle solve already aligns the sockets. Close the small
residual by swinging the arm segments toward the fitted elbow and wrist,
retaining the original twist. Never stretch a segment or scale a prop.
"""
import numpy as np
from gate_motion import forward
from vault_unarmed import bind


def register(rig, centres, controls, registered, shortest):
    p, a, _ = controls
    rot = a @ rig.A.transpose(0, 2, 1)
    for j, k in [(14, 5), (46, 9)]:
        elbow, wrist = registered[k + 1:k + 3, :3, 3]
        # When a taut hold falls outside the two-link reach, glide the
        # socket along its clavicular arc before solving the elbow.
        root = p[j-2]
        beam = p[j] - root
        target = wrist - root
        distance = np.linalg.norm(target)
        reach = np.linalg.norm(p[j+3]-p[j]) + np.linalg.norm(p[j+6]-p[j+3])
        if np.linalg.norm(wrist-p[j]) > reach + 1e-7:
            ray = target / distance
            radius = np.linalg.norm(beam)
            u = min(radius, (distance**2 + radius**2 - reach**2)/(2*distance))
            perpendicular = beam - (ray @ beam)*ray
            perpendicular /= max(1e-10, np.linalg.norm(perpendicular))
            wanted = ray*u + perpendicular*np.sqrt(max(0., radius**2-u*u))
            rot[j-2:j] = shortest(beam, wanted) @ rot[j-2:j]
            p, _, _ = forward(rig, rot, p[0] - centres[0])
        shoulder = p[j]
        axis = wrist - shoulder
        d = np.linalg.norm(axis)
        if d < 1e-6:
            raise ValueError("Degenerate wrist target")
        axis /= d
        u, v = p[j + 3] - shoulder, p[j + 6] - p[j + 3]
        lengths = np.linalg.norm([u, v], axis=1)
        d = np.clip(d, abs(lengths[0] - lengths[1]) + 1e-9, sum(lengths))
        along = (d*d + lengths[0]**2 - lengths[1]**2) / (2*d)
        pole = elbow - shoulder
        pole -= (pole @ axis) * axis
        radial = np.sqrt(max(0., lengths[0]**2 - along**2))
        if radial > 1e-6 and np.linalg.norm(pole) < 1e-9:
            raise ValueError("Undefined elbow plane")
        fore = along*axis + radial*pole/max(1e-12, np.linalg.norm(pole))
        rot[j:j+3] = shortest(u, fore) @ rot[j:j+3]
        rot[j+3:j+6] = shortest(v, axis*d - fore) @ rot[j+3:j+6]
    return forward(rig, rot, p[0] - centres[0])


def equip(rig, centres, rest, head, pigment, hand_ids):
    skin = bind(rig, centres, rest, head, pigment)
    if np.any(head[hand_ids]) or len(np.unique(hand_ids)) != len(hand_ids):
        raise ValueError("Invalid detachable hand map")

    def surface(p, a, sample, hands):
        if hands.shape != (len(hand_ids), 3) or not np.isfinite(hands).all():
            raise ValueError("Bad registered hands")
        out = skin("Vault", None, p, a, sample)
        out[hand_ids] = hands
        return out
    return surface
