"""Firing review. Distances in millimetres and local XYZ angles in degrees."""

import numpy as np
from rig import rot

# Stable carry 00 is inherited. Register both shots to the original low stock
# and compact recoil arc, retaining a higher bore on the standing target route.
# Each row is one complete rigid transform shared by all directions.
STD = [
    (239, 139, 940, 0, 0, 53),
    (244, 100, 907, 1, 0, 32),
    (253, 84, 901, 1, 0, 18),
    (263, 74, 912, 1, 0, 10),
    (266, 63, 943, 6, 0, 8),
    (264, 38, 933, 7, 0, 8),
    (260, 51, 922, 3.5, 0, 9),
    (261, 67, 910, 1.5, 0, 10),
]
UP = [
    (239, 140, 942, 0, 0, 53),
    (245, 108, 917, 2, 0, 32),
    (254, 98, 927, 3, 0, 18),
    (261, 101, 949, 4, 0, 10),
    (264, 96, 971, 9.5, 0, 8),
    (262, 72, 962, 10.5, 0, 8),
    (258, 86, 946, 6, 0, 9),
    (261, 100, 936, 4, 0, 10),
]


def phase(a, i):
    if a not in ("Raise", "RaiseHigh", "Fire", "FireHigh") or not 0 <= i < (
        5 if a.startswith("Raise") else 8
    ):
        raise ValueError("Only the four Vault rifle firing and aim clips are supported")
    return i - 1 if a.startswith("Raise") else (4 + i % 2 if i < 6 else i)


def place(a, i, r):
    k = phase(a, i)
    if k < 0:
        return r
    p = (UP if a.endswith("High") else STD)[k]
    o = np.array(p[:3]) * 0.001
    g = rot(*p[3:])
    u = np.array(r["prop"][:3])
    v = np.array(r["prop"][3:]).reshape(3, 3)
    points = r["points"].copy()
    for tag in ["butt", "grip", "support", "muzzle", "mount"]:
        points[tag] = (o + g @ (v.T @ (np.array(points[tag]) - u))).tolist()
    return dict(r, prop=[*o, *g.ravel()], points=points)
