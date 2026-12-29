"""Six-direction sheet 133-0. Fit to the blue-suit native skeleton only.

The strip is a one-shot gesture bookended by the resting pose. Work in
native world metres. Use the art's ankle separation, weight-bearing right
leg, staggered left boot and unequal hand heights. Keys are exposures,
never interpolated. Keep Walk and Punch independent of this solve.
"""
import hashlib
import json
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from native_body import Native
from shelves import pack

HEADINGS = ('NE', 'E', 'SE', 'SW', 'W', 'NW')
# L and R hand progress, rib turn, additional gaze turn. Recheck the
# earlier akimbo key boundaries against strip 0. The shoulder turns to
# profile at 9–12. The hand on the nearer hip releases last at 16.
KEYS = (
    (0, 0, 0, 0), (.20, .25, 0, 0), (.51, .61, 0, 0), (.83, 1, 0, 0),
    (1, 1, 0, 0), (1, 1, -3, -7), (1, 1, -7, -15), (1, 1, -6, -12),
    (1, 1, 1, 5), (1, 1, 10, 21), (1, 1, 16, 29), (1, 1, 18, 30),
    (1, 1, 18, 30), (1, 1, 10, 17), (1, 1, 2, 4), (.83, .94, 0, 0),
    (.41, .47, 0, 0), (0, 0, 0, 0),
)


def unit(v):
    return v / np.linalg.norm(v)


def aim(u, v):
    axis = np.cross(unit(u), unit(v))
    if np.linalg.norm(axis) < 1.e-9:
        return np.eye(3)
    angle = np.arctan2(np.linalg.norm(axis), unit(u) @ unit(v))
    return Rotation.from_rotvec(unit(axis) * angle).as_matrix()


def rotate(x, y, z):
    return Rotation.from_euler('xyz', [x, y, z], degrees=True).as_matrix()


class Figure:
    def __init__(self, model):
        self.q = q = model
        self.m = np.repeat(np.eye(4)[None], len(q.names), axis=0)
        self.parent = q.controls['parent']
        self.joints = {k: np.array(q.profile['rest'][k])[:3, 3] for k in q.names}

    def at(self, name):
        m = self.m[self.q.names.index(self.parent[name])]
        return m[:3, :3] @ self.joints[name] + m[:3, 3]

    def set(self, name, turn, pivot=None):
        m = self.m[self.q.names.index(name)]
        m[:3, :3] = turn
        m[:3, 3] = (self.at(name) if pivot is None else pivot) - turn @ self.joints[name]

    def link(self, a, b, c, end, pole):
        start = self.at(a)
        u = self.joints[b] - self.joints[a]
        v = self.joints[c] - self.joints[b]
        n = unit(end - start)
        d = np.linalg.norm(end - start)
        x = (d*d + u@u - v@v)/(2*d)
        if x*x > u@u:
            raise ValueError((a, 'unreachable', end))
        joint = start + n*x + np.sqrt(u@u - x*x)*unit(pole - n*(n@pole))
        self.set(a, aim(u, joint-start))
        self.set(b, aim(v, end-joint))
        assert np.linalg.norm(self.at(c)-end) < 1.e-7

    def pose(self, index):
        left, right, turn, glance = KEYS[index]
        # From the front pair of views the ankle centres are about 6
        # of 60px apart. Profile views show a half-boot stagger.
        hold = min(left, right)
        shift = .031*(1-hold)
        self.set('pelvis', rotate(0, 1.1+2*hold, -1.8), [shift, -.019-.012*hold, 1.002+.008*hold])
        self.set('chest', rotate(1.5, -2.6, turn-2))
        self.set('head', rotate(3, 0, turn+glance))
        for side, sign, lift in (('.L', -1, left), ('.R', 1, right)):
            boot = 'boot'+side
            # Native female boot orientation and floor, never a donor leg.
            foot = self.q.clips['Punch'][-1][self.q.names.index(boot)]
            z = (foot[:3,:3] @ self.joints[boot] + foot[:3,3])[2]
            ankle = np.array([.094*sign, -.044-.052*sign, z])
            self.link('thigh'+side, 'shin'+side, boot, ankle, np.array([.11*sign, 1., 0.]))
            self.set(boot, foot[:3,:3])
            self.set('clavicle'+side, rotate(0, .9*sign, turn-2+sign*3))
            a, b, c = 'upper'+side, 'forearm'+side, 'palm'+side
            hanging = np.array([.031+.255*sign, .081-.032*sign, 1.037-.021*sign])
            contact = np.array([-.16, -.003, 1.197] if sign < 0 else [.202, .009, 1.20])
            wrist = hanging*(1-lift) + contact*lift
            outward = 4*lift*(1-lift)
            wrist += np.array([.035*sign, .014, 0])*outward
            self.link(a, b, c, wrist, np.array([sign*(.36+.64*lift), -.94+.85*lift, .32*lift]))
            self.m[self.q.names.index('sleeve'+side)] = self.m[self.q.names.index(a)]
            v = self.joints['fingers'+side]-self.joints[c]
            direction = np.array([-.09*sign, .20, -.98])*(1-lift)+np.array([-.52*sign,.77,-.37])*lift
            palm = aim(v, direction)
            self.set(c, palm)
            for part in ('thumb','thumb_tip','fingers','tips'):
                curl = 14 if part == 'fingers' else 24 if part == 'tips' else 0
                self.set(part+side, rotate(0, sign*curl*lift, 0) @ palm)
        return self.m.copy()


def bake(masters, out, indices=range(18)):
    q = Native(masters, 'VaultFemale')
    fig, cam = Figure(q), q.camera()
    cam.ppm = 153
    rows, cells, samples, poses = [], [], [], []
    for i in indices:
        pose = fig.pose(i)
        full, stats = q.pose(pose)
        if samples and any(np.max(np.abs(np.subtract(samples[0]['feet'][foot]['sole'],
                                                          mark['sole']))) > 1e-6
                           for foot, mark in stats['feet'].items()):
            raise ValueError('Loose feet')
        row = []
        for name, ((image, x, y), (shade, u, v)) in zip(HEADINGS, cam.render(full,22.5)):
            shadow = dict(origin=[u,v], ppm=76.5)
            cell = dict(origin=[x,y], view=name, ppm=153, shadow=shadow)
            row.append(cell)
            cells.extend([(cell, image), (shadow, shade)])
        rows.append(row)
        samples.append(stats)
        poses.append(pose)
        print('133-0', i, flush=True)
    q.assert_intact()
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(out/'issue.npz', names=q.names, poses=poses)
    atlas = pack(out/'issue-waist.webp', cells)
    result = dict(atlas=atlas, frames=rows, actor='VaultFemale', guard=q.manifest(),
                  albedo=hashlib.sha256(cam.tex.tobytes()).hexdigest(),
                  samples=samples, clock=dict(ms=[115]*len(rows), source='A03 inferred exposure'))
    (out/'issue.json').write_text(json.dumps(result))
    return result
