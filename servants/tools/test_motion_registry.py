"""Run from tools with Python's unittest. No actor masters required."""

import ast
import json
import unittest
from pathlib import Path

from motion_registry import active, frames, identities, overlays, table

TOOLS = Path(__file__).resolve().parent
ENGINE = TOOLS.parent / "engine"


class TestMotion(unittest.TestCase):
    def test_source(self):
        source = (ENGINE / "frames.js").read_text()
        self.assertEqual(frames(source), source)
        cells = table(source, "const runCells=")
        bodies = table(source, "const humanFrames=")
        self.assertEqual(cells.keys(), bodies.keys())
        for skin, groups in cells.items():
            self.assertEqual(list(groups), ["free"])
            self.assertEqual(len(groups["free"]), 24)
            for family in (
                "pistol",
                "pistol223",
                "plasmaPistol",
                "huntingRifle",
                "spear",
                "smg10",
            ):
                for phase in range(8):
                    stop = bodies[skin][family + "/Stop" + str(phase)]
                    self.assertEqual(list(map(len, stop)), [6] * 4)
        data = (ENGINE / "identity-data.js").read_text()
        self.assertEqual(identities(data), data)

    def test_filters(self):
        clips = [
            "free/Run",
            "pistol/Idle",
            "body/Forward",
            "smg10/Lower",
            "spear/Ready",
            "huntingRifle/Walk",
            *["huntingRifle/Stop" + str(i) for i in range(8)],
        ]
        bad = [
            "pistol/Run",
            "huntingRifle/Depart",
            "smg10/Run",
            "spear/Run",
            "huntingRifle/Run",
        ]
        for suffix in ["", ":0", ":19"]:
            self.assertTrue(all(active(c + suffix) for c in clips))
            self.assertFalse(any(active(c + suffix) for c in bad))
        for marker in (
            "window.actorTakes=registeredTakes(",
            "window.fieldMotion=fieldClips(",
        ):
            data = {"Actor": {k: i for i, k in enumerate(clips + bad)}}
            out = overlays(marker + json.dumps(data) + ",true);")
            self.assertEqual(list(table(out, marker)["Actor"]), clips)
            self.assertTrue(out.endswith(",true);"))

    def test_producers(self):
        # Exercise the actual recipe independently of its heavy bake imports.
        source = (TOOLS / "male/arms.py").read_text()
        tree = ast.parse(source)
        tree.body = [
            n
            for n in tree.body
            if isinstance(n, ast.FunctionDef)
            and n.name in ("weapon_clips", "basic_clips")
        ]
        names = {"pistols": ["pistol", "pistol223", "plasmaPistol"]}
        exec(compile(tree, "arms.py", "exec"), names)  # noqa: S102 - two local bake functions only
        for family in ["smg10", "huntingRifle", "pistol", "spear"]:
            recipe = names["weapon_clips"](family)
            self.assertNotIn("Run", recipe)
            self.assertEqual([recipe[f"Stop{i}"] for i in range(8)], [4] * 8)
        run = ast.parse((TOOLS / "male/run10.py").read_text())
        carries = next(
            n.value
            for n in run.body
            if isinstance(n, ast.Assign)
            and getattr(n.targets[0], "id", None) == "carries"
        )
        self.assertEqual(ast.literal_eval(carries), ["free"])
        for name in [
            "animation/gestures.py",
            "aftermath/routes.py",
            "fidelity/rifle_class.py",
        ]:
            source = (TOOLS / name).read_text()
            self.assertNotIn("+'/Run'", source)
            self.assertNotIn("huntingRifle/Depart", source)
        self.assertNotIn("departure.key", (ENGINE / "male.js").read_text())


if __name__ == "__main__":
    unittest.main()
