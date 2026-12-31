"""Unarmed review entry point. Outputs unfiltered geometry, including failures."""
from pathlib import Path

from material76 import MaterialSkin
from pose_shapes import open_field
from replay import load_fit
from thorax import ThoraxMotion


class Pilot:
    """The directory must contain an already fitted HS01 bind and surface.

    protected is a flat list of vertex indices, including the original
    extended head partition. No deformation through the old 20-node skin.
    """
    def __init__(self, directory, protected):
        root = Path(directory)
        self.rig = load_fit(root / "neutral.npz")
        self.motion = ThoraxMotion(self.rig)
        self.skin = MaterialSkin(open_field(self.rig, root), protected)

    def samples(self, controls):
        """Yield 76 origins, bases and the final surface for every valid control row."""
        p, a, _, guides = self.motion.evaluate(controls)
        for i, (origin, axes) in enumerate(zip(p, a)):
            own = {side: {k: v[i] for k, v in channels.items()}
                   for side, channels in guides.items()}
            yield origin, axes, self.skin.deform(origin, axes, own)
