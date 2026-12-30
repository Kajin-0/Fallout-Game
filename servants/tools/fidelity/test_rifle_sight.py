"""Run with the same rendering environment as the registered rig."""

import numpy as np
from scipy.spatial.transform import Rotation
from rifle_sight import Sight, difference, frame


def test():
    m = np.repeat(np.eye(4)[None], 4, axis=0)
    m[3, :3, 3] = [0, 0, 1.55]
    eyes = np.array([[0.03, 0.1, 1.65], [-0.03, 0.1, 1.65]])
    sight = Sight(m, eyes, [0, 7, 1.65])
    sight.check(m, 0.0001)
    # Separate chest yaw must not drag the sightline off target.
    m[1, :3, :3] = Rotation.from_euler("z", -50, degrees=True).as_matrix()
    sight.check(m, 0.0001)
    m[3, :3, :3] = Rotation.from_euler("z", -37, degrees=True).as_matrix()
    assert sight.error(m)[0] < -35
    try:
        sight.check(m, 2)
    except ValueError:
        pass
    else:
        raise AssertionError("Off-axis head passed")
    # A shifted eye centre affects both pitch and yaw.
    m[3, :3, :3] = np.eye(3)
    m[3, :3, 3] += [0.2, 0, 0.2]
    assert sight.error(m)[0] < 0 < sight.error(m)[1]
    for _ in range(4):
        m[3, :3, :3] = frame(sight.rays(m)[2]) @ sight.neutral.T
    sight.check(m, 0.0001)
    assert abs(difference([0.001, -1, 0], [-0.001, -1, 0])[0]) < 0.12
    for bad in (eyes[::-1], eyes * 0):
        try:
            Sight(m, bad, [0, 3, 1])
        except ValueError:
            continue
        raise AssertionError("Invalid calibration")
    print(
        "Rigid head, torso independence, off-axis rejection, moving origin, wrapping and calibration passed"
    )


if __name__ == "__main__":
    test()
