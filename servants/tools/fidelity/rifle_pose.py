"""Opt-in contact poses for the shared rifle. All guides are prop-local mm.

Use the existing hand topology, cuff, skin pigments and ring cross sections.
Only the pose of each section changes. Keep the same prop, socket and forward
axis for every hand size. No corrective runs on an unmarked take.
"""

from functools import lru_cache
import numpy as np
import hands
from rig import align, unit, rot


def stock(s, load, reach):
    # Wrist, heel of palm, knuckles. Roll thumb up over the comb and
    # leave the index along the outside of the guard.
    g = s - 1
    palm = np.array(
        [[82, -75, 46], [74, -54, 45], [58, -27, 45], [45, -3, 43], [39, 13, 42], [37, 23, 41]], float
    )
    palm[:, 0] += np.array([81, 75, 52, 33, 20, 18]) * g
    palm[:, 1] += np.array([-70, -53, -20, -6, 0, 0]) * g
    palm[:3, 2] += np.array([7, 5, 2]) * load
    palm[:3, 0] += np.array([3, 2, 1]) * load
    palm[:, 0] -= np.array([0, 0, 1, 2.9, 2.9, 2.5]) + g * np.array([0, 0, 0, 4, 4, 4])
    palm[:, 2] += (1 + 0.85 * g) * np.array([53, 42, 24, 8, 1, 0])
    palm[:, 1] += np.array([16, 11, 6, 2, 0, 0])
    palm[:, 0] += np.array([0, 0, 1, 2.46, 2.2, 2.0])
    # Roll the heel over the comb at full cross-body reach. The thumb
    # and three closed fingertips stay anchored while the wrist flexes.
    palm[:3] += reach * np.array([[-53, 39, 47], [-36, 28, 38], [-10, 10, 26]])
    index = np.array(
        [
            [36, 26, 73],
            [34, 39, 71],
            [34, 50, 68],
            [34, 62, 62],
            [34, 73, 57],
            [31, 83, 54],
            [25, 91, 53],
            [17, 93, 52],
        ],
        float,
    )
    index[:, 0] += g * 11 - 1.8
    index[:, 1] += g * np.linspace(0, 56, 8)
    index[:, 2] += g * 29
    index[:, 2] -= load * np.linspace(0, 4, 8)
    # The second to fourth fingers curl under the rake. The little
    # finger follows the shallow end cap instead of continuing straight.
    fingers = []
    for i in range(3):
        digit = np.array(
            [
                [36, 25, 45],
                [32, 37, 41],
                [25, 46, 38],
                [13, 51, 38],
                [-1, 52, 37],
                [-15, 49, 37],
                [-26, 40, 39],
                [-31, 28, 41],
            ],
            float,
        )
        digit[:, 1] -= [0, 11, 24][i]
        digit[:, 2] -= [0, 19, 37][i]
        digit[:, 2] += np.array([9, 7, 4, 2, 1, 0, 0, 0]) - (s - 1) * [0, 21, 39][i]
        digit[:, 0] *= 1 + 0.64 * g
        digit[:, 1] += g * np.array([0, 10, 21, 26, 27, 24, 13, 0])
        digit[:, 1] -= np.array([0, 3, 6, 8, 8, 8, 5, 2]) * (1 + g * 2.1)
        digit[:, 2] += np.array([0, 0, 1, 3, 3, 3, 1, 0]) * (1 + g * 1.7)
        digit[5:, 1] -= load * np.array([0.4, 0.8, 1.2])
        curl = np.array([0, 0.32, 0.65, 0.92, 1, 0.97, 0.75, 0.34])
        digit[:, 1] -= curl * ([4, 9, 6.6][i] + g * [-5, 14, 21][i])
        digit[:, 2] += curl * ([1, 3, 1][i] + g * [0, 6, 7][i])
        fingers.append(digit)
    thumb = np.array(
        [
            [47, -18, 63],
            [40, -21, 82],
            [32, -21, 98],
            [18, -20, 111],
            [0, -18, 113],
            [-16, -16, 111],
            [-28, -10, 103],
        ],
        float,
    )
    thumb[:, 0] *= 1 + 0.83 * g
    thumb[:, 2] += g * np.array([16, 17, 20, 19, 18, 16, 8])
    thumb[2:6, 2] -= 1.05 + g * 4
    thumb[:, 1] += load * np.array([0, 1, 2, 2, 2, 3, 4])
    return [palm, index, *fingers, thumb]


