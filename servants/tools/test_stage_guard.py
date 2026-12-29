"""Run with python -m unittest discover -s servants/tools -p test_stage_guard.py."""
import tempfile
import unittest
from pathlib import Path
from stage_guard import retire_link, writable


class TestGuard(unittest.TestCase):
    def test_scope(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            stage = root/'stage'
            stage.mkdir()
            for name in ('ProtectedAssets', 'masters', 'accepted-masters', 'keep'):
                area = root/name
                area.mkdir()
                if name == 'keep':
                    (area/'DO-NOT-DELETE.md').touch()
                original = area/'mesh'
                original.write_text('original')
                (stage/name).symlink_to(original)
                (stage/(name+'-dir')).symlink_to(area)
                with self.assertRaises(ValueError):
                    writable(stage/(name+'-dir')/'output')
                with self.assertRaises(ValueError):
                    retire_link(stage, stage/name)
                self.assertEqual(original.read_text(), 'original')
            data = stage/'file'
            data.touch()
            outside = root/'outside'
            outside.symlink_to(data)
            for item in (data, outside, stage/'..'/'outside'):
                with self.assertRaises(ValueError):
                    retire_link(stage, item)
            link = stage/'alias'
            link.symlink_to(data)
            retire_link(stage, link)
            self.assertTrue(data.exists() and not link.exists())
