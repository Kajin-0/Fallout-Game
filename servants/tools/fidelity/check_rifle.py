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


def verify_stock_grip(vertices, groups, label):
    """Test the posed finger rings in rifle space, independently of the hold name."""
    def centers(group, count):
        return vertices[groups == group].reshape(count, -1, 3).mean(axis=1)

    palm = centers(0, 6)
    digits = np.array([centers(j, 8) for j in range(1, 5)])
    thumb = centers(5, 7)
    # The palm faces down during carry, in toward the wood during firing.
    # Right hand only. The cross product points from the back to the palm.
    normal = np.cross(digits[0, 0] - digits[3, 0], palm[4] - palm[1])
    if not np.isfinite(normal).all() or np.linalg.norm(normal) < 1e-7:
        raise ValueError((*label, 'invalid right hand'))
    x, _, z = normal / np.linalg.norm(normal)
    drop = np.mean(digits[1:, 0, 2] - digits[1:, -1, 2])
    if not ((z < 0 or x < 0) and z < 0.35 and drop > 0 and thumb[-1, 0] < 0):
        raise ValueError((*label, 'wrong grip orientation', x, z, drop))


def audit(root, folder, actor, overhand=False):
    q = ShellRig(root, actor)
    mesh = Surface(q)
    vertices, faces, _ = model('huntingRifle')
    rim = vertices[vertices[:, 1] > vertices[:, 1].max() - 1e-6].mean(axis=0)
    n = 0
    for key, take in load_takes(folder / actor).items():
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