def cradle(s, load):
    # Offset along the wood is fixed between catches. Supination flexes
    # the wrist and thumb base without skating the finger pads.
    g = s - 1
    palm = np.array(
        [[-101, -28, 46], [-79, -23, 49], [-45, -13, 51], [-18, -4, 54], [0, 0, 55], [11, 3, 55]], float
    )
    palm[:, 0] *= s
    palm[:, 1] *= s
    palm[:, 2] -= g * np.array([23, 23, 20, 18, 16, 16])
    palm[:3, 2] += load * np.array([9, 7, 3])
    fingers = []
    for i in range(4):
        digit = np.array(
            [
                [-2, 0, 63],
                [10, 0, 64],
                [23, 0, 67],
                [32, 0, 76],
                [37, 0, 89],
                [37.8, 0, 103],
                [37, 0, 115],
                [31, 0, 124],
            ],
            float,
        )
        digit[:, 1] = s * (32 - 21.5 * i) + np.linspace(0, 1.5 - i, 8)
        digit[:, 0] += g * np.array([0, 4, 9, 13, 14, 14, 18, 16])
        digit[:, 2] += g * np.linspace(-12, 48, 8) - (i == 3) * np.linspace(0, 14, 8)
        digit[:, 2] -= np.array([0, 0.1, 0, 0, 0, 0, 0, 0]) + g * np.array([6, 15, 22, 12, 4, 0, 0, 0])
        digit[6:, 0] += (i == 3) * np.array([1, 3]) - load * np.array([0.4, 1.1])
        fingers.append(digit)
    thumb = np.array(
        [
            [-38, 17, 53],
            [-43, 36, 68],
            [-43, 47, 83],
            [-42, 49, 100],
            [-39, 46, 115],
            [-32, 40, 129],
            [-21, 34, 137],
        ],
        float,
    )
    thumb[:, 0] -= g * np.array([26, 22, 20, 18, 17, 12, 8])
    thumb[:, 1] *= s
    thumb[:, 2] += g * np.linspace(-20, 35, 7)
    thumb[:, 0] += np.array([0, 0, 1, 1.5, 1.5, 0, 0]) * (1 + 3 * g)
    thumb[4:, 2] += np.array([1, 2, 3]) * load
    return [palm, *fingers, thumb]


def carry(s, load, stride=False):
    # The right hand takes the weight over the receiver on a walk.
    g = s - 1
    palm = np.array(
        [[54, 0, 220], [51, 0, 198], [47, 1, 166], [43, 2, 139], [41, 3, 121], [39, 4, 111]], float
    )
    palm[:, 0] += g * np.array([32, 31, 28, 22, 19, 15])
    palm[:, 2] += g * np.array([100, 80, 44, 14, 0, -9])
    palm[:3, 0] += load * np.array([5, 3, 1])
    if stride:
        # Bring the heel back in line with the forearm. Keep the palm
        # clear of the shoulder of the receiver as it turns.
        palm[3:, 0] += np.array([4, 6, 7])
        palm[:3, 0] -= np.array([31, 25, 13])
        palm[:3, 1] -= np.array([58, 42, 17])
    palm[3:, 0] -= 1.35
    palm[:, 0] -= [0, 0, 5, 7.3, 6, 5]
    fingers = []
    for i in range(4):
        digit = np.array(
            [
                [35, 0, 118],
                [34, 0, 106],
                [34, 0, 93],
                [34, 0, 80],
                [30, 0, 68],
                [21, 0, 60],
                [12, 0, 55],
                [6, 0, 50],
            ],
            float,
        )
        digit[:, 1] = s * (36 - 22 * i)
        digit[:, 0] += g * np.array([17, 17, 16, 15, 16, 15, 12, 10])
        digit[:, 2] += g * np.linspace(8, -46, 8)
        digit[:, 0] += np.array([-1, -1, -0.7, 0, 2, 5, 9, 14]) + (i == 3) * np.array(
            [0, 1, 2, 2, 2, 4, 6, 7]
        )
        digit[-3:, 0] += 0.45 * load
        if i == 0:
            digit[:4, 0] += [1.8, 1.8, 1.6, 0.4]
        fingers.append(digit)
    thumb = np.array(
        [
            [41, 25, 154],
            [27, 34, 164],
            [9, 40, 166],
            [-10, 40, 165],
            [-27, 35, 159],
            [-37, 29, 147],
            [-39, 24, 134],
        ],
        float,
    )
    thumb[:, 0] *= 1 + 0.7 * g
    thumb[:, 2] += g * np.linspace(12, 19, 7)
    thumb[:, 2] -= [0, 6, 10, 11, 8, 5, 3]
    thumb[:, 2] -= np.array([0, 2, 3, 3.8, 3, 2, 1])
    thumb[-2:, 1] += load * 3
    return [palm, *fingers, thumb]


