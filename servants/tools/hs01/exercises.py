"""Diagnostic FK excursions. A demonstration has no game clock or target pose."""

import numpy as np
from kinematics import FINGERS
from motion import smooth


def hand(side, value=1):
    t = {k + "." + side: x * value for k, x in dict(cup=9, oppose=38, thumbMCP=34, thumbIP=31).items()}
    for i, f in enumerate(FINGERS):
        for j, x in zip(("MCP", "PIP", "DIP", "Spread"), (48 + i * 2, 62 + i, 35 + i, 0.7 - i * 0.4)):
            t[f + j + "." + side] = value * x
    return t


def left(**kwargs):
    return {k + ".L": v for k, v in kwargs.items()}


def right(**kwargs):
    return {k + ".R": v for k, v in kwargs.items()}


# Each line specifies the peak, the readout and a deliberately invalid
# alternative. Invalid inputs are never forwarded to the renderer.
def exercises():
    return [
        (
            "Shoulder elevation",
            "shoulder",
            left(shoulderFlex=0, shoulderOut=165, armTurn=28, elbow=14),
            ["elevation.L", "clavLift.L", "scapUp.L", "armTurn.L"],
            left(armTurn=-24),
            "Overhead internal turn",
        ),
        (
            "Reach and rotation",
            "shoulder",
            left(shoulderFlex=116, shoulderOut=36, armTurn=60, protract=7, elbow=48),
            ["shoulderFlex.L", "armTurn.L", "protract.L", "scapTilt.L"],
            left(protract=14),
            "Excess protraction at height",
        ),
        (
            "Elbow hinge",
            "elbow",
            left(elbow=144, armTurn=40),
            ["elbow.L", "armTurn.L", "pronate.L"],
            left(elbow=153),
            "Elbow beyond endpoint",
        ),
        (
            "Forearm roll",
            "elbow",
            left(elbow=82, armTurn=40, pronate=76),
            ["elbow.L", "armTurn.L", "pronate.L"],
            left(elbow=144),
            "Full roll with deep bend",
        ),
        (
            "Wrist arcs",
            "hand",
            left(wristFlex=61, radial=-16),
            ["wristFlex.L", "radial.L", "pronate.L"],
            left(radial=18),
            "Radial bend under flexion",
        ),
        (
            "Finger curl and opposition",
            "hand",
            hand("L"),
            ["indexMCP.L", "indexPIP.L", "indexDIP.L", "oppose.L"],
            left(indexSpread=11),
            "Wide spread with closed fist",
        ),
        (
            "Lumbar and thoracic bend",
            "spine",
            dict(lumbarFlex=32, thoracicFlex=25, neckFlex=-12),
            ["lumbarFlex", "thoracicFlex", "neckFlex"],
            dict(pelvisFlex=20),
            "Excess combined trunk bend",
        ),
        (
            "Chest turn and side bend",
            "spine",
            dict(lumbarTurn=10, thoracicTurn=30, thoracicSide=14),
            ["lumbarTurn", "thoracicTurn", "thoracicSide"],
            dict(thoracicFlex=24),
            "Combined thoracic envelope",
        ),
        (
            "Head and neck",
            "neck",
            dict(neckTurn=44, headTurn=28, neckSide=10, headFlex=7),
            ["neckTurn", "headTurn", "neckSide", "headFlex"],
            dict(headTurn=33),
            "Excess total head turn",
        ),
        (
            "Pelvis and hip",
            "leg",
            dict(pelvisTurn=16, pelvisSide=-5, **right(hipFlex=105, hipOut=17, knee=68)),
            ["pelvisTurn", "hipFlex.R", "hipOut.R", "knee.R"],
            right(knee=7),
            "High hip with straight knee",
        ),
        (
            "Knee and shin",
            "leg",
            right(knee=137, shinTurn=14),
            ["knee.R", "shinTurn.R", "hipFlex.R"],
            right(knee=6),
            "Shin turn near extension",
        ),
        (
            "Ankle and toes",
            "foot",
            right(dorsi=11, invert=7, toe=38),
            ["dorsi.R", "invert.R", "toe.R"],
            right(toe=48),
            "Toe extension with ankle bend",
        ),
        (
            "Diagonal reach",
            "combined",
            dict(
                lumbarTurn=-7,
                thoracicTurn=-21,
                neckTurn=20,
                headTurn=8,
                **left(
                    shoulderFlex=114, shoulderOut=33, armTurn=28, elbow=33, pronate=46, wristFlex=-16
                ),
                **right(shoulderFlex=8, shoulderOut=27, armTurn=20, elbow=73, pronate=-18),
                **hand("R", 0.55)
            ),
            ["thoracicTurn", "shoulderFlex.L", "elbow.L", "pronate.L"],
            left(armTurn=-58),
            "Internal turn during reach",
        ),
        (
            "Weight transfer study",
            "balance",
            dict(
                pelvisTurn=-11,
                thoracicTurn=19,
                lumbarFlex=9,
                neckFlex=-9,
                **right(
                    shoulderFlex=46, shoulderOut=18, elbow=60, armTurn=16, hipFlex=70, knee=85, dorsi=8
                ),
                **left(shoulderFlex=-24, shoulderOut=15, elbow=40, hipFlex=8, knee=19),
                **hand("L", 0.48)
            ),
            ["hipFlex.R", "knee.R", "lumbarFlex", "thoracicTurn"],
            right(shinTurn=18, knee=5),
            "Shin turn near lockout",
        ),
    ]


def pose_at(rest, goal, t):
    # Smooth excursion with a dwell at each end.
    u = smooth(np.minimum(t, 1 - t) * 2.8 - 0.18)
    return {k: rest[k] + u * (v - rest[k]) for k, v in goal.items()}


def sample(rest, goal, phase):
    t = np.asarray(phase)
    result = pose_at(rest, goal, t)
    if goal.get("armTurn.L") == 40 and "elbow.L" in goal:
        # Pre-position in a clear plane, then move only one control.
        t = 2 * np.minimum(t, 1 - t)
        for k, v in goal.items():
            isolate = k == ("pronate.L" if "pronate.L" in goal else "elbow.L")
            u = smooth((t - 0.33) / 0.53) if isolate else smooth((t - 0.04) / 0.27)
            result[k] = rest[k] + u * (v - rest[k])
    return result
