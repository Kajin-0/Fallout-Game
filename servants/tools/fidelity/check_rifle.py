"""Audit staged shared rifle poses using the actual deformed mesh, without a bake.

Pass the accepted masters root, a private fit_rifle output root and actors.
Pass --overhand to check the right stock grip and wrist turns as well.
Only registered regions are checked for geometric crossings. These tests cannot
detect containment or infer a contact distance from an absence of hits.
"""
import argparse
from pathlib import Path

import numpy as np
import hands
from pauldron import ShellRig
from props import model
from prop_registry import common_rifle
from surface import Surface, crossings
from tracks import load_takes
import rifle_limits as limits
from rifle_envelope import measure
from rifle_pose import hand_frame


def verify_stock_grip(vertices, groups, label):
    """Test the posed finger rings in rifle space, independently of the hold name."""
    def centers(group, count):
        return vertices[groups == group].reshape(count, -1, 3).mean(axis=1)

    palm = centers(0, 6)
    digits = np.array([centers(j, 8) for j in range(1, 5)])
    thumb = centers(5, 7)
    # The broad orientation check also covers releases into the carry.
    # Right hand only. The cross product points from the back to the palm.
    normal = np.cross(digits[0, 0] - digits[3, 0], palm[4] - palm[1])
    if not np.isfinite(normal).all() or np.linalg.norm(normal) < 1e-7:
        raise ValueError((*label, 'invalid right hand'))
    x, _, z = normal / np.linalg.norm(normal)
    drop = np.mean(digits[1:, 0, 2] - digits[1:, -1, 2])
    if not ((z < 0 or x < 0) and z < 0.35 and drop > 0 and thumb[-1, 0] < 0):
        raise ValueError((*label, 'wrong grip orientation', x, z, drop))

    if label[1].endswith('/Fire'):
        # A sideways palm can pass the general carry check with the
        # index alongside the guard. Inspect the wrap in the shared
        # model's own coordinates, including discharge and recovery.
        trigger = np.array([0.0, 0.103, 0.053])
        if not (
            z < -0.30 and palm[3, 2] > 0.110 and abs(palm[3, 0]) < 0.032
            and thumb[0, 0] > 0 and thumb[-1, 0] < -0.020
            and thumb[1, 2] > 0.110 and thumb[-1, 2] < 0.095
            and drop > 0.070 and np.linalg.norm(digits[0, -1] - trigger) < 0.014
        ):
            raise ValueError((*label, 'check firing hand over comb and index at trigger'))


def audit(root, folder, actor, overhand=False):
    q = ShellRig(root, actor)
    mesh = Surface(q)
    vertices, faces, _ = model('huntingRifle')
    rim = vertices[vertices[:, 1] > vertices[:, 1].max() - 1e-6].mean(axis=0)
    n = 0
    bank = load_takes(folder / actor)
    limits.joins(q, bank)
    for key, take in bank.items():
        if not key.startswith('huntingRifle/'):
            raise ValueError('Expected a shared rifle bank')
        previous = None
        for i, (pose, row) in enumerate(take):
            q.restore(key, i, pose, row)
            if q.prop is None:
                if q.rifle_hold:
                    raise ValueError((actor, key, i, 'stale grip'))
                continue
            _, center, basis = q.prop
            v, tri, _ = common_rifle(q)
            if not np.array_equal(tri, faces) or not np.allclose(v, vertices @ basis.T + center, atol=1e-6):
                raise ValueError((actor, key, i, 'changed prop'))
            if np.linalg.norm(center + basis @ rim - q.notes['muzzle']) >= 1e-5:
                raise ValueError((actor, key, i, 'muzzle drift'))
            if limits.active(q.tag):
                limits.audit(q, pose, take[i-1][0] if i else None)
                valid, stats = measure(q, pose, q.deform()[q.source.body])
                if not valid:
                    raise ValueError((actor, key, i, "support sleeve", stats))
                wrist, palm = hand_frame(q.rifle_hold["9"], hands.size(actor))
                if (np.linalg.norm(q.p[11] - center - basis @ wrist) > 1e-5
                        or not np.allclose(q.d[11], basis @ palm @ limits.rot(90), atol=1e-5)):
                    raise ValueError((actor, key, i, "unseated support hand"))
                for name, j in (("elbow9", 10), ("handB", 11)):
                    if np.linalg.norm(np.asarray(row["points"][name]) - q.p[j]) > 1e-5:
                        raise ValueError((actor, key, i, name, "stale joint marker"))
            report = mesh.snapshot(v[tri])['crossings']
            for j, side in [(5, 'R'), (9, 'L')]:
                hv, hf, _, groups = hands.posed(q, j)
                if overhand and j == 5 and q.shapes[j].rstrip('+-') in ('stock', 'trigger'):
                    label = (actor, key, i)
                    verify_stock_grip((hv - center) @ basis, groups, label)
                    if key.split('/')[-1] in ('Raise', 'Lower', 'Dodge', 'Fire'):
                        current = pose[7, :3, :3]
                        # A quarter turn or more between adjacent held keys
                        # signals an abrupt switch of wrist frame.
                        if previous is not None and np.trace(previous.T @ current) <= 1:
                            raise ValueError((*label, 'abrupt wrist rotation'))
                        previous = current
                if (crossings(hv[hf], v[tri]) >= 0).any():
                    raise ValueError((actor, key, i, 'hand', side))
                for pair in ['prop_forearm' + side, 'forearm' + side + '_chest']:
                    if report[pair]['triangles']:
                        raise ValueError((actor, key, i, pair))
            n += 1
    q.audit()
    print(actor, n, 'bearing keys checked')
    return n


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('masters', type=Path)
    p.add_argument('folder', type=Path)
    p.add_argument('actors', nargs='+')
    p.add_argument('--overhand', action='store_true')
    args = p.parse_args()
    for actor in args.actors:
        audit(args.masters, args.folder, actor, args.overhand)