def over_stock(s, load):
    """Cross the comb from the inside. Thumb stays inboard of the wood."""
    g = s - 1
    palm = np.array(
        [[-87, -58, 144], [-65, -49, 141], [-34, -38, 135], [-4, -27, 130], [15, -23, 123], [28, -20, 113]],
        float,
    )
    palm[:, 0] += g * np.array([-89, -67, -38, -8, 10, 16])
    palm[:, 1] += g * np.array([-38, -29, -22, -9, 0, 1])
    palm[:, 2] += g * np.array([26, 26, 26, 22, 21, 20])
    # Flex toward the butt with the raised stock. Keep the pads seated.
    flex = np.clip((load - 0.06) / 0.37, 0, 1)
    palm[:3] += flex * np.array([[13, -33, 10], [10, -28, 8], [3, -10, 3]])
    palm[:3, 2] += load * np.array([7, 5, 2])
    palm[2:, 2] -= np.array([1.4, 2.5, 2.2, 1.8]) + 2.5 * g
    palm[2:, 2] += flex * 1.15
    fingers = []
    for i in range(4):
        d = np.array(
            [
                [20, 0, 119],
                [31, 0, 112],
                [36, 0, 102],
                [36, 0, 89],
                [36, 0, 75],
                [35, 0, 60],
                [33, 0, 48],
                [30, 0, 39],
            ],
            float,
        )
        d[:, 1] = -22 + s * (33 - 22 * i) + np.linspace(0, 5 - i * 3, 8)
        d[:, 0] += g * np.array([8, 14, 17, 17, 16, 15, 13, 10])
        d[:, 2] += g * np.linspace(16, -62, 8)
        d[:, 2] += np.linspace(0, 10, 8) * (i == 3)
        d[3:, 0] -= np.array([1, 1, 1, 1, 0]) * i * 0.65
        d[4:, 1] += np.array([1, 3, 6, 8]) * (i == 0)
        d[4:, 0] -= load * np.array([0.3, 0.6, 0.7, 1.0])
        d[:, 0] -= np.array([0, 0, 0.3, 0.9, 1, 1, 1, 0.7]) * ([4.1, 1.1, 2.55, 3.1][i] + g * 10)
        fingers.append(d)
    thumb = np.array(
        [
            [-45, -23, 129],
            [-42, -4, 123],
            [-39, 10, 113],
            [-38, 22, 100],
            [-37, 28, 86],
            [-36, 31, 72],
            [-34, 33, 61],
        ],
        float,
    )
    thumb[:, 0] -= g * np.array([36, 26, 20, 17, 15, 12, 10])
    thumb[:, 1] += g * np.array([4, 12, 23, 33, 41, 45, 49])
    thumb[:, 2] += g * np.linspace(18, -11, 7)
    thumb[1:, 0] += np.array([1.5, 2, 2.5, 2.9, 3.1, 3.0])
    thumb[-3:, 1] += load * np.array([1, 2, 3])
    return [palm, *fingers, thumb]


def saddle(s, load):
    """Roll the wrist forward on the stock, retaining the thumb on the inside."""
    g = s - 1
    palm = np.array(
        [[-28, -106, 168], [-14, -84, 154], [3, -56, 140], [19, -33, 123], [32, -16, 108], [39, -2, 92]],
        float,
    )
    palm += g * np.array(
        [[-42, -95, 55], [-31, -72, 49], [-12, -45, 39], [12, -21, 34], [21, -7, 21], [21, 6, 12]]
    )
    palm[:3, 2] += load * np.array([7, 5, 2])
    fingers = []
    for i in range(4):
        d = np.array(
            [
                [36, 0, 104],
                [39, 0, 92],
                [40, 0, 79],
                [39, 0, 66],
                [37, 0, 53],
                [35, 0, 41],
                [32, 0, 29],
                [29, 0, 21],
            ],
            float,
        )
        d[:, 1] = -6 + s * (30 - 20 * i) + np.linspace(0, 27 - 5 * i, 8)
        d[:, 2] += (1.5 - i) * s * 10
        d[:, 0] += g * np.array([18, 18, 15, 15, 15, 15, 15, 15])
        d[:, 2] += g * np.linspace(16, -62, 8)
        if i == 0:
            d[:, 1] += np.linspace(0, 40, 8)
            d[:, 2] += np.array([0, 2, 3, 5, 7, 10, 15, 19])
        d[4:, 0] -= load * np.array([0.3, 0.6, 0.7, 1.0])
        d[:, 0] -= np.array([0.34, 0.8, 1, 1, 1, 1, 0.7, 0.3]) * ([4, 5, 3, 3.5][i] + g * 11)
        fingers.append(d)
    thumb = np.array(
        [
            [-16, -42, 139],
            [-28, -24, 130],
            [-36, -10, 119],
            [-38, 3, 105],
            [-38, 13, 92],
            [-37, 19, 79],
            [-35, 23, 68],
        ],
        float,
    )
    thumb[:, 0] -= g * np.array([28, 20, 20, 17, 15, 12, 10])
    thumb[:, 1] += g * np.array([-5, 2, 13, 23, 31, 35, 39])
    thumb[:, 2] += g * np.linspace(25, -9, 7)
    thumb[-3:, 1] += load * np.array([1, 2, 3])
    thumb[1:, 0] += np.array([1.0, 2.0, 3.0, 4.0, 4.0, 4.0])
    return [palm, *fingers, thumb]


