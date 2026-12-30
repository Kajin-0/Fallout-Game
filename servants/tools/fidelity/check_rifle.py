"""Audit staged P05 poses using the actual deformed mesh, without a bake.

Pass the accepted masters root, a private fit_rifle output root and actors.
This checks geometric crossings only on registered regions. It cannot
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


def audit(root, folder, actor):
    q = ShellRig(root, actor)
    mesh = Surface(q)
    vertices, faces, _ = model('huntingRifle')
    rim = vertices[vertices[:, 1] > vertices[:, 1].max() - 1e-6].mean(axis=0)
    n = 0
    for key, take in load_takes(folder / actor).items():
        if not key.startswith('huntingRifle/'):
            raise ValueError('Expected a shared rifle bank')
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
                hv, hf, *_ = hands.posed(q, j)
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
    args = p.parse_args()
    for actor in args.actors:
        audit(args.masters, args.folder, actor)
