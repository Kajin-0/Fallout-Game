"""No private resources needed. Run python3 servants/mapper/test_runtime_policy.py."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

if __package__:
    from . import runtime_policy as policy
else:
    import runtime_policy as policy


class Policy(unittest.TestCase):
    def test_source(self):
        src, private = Path('/source').resolve(), Path('/install').resolve()
        for name in ('index.html', 'engine/hud.css', 'engine/future.js', 'data/items.js',
                     'mapper/unknown.mjs', 'mapper/studio.css', 'mapper/frontier.html'):
            self.assertEqual(policy.resolve(src, private, Path(name)), src / name)
        for name in (*policy.BAKED, 'art/plate.webp'):
            self.assertEqual(policy.resolve(src, private, Path(name)), private / name)

    def test_pin(self):
        pin = json.loads(policy.PIN.read_text())
        self.assertEqual(set(pin['source']), set(policy.BAKED))
        for name, sha in pin['source'].items():
            self.assertEqual(policy.digest((policy.SOURCE/name).read_bytes()), sha, name)

    def test_stale(self):
        with TemporaryDirectory() as folder:
            root = Path(folder).resolve()
            (root/'SHA256SUMS').write_text('old')
            with self.assertRaisesRegex(ValueError, 'Unapproved'):
                policy.index_for(root, {'inventory': '0'*64})
            with self.assertRaisesRegex(ValueError, 'changed'):
                policy.check_file(root, {'SHA256SUMS': '0'*64}, 'SHA256SUMS')

    def test_slots(self):
        code = 'current();\nconst yk32Pack=null;\nconst vaultUnarmedBank=null;'
        data = code.replace('current()', 'obsolete()').replace('null', '{"ok":true}')
        self.assertEqual(policy.bind_modules(code, data), data.replace('obsolete()', 'current()').encode())
        for drift in ('', data+'\n'+data, code):
            with self.assertRaises(ValueError):
                policy.bind_modules(code, drift)


if __name__ == '__main__':
    unittest.main()