def firing(s, load):
    """Pass over the comb, curl around the neck and tuck the index to the trigger."""
    g = s - 1
    palm = np.array(
        [[12, -115, 165], [11, -88, 157], [13, -57, 144], [21, -30, 132], [33, -9, 117], [41, 3, 99]], float
    )
    palm += g * np.array(
        [[10, -96, 55], [7, -70, 53], [6, -43, 43], [13, -22, 37], [18, -4, 30], [19, 3, 17]]
    )
    palm[:3, 2] += load * np.array([5, 3, 1])
    index = np.array(
        [
            [27, 27, 121],
            [34, 44, 110],
            [38, 62, 96],
            [37, 78, 83],
            [32, 92, 72],
            [24, 99, 62],
            [13, 101, 55],
            [6, 101, 52],
        ],
        float,
    )
    index += g * np.array(
        [[17, 24, 20], [18, 20, 13], [18, 16, 8], [19, 11, 5], [15, 6, 2], [11, 3, 1], [9, 0, 0], [9, 0, 0]]
    )
    index[4:, 1] += load * np.array([1, 2, 3, 3])
    fingers = []
    for i in range(3):
        d = np.array(
            [
                [39, 0, 111],
                [37, 0, 96],
                [35, 0, 80],
                [34, 0, 63],
                [34, 0, 47],
                [32, 0, 34],
                [27, 0, 23],
                [19, 0, 16],
            ],
            float,
        )
        d[:, 1] = s * (12 - i * 21) + np.linspace(0, 18 - 4 * i, 8)
        d[:, 2] += (1 - i) * np.linspace(9, 1, 8)
        d[:, 0] += g * np.linspace(19, 8, 8)
        d[:, 2] += g * np.linspace(19, -38, 8)
        d[:, 0] += np.array(
            [[0, -1, -2, -3, -5, -9, -16, -19], [1, 0, -1, -1, -1, 0, -2, -9], [2, -1, -1, -1, -1, -1, 1, 5]]
        )[i]
        d[4:, 2] -= np.array([[0, 0, 0, -1], [0, 3, 11, 17], [0, 1, 3, 5]])[i]
        fingers.append(d)
    thumb = np.array(
        [
            [12, -38, 140],
            [-6, -24, 133],
            [-22, -10, 123],
            [-33, 4, 110],
            [-34, 14, 95],
            [-32, 20, 81],
            [-29, 23, 69],
        ],
        float,
    )
    thumb += g * np.array(
        [[0, -11, 40], [-13, -2, 33], [-19, 7, 30], [-17, 18, 17], [-14, 24, 9], [-12, 31, 1], [-10, 32, 0]]
    )
    # A thick gauntlet needs more clearance between the back of
    # the hand and the cuff. Counter the turn at the knuckles.
    shell = max(0, (s - 1.1) / 0.18)
    palm[:3] += shell * np.array([[24.3, 0, -4], [18, 0, -4], [9.36, 0, -1.6]])
    index[:2, 0] -= shell * np.array([8, 2])
    fingers[-1][:2, 0] += shell * np.array([8, 3])
    return [palm, index, *fingers, thumb]


def support_offset(s):
    # Set the heel under the deeper wood, at the joint with the lower tube.
    # The same longitudinal seat through recoil prevents sliding.
    return np.array([0.0, -0.014, -0.0122 + (s - 1) * 0.005])


def hybrid_flex(paths):
    # Open the proximal joints to span the wood. Let the distal pads
    # return up the recess. Each entire phalangeal ring travels together.
    for digit in paths[1:5]:
        digit[:, 0] += np.array([0, 2, 4, 6, 6, 5, 5, 5]) * .001
        digit[:, 2] += np.array([0, .1, .2, .4, .5, .7, .9, 1]) * .011
    paths[5][1:, 0] -= .004
    paths[5][:, 2] += np.array([0, .1, .3, .5, .7, .9, 1]) * .01


def guides(kind, s, load, seat, hybrid=False):
    if kind in ("lift", "stock", "level", "pivot"):
        paths = stock(s, load, seat)
        if kind == "lift":
            # As the butt arcs forward, fold the wrist towards the guard
            # and keep the fingers seated around the same section.
            paths[0][:3] += np.array([[19, 52, 20], [12, 41, 14], [6, 16, 7]])

        if kind in ("level", "pivot"):
            paths[0][:3] += (
                (0.5 if kind == "pivot" else 1.0)
                * s
                * np.array([[7, -29, -61], [5, -23, -49], [3, -12, -25]])
            )
        seat = 0
    elif kind == "support":
        # Keep every finger and the thumb fixed to the wood. Articulate
        # the heel back towards the elbow as the stock comes forward.
        paths = cradle(s, load)
        paths[0][:3] += seat * np.array([[-3, -46, 18], [-2, -38, 15], [-1, -14, 5]])
        seat = 362
    elif kind == "stride":
        paths = carry(s, load, True)
    else:
        paths = {"firing": firing, "saddle": saddle, "wrap": over_stock, "cradle": cradle, "carry": carry}[
            kind
        ](s, load)
    if hybrid and kind not in ("support", "cradle"):
        raise ValueError("Hybrid offset is left support only")
    offset = support_offset(s) if hybrid else 0.0
    course = [(p + [0, seat, 0]) * 0.001 + offset for p in paths]
    if hybrid:
        hybrid_flex(course)
    return course


def transport(v, groups, paths, kind, reach):
    # The existing rings run along each phalanx. Parallel transport
    # keeps the same cross sections, including the tapered fingertips.
    out = np.empty_like(v)
    for g, course in enumerate(paths):
        src = v[groups == g].reshape(len(course), -1, 3).astype(float)
        rings = src - src.mean(axis=1, keepdims=True)
        tangent = np.gradient(course, axis=0)
        ref = np.eye(3)[2 if kind in ("lift", "stock", "level", "pivot") else 1]
        if kind == "firing" and g == 0:
            ref = unit(np.array([-0.29, 0.68, 0.80]))
        if kind == "saddle" and g == 0:
            ref = unit(np.array([-0.67, 0.70, 0.74]))
        dest = []
        for center, direction, ring in zip(course, tangent, rings):
            y = unit(direction)
            ref = hands.plane(ref, y)
            if kind == "stock" and g == 0 and reach:
                ref = unit((1 - reach) * ref + reach * unit(np.cross([1.0, 0.0, 0.0], y)))
            width = unit(ring[0])
            depth = hands.plane(ring[2], width)
            dest.append(center + np.outer(ring @ width, ref) + np.outer(ring @ depth, np.cross(ref, y)))
        out[groups == g] = np.vstack(dest)
    return out


