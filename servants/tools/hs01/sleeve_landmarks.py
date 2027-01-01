"""Diagnostic material coordinates. The columns of the moving basis are
anterior, socket-to-elbow, medial. Angles use the same sign for both arms.
"""
import numpy as np


def compare(reference, current):
    """Return signed change of material markers about a moving shaft.

    A marker's azimuth also responds to eccentricity. Use chord_turn on
    opposed markers as a translation-invariant cross-check.
    """
    old = np.asarray(reference)
    new = np.asarray(current)
    return ((new[..., 1] - old[..., 1]) * 1000,
            np.hypot(new[..., 0], new[..., 2]) * 1000,
            chord_turn(old, new))


def chord_turn(old, new):
    """Angle in degrees, undefined for transverse spans shorter than 1 mm."""
    x, _, y = np.moveaxis(old, -1, 0)
    u, _, v = np.moveaxis(new, -1, 0)
    ok = (np.hypot(x, y) >= .001) & (np.hypot(u, v) >= .001)
    return np.where(ok, np.degrees(np.arctan2(x*v-y*u, x*u+y*v)), np.nan)


def angular_distance(first, second):
    a = np.deg2rad(np.asarray(first) - np.asarray(second))
    return np.degrees(np.arctan2(np.sin(a), np.cos(a)))