@lru_cache(256)
def local_hand(name, side, kind, load, seat, hybrid=False):
    if hybrid:
        if side != -1 or kind not in ("support", "cradle"):
            raise ValueError("Expected a support hand")
        v, tri, color, g = local_hand(name, side, kind, load, seat)
        size = hands.size(name)
        paths = guides(kind, size, load, seat)
        target = guides(kind, size, load, seat, True)
        hand = v.copy()
        for j, (before, after) in enumerate(zip(paths, target)):
            mask = g == j
            rings = v[mask].reshape(len(before), -1, 3)
            hand[mask] = (rings + (after - before)[:, None]).reshape(-1, 3)
        return hand, tri, color, g
    source = {
        "lift": "stock",
        "firing": "stock",
        "pivot": "stock",
        "saddle": "stock",
        "level": "stock",
        "wrap": "stock",
        "stock": "stock",
        "cradle": "under-",
        "support": "under-",
        "stride": "over+",
        "carry": "over+",
    }[kind]
    v, tri, c, g = hands.geometry(name, side, source)
    paths = guides(kind, hands.size(name), load, seat)
    if kind == "support":
        base = guides("cradle", hands.size(name), load, 362)
        hand = transport(v, g, base, "cradle", 362)
        palm = hand[g == 0].reshape(6, -1, 3)
        hand[g == 0] = (palm + (paths[0] - base[0])[:, None]).reshape(-1, 3)
        return hand, tri, c, g
    if kind == "lift":
        # Flex at the heel without twisting the ring frames at the
        # knuckles as the wrist passes forward through the lift.
        base = guides("stock", hands.size(name), load, seat)
        hand = transport(v, g, base, "stock", seat)
        palm = hand[g == 0].reshape(6, -1, 3)
        hand[g == 0] = (palm + (paths[0] - base[0])[:, None]).reshape(-1, 3)
        return hand, tri, c, g
    return transport(v, g, paths, kind, seat), tri, c, g


def posed(q, j, spec):
    v, tri, c, g = local_hand(q.name, 1 if j == 5 else -1, *spec)
    _, p, axes = q.prop
    return v @ axes.T + p, tri, c, g


def hand_frame(spec, s):
    palm = guides(spec[0], s, *spec[1:])[0]
    direction = unit(palm[4] - palm[1])
    radial = np.eye(3)[2 if spec[0] in ("lift", "stock", "level", "pivot") else 1]
    if spec[0] == "firing":
        radial = unit(np.array([-0.29, 0.68, 0.80]))
    if spec[0] == "saddle":
        radial = unit(np.array([-0.67, 0.70, 0.74]))
    x = unit(np.cross(direction, radial))
    return palm[1], np.column_stack((x, direction, np.cross(x, direction)))


def grip(q, j):
    """Only attach supported holds. Preserve free hands and inspection arcs."""
    _, center, F = q.prop
    kind = q.shapes[j].rstrip("+-")
    inc = F[2, 1]
    # A small wrist roll and digit flex respond to the original articulation.
    # Shared entry points and loop closures retain identical grips.
    if j == 5 and kind in ("stock", "trigger"):
        # The signed approach of the original elbow distinguishes
        # a cross-body hold from a shouldered reach.
        # Roll over the comb while the support hand controls the fore-end.
        # Use the existing holds in each registered action.
        beat = q.tag.split("/")[-1]
        load = round(float(inc), 3)
        if q.name == "Vault" and beat in ("Draw5", "Draw6", "Draw7", "Unequip0", "Unequip1", "Unequip2"):
            return ["lift" if beat in ("Draw6", "Unequip1") else "stock", load, 0]
        if beat.startswith("Fire") or beat in ("Raise4", "Lower0", "Raise3", "Lower1"):
            return ["firing", load, 0]
        if beat == ("Raise2" if q.power else "Raise1"):
            return ["saddle", load, 0]
        if beat == "Raise2" and not q.power:
            return ["firing", load, 0]
        if beat == "Lower2":
            return ["saddle", load, 0]
        if (beat in ("Draw6", "Unequip1") and q.power) or (
            beat in ("Draw8", "Unequip1") and q.name == "Peasant"
        ):
            return ["saddle", load, 0]
        approach = ((q.p[6] - center) @ F)[0]
        # A deep cuirass leaves no room between the ribs and the
        # firing line. Use the outer grip with a flatter wrist there.
        if q.power and F[1, 1] > 0.87 and abs(inc) < 0.35 and q.shapes[5].startswith("trigger"):
            return ["level", round(float(inc), 3), 0]
        # Keep a single grip through the duck, including the crest.
        # The late draw crosses the stock just before the final catch.
        inside = approach < -0.105 or ((q.p[7] - center) @ F)[2] < 0
        if q.name == "Peasant" and "Draw" in q.tag and inc > 0.7:
            # Keep the fingers seated while the heel rolls over the crest.
            return ["stock", round(float(inc * 0.65 + F[1, 1] * 0.32), 3), 0.4]
        if "Dodge" in q.tag or inside:
            return ["wrap", round(float(np.clip(inc * 0.7, -0.6, 0.6)), 3), 0]
        if not q.power and any(beat in q.tag for beat in ("Raise", "Fire", "Lower")):
            return ["level", round(float(inc), 3), 0]
        cross = -((q.p[4] - center) @ F)[0]
        reach = round(float(np.clip((cross - 0.50) / 0.060, 0, 1)), 3)
        return ["stock", round(float(np.clip(inc * 0.65 + F[1, 1] * 0.32, -0.6, 0.6)), 3), reach]
    if j == 9 and kind == "under":
        return ["cradle", round(float(np.clip(inc * 0.7 + F[2, 0] * 0.4, -0.6, 0.6)), 3), 362]
    if j == 5 and kind in ("over", "catch"):
        return ["stride", round(float(np.clip(inc + F[2, 0], -0.6, 0.6)), 3), 48]


def swivel(q, j, target, frame, inspection=False, hold=None, *, previous=None):
    """Two rigid links and a clavicle. Search the elbow circle for sleeve room."""
    from rifle_limits import active, options

    if j == 9 and active(q.tag):
        valid = options(q, q.stored, target, frame, previous)
        if valid is None:
            return np.empty((0, 3, 3))
        return valid
    _, center, F = q.prop
    a, b = q.L[j : j + 2]
    root = q.p[j - 1]
    arm = q.p[j] - root
    axis = unit(target - root)
    length = np.linalg.norm(target - root)
    max_reach = a + b - 0.003
    x = (length**2 + arm @ arm - max_reach**2) / (2 * length)
    if x > np.linalg.norm(arm):
        raise ValueError((q.tag, j, "outside shoulder reach", x, np.linalg.norm(arm)))
    base_angle = np.arccos(np.clip(arm @ axis / np.linalg.norm(arm), -1, 1))
    limit = np.arccos(np.clip(x / np.linalg.norm(arm), -1, 1))
    start_angle = min(base_angle, limit)
    catch = j == 9 and q.shapes[5] == "catch" and "Stop" in q.tag
    lift = np.maximum(
        0, start_angle - np.deg2rad(np.arange(0, 46 if inspection or catch else 28 if j == 5 else 10, 2))
    )
    orth = hands.plane(arm, axis)
    shoulder = root + np.linalg.norm(arm) * (np.cos(lift)[:, None] * axis + np.sin(lift)[:, None] * orth)
    # A second clavicle arc gives the cuff room to pass the heel
    # without extending either link, including on short armored arms.
    if j == 5 or catch:
        az = np.deg2rad([0, -8, 8, -16, 16, -24, 24] + ([-32, 32, -40, 40] if inspection or catch else []))[
            :, None, None
        ]
        fan = orth * np.cos(az) + np.cross(axis, orth) * np.sin(az)
        shoulder = root + np.linalg.norm(arm) * (np.cos(lift)[:, None] * axis + np.sin(lift)[:, None] * fan)
        shoulder = shoulder.reshape(-1, 3)
    start = shoulder.repeat(90, axis=0)
    dist = np.linalg.norm(target - start, axis=1)[:, None]
    direction = (target - start) / dist
    k = (a * a - b * b + dist * dist) / (2 * dist)
    radius = np.sqrt(np.maximum(0, a * a - k * k))
    base = start + direction * k
    pole = q.p[j + 1] - base
    pole -= direction * (pole * direction).sum(1)[:, None]
    pole /= np.maximum(1e-10, np.linalg.norm(pole, axis=1)[:, None])
    theta = np.tile(np.deg2rad(np.arange(-180, 180, 4)), len(shoulder))[:, None]
    circle = base + radius * (np.cos(theta) * pole + np.sin(theta) * np.cross(direction, pole))
    # Evaluate distances to the stock, the chest and the inside of the elbow.
    continuity = np.linalg.norm(circle - q.p[j + 1], axis=1)
    cost = 0.38 * continuity**2 + 3.0 * np.sum((start - q.p[j]) ** 2, axis=1)
    # As the grip opens and closes, take the elbow partway toward
    # the carrying arc. Follow the existing release position at the wrist.
    if inspection and q.shapes[j] == "part":
        hint = q.p[j + 1] + np.array([0.045, -0.035, 0.005])
        cost += 0.66 * np.sum((circle - hint) ** 2, axis=1)
    local = (circle - center) @ F
    wrist = (target - center) @ F
    reach = local - wrist
    out = (target - circle) / b
    cost += (0.006 if inspection else 0.104 if j == 5 else 0.026) * (1 - out @ frame[:, 1]) ** 2
    if j == 5 and not inspection and hold not in ("firing", "level", "pivot", "wrap", "saddle"):
        for p in [
            [0, -0.245, 0.067],
            [0, -0.20, 0.064],
            [0, -0.15, 0.064],
            [0, -0.096, 0.061],
            [0, -0.055, 0.06],
            [0, -0.022, 0.057],
        ]:
            t = np.clip(reach @ (p - wrist) / (b * b), 0, 1)
            d = np.linalg.norm(wrist + reach * t[:, None] - p, axis=1)
            room = (0.050 + 0.038 * t) * (1.55 if q.power else 1.0) + 0.052
            # At rest the stock rises toward the firing shoulder.
            # Use a closer clearance estimate on the narrow wrist of
            # the stock. The deformed sleeve still has the final veto.
            if not q.power:
                room -= 0.020 * max(0, 1 - abs(p[1] + 0.065) / 0.22)
            cost += 95 * np.maximum(0, room - d) ** 2
    chest = q.p[1]
    spine = unit(q.p[2] - chest)
    for pt in (circle, 0.65 * circle + 0.35 * target):
        along = np.clip((pt - chest) @ spine, -0.1, 0.47)
        offset = pt - chest - along[:, None] * spine
        cost += (130 if inspection or catch else 23) * np.maximum(
            0,
            (
                0.312
                if q.power and inspection
                else 0.285 if q.power else 0.243 if inspection or catch else 0.222
            )
            - np.linalg.norm(offset, axis=1),
        ) ** 2
    if hold in ("wrap", "stride"):
        # Follow the source upper arm and its clearance to the ribs.
        # Resolve the elbow circle with a mild wrist-direction preference.
        diff = circle - q.p[j + 1]
        diff[:, 0] += np.clip(q.p[j + 1, 0] - q.p[j, 0] - 0.055, 0, 0.060) * 0.75
        if hold == "wrap" and "Dodge" in q.tag:
            # Avoid the single-frame flip of the old elbow pole at the
            # top of the dodge. Lift with the barrel, then settle back.
            t = np.clip((F[2, 1] - 0.25) / 0.47, 0, 1)
            pole = q.p[j] + np.array([0.165, -0.15, -0.145])
            diff = (1 - t) * diff + t * (circle - pole)
        cost = 2.5 * np.sum(diff**2, axis=1) + 4.0 * np.sum((start - q.p[j]) ** 2, axis=1)
        for pt in (circle, 0.60 * circle + 0.40 * target, 0.25 * circle + 0.75 * target):
            offset = pt - chest - ((pt - chest) @ spine)[:, None] * spine
            cost += 72 * np.maximum(0, (0.31 if q.power else 0.28) - np.linalg.norm(offset, axis=1)) ** 2
        cost += (0.09 if hold == "wrap" else 0.018) * (1 - out @ frame[:, 1]) ** 2
    if hold == "wrap":
        # In a folded stance, a broad torso can trap the near forearm.
        # Keep the elbow on the outside of the hand.
        axis_out = unit(q.p[j] - root)
        cost += 8 * np.maximum(0, 0.04 - (circle - target) @ axis_out) ** 2
    if hold == "saddle":
        # Bias the first rising key toward the idle elbow. The stock
        # already turns visibly while the elbow is still below the ribs.
        pole = q.p[j + 1].copy()
        if "Raise" in q.tag and not q.power:
            pole -= np.array([0.079, 0.099, 0.090])
        cost = 2.2 * np.sum((circle - pole) ** 2, axis=1) + 4 * np.sum((start - q.p[j]) ** 2, axis=1)
        cost += 0.18 * (1 - out @ frame[:, 1]) ** 2
    if hold in ("level", "pivot"):
        # Guide the elbow down, just outboard of the armor and stock.
        guide = q.p[j] + (0.90 if q.power else 0.65) * a * F[:, 0] - 0.87 * a * spine
        cost = np.sum((circle - guide) ** 2, axis=1) + 2 * np.sum((start - q.p[j]) ** 2, axis=1)
        cost += 10 * np.maximum(0, (0.125 if q.power else 0.101) - local[:, 0]) ** 2
    if hold == "stride" and "Walk" in q.tag:
        cost += 0.21 * (1 - out @ frame[:, 1]) ** 2
    if (
        hold in ("lift", "stock")
        and q.name == "Vault"
        and q.tag.split("/")[-1] in ("Draw5", "Draw6", "Draw7", "Unequip2", "Unequip1", "Unequip0")
    ):
        guide = q.p[j] + np.array([0.105, 0.155, -0.075 if F[1, 1] < 0 else -0.175])
        cost = (
            2 * np.sum((circle - guide) ** 2, axis=1)
            + 4 * np.sum((start - q.p[j]) ** 2, axis=1)
            + 0.23 * (1 - out @ frame[:, 1]) ** 2
        )
    if hold == "firing":
        guide = q.p[j] + (0.53 if q.power else 0.26) * a * F[:, 0] - 0.91 * a * spine
        cost = 1.6 * np.sum((circle - guide) ** 2, axis=1) + 4 * np.sum((start - q.p[j]) ** 2, axis=1)
        cost += 0.15 * (1 - out @ frame[:, 1]) ** 2
        cost += 12 * np.maximum(0, (0.104 if q.power else 0.045) - local[:, 0]) ** 2
    order = np.argsort(cost)
    return np.stack((start[order], circle[order], np.broadcast_to(target, circle.shape)), axis=1)


def inspection_target(q, triangles):
    """Keep the lift, release and return. Seat the existing touching fingers."""
    from surface import crossings

    if q.shapes[5] not in ("comb", "action", "slide"):
        return q.p[7]
    v, f, _, _ = hands.posed(q, 5)
    direction = -q.prop[2][:, 2]
    # A bulky gauntlet must come over the action from above the rim
    # to avoid trapping the sleeve between the torso and the wood.
    offset = np.zeros(3)
    if q.power and q.shapes[5] == "action":
        offset = q.prop[2] @ np.array([0.043, 0, 0.052])
        v = v + offset
    for amount in np.arange(0.003, 0.115, 0.003):
        if (crossings((v + amount * direction)[f], triangles) >= 0).any():
            lo, hi = amount - 0.003, amount
            for _ in range(5):
                mid = 0.5 * (lo + hi)
                if (crossings((v + mid * direction)[f], triangles) >= 0).any():
                    hi = mid
                else:
                    lo = mid
            return q.p[7] + offset + max(0, lo - 0.0007) * direction
    return q.p[7]


def arm_matrices(q, j, chain, frame, inspection):
    from rifle_limits import active, articulate

    if j == 9 and active(q.tag):
        m = q.stored[8:12].copy()
        m[0, :3, 3] = q.stored[2, :3, 3]
        chest = q.stored[1, :3, :3] @ q.zero[1, :3, :3].T
        m[:, :3, :3] = articulate(q, chest, m[0, :3, 3], chain[None], frame)[0] @ q.zero[8:12, :3, :3]
        m[1:, :3, 3] = chain
        return m
    before = q.p[j - 1 : j + 3]
    d = q.d[j - 1 : j + 3].copy()
    d[0] = align(before[1] - before[0], chain[0] - before[0]) @ d[0]
    fore = unit(chain[2] - chain[1])
    upper = unit(chain[1] - chain[0])
    side = 1 if j == 5 else -1
    neutral = align(unit(np.array([side * 0.47, 0.14, -1.0])), fore) @ unit(np.array([1.0, 0, side * 0.47]))
    radial = align(frame[:, 1], fore) @ frame[:, 0]
    angle = np.arctan2(fore @ np.cross(neutral, radial), neutral @ radial)
    roll = hands.roll(neutral, fore, 0.73 * angle)
    d[2] = hands.frame(fore, roll) @ hands.frame(q.home[j + 2] - q.home[j + 1], [1, 0, 0]).T
    follow = align(unit(np.array([side * 0.51, 0.0, -1.0])), upper) @ unit(np.array([1.0, 0.0, side * 0.51]))
    d[1] = (
        hands.frame(upper, follow + 0.36 * roll + 0.27 * q.d[1][:, 0])
        @ hands.frame(q.home[j + 1] - q.home[j], [1, 0, 0]).T
    )
    if not inspection:
        d[3] = frame @ rot(90)
    m = q.stored[j - 1 : j + 3].copy()
    m[:, :3, :3] = d @ q.zero[j - 1 : j + 3, :3, :3]
    m[1:, :3, 3] = chain
    return m


def probe_chains(candidates, shoulder):
    """Probe distinct elbow positions first, in posture preference order."""
    tested = []
    for chain in candidates:
        if len(tested) >= 52:
            break
        if tested and np.min(np.sum((np.asarray(tested) - chain[1]) ** 2, axis=1)) < 0.013**2:
            continue
        tested.append(chain[1])
        yield chain
    # A flared metal cuff can catch the butt even with a clear palm.
    # Try more clavicle rotations without stretching the hand, spreading
    # the elbow or reaching too far from the original shoulder position.
    if shoulder is not None:
        for chain in candidates[1:3200:16]:
            if np.linalg.norm(chain[0] - shoulder) <= 0.092:
                yield chain


def adjust(q, surface=None, *, defer_support=False):
    from prop_registry import common_rifle
    from surface import crossings

    fitted = {}
    v, faces, _ = common_rifle(q)
    triangles = v[faces]
    saved = q.stored
    q.stored = saved.copy()
    for j in (5, 9):
        spec = grip(q, j)
        inspection = j == 5 and (q.shapes[j] in hands.inspection or q.shapes[j] == "transfer")
        if inspection:
            target = inspection_target(q, triangles)
            frame = q.frames[5]
        elif spec:
            _, center, F = q.prop
            wrist, basis = hand_frame(spec, hands.size(q.name))
            frame = F @ basis
            target = center + F @ wrist
            fitted[str(j)] = spec
        elif j == 9 and surface is not None and q.shapes[j] == "rest":
            # Preserve the free swing. Only move the elbow if the
            # original sleeve clips the chest. Keep the wrist frame.
            body = q.skin()
            if not (crossings(body[surface.parts["forearmL"]], body[surface.parts["chest"]]) >= 0).any():
                continue
            inspection = True
            frame = q.frames[j]
            target = q.p[j + 2]
        else:
            continue
        if j == 9 and defer_support:
            # The final ribcage and prop placement must exist before IK.
            continue
        candidates = swivel(q, j, target, frame, inspection, spec and spec[0])
        if not len(candidates):
            raise ValueError((q.tag, "No admissible support arm"))
        best = float("inf")
        deep_cuff = j == 5 and spec and spec[0] == "wrap" and "Dodge" in q.tag
        for chain in probe_chains(candidates, q.p[j] if deep_cuff else None):
            m = arm_matrices(q, j, chain, frame, inspection)
            q.stored[j - 1 : j + 3] = m
            if surface is None:
                chosen = m
                break
            body = q.skin()
            arm = body[surface.parts["forearmR" if j == 5 else "forearmL"]]
            prop = (crossings(arm, triangles) >= 0).sum()
            torso = (crossings(arm, body[surface.parts["chest"]]) >= 0).sum()
            penalty = 10000 * prop + torso
            if penalty < best:
                best, chosen = penalty, m
            if not penalty:
                break
        q.stored[j - 1 : j + 3] = chosen
    result = q.stored
    q.stored = saved
    return result, fitted
