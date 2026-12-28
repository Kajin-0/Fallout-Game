"""Apply the A04 private bank to a disposable unpacked F06 stage before release packing."""
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from install import attach
from worker_update import append


def upgrade(root, work):
    src = Path(__file__).resolve().parents[2]
    stage = root / 'servants'
    if stage.resolve() == src or not (root / 'F06.cmd').is_file():
        raise ValueError('Use an unpacked private game copy')
    def baseline(path):
        return subprocess.check_output(['git', 'show', '768e467:servants/' + path], cwd=src)
    eng = stage / 'engine'
    old = (eng / 'male.js').read_bytes()
    original = baseline('engine/male.js')
    pre, raw = old.split(baseline('tools/coverage/field.js') + b'\nwindow.fieldMotion=fieldClips(')
    if not pre.startswith(original) or not raw.endswith(b');\n'):
        raise ValueError('Unexpected private motion bank')
    registry = json.loads(raw[:-3])
    # The A04 receipt has the two Skilldex style bindings at EOF.
    frames = (eng / 'frames.js').read_bytes()
    styles = b''.join(row for row in frames.splitlines(True) if b'--skilldex' in row and len(row)<300)
    if not styles or frames.count(styles) != 1:
        raise ValueError('Skilldex styles changed')
    with tempfile.TemporaryDirectory(dir=root.parent) as folder:
        tmp = Path(folder)
        (tmp / 'frames.js').write_bytes(frames.replace(styles, b'') + b'\n' + styles)
        append(eng / 'identity-data.js', tmp / 'identity-data.js',
               work / 'masters/Peasant-spans.json', tmp / 'frames.js')
        shutil.copytree(stage / 'art/city', tmp / 'art/city')
        changes = attach(work, work.parent / 'A03', tmp, registry, cast=True)
        code = (src / 'engine/male.js').read_bytes() + pre[len(original):]
        code += (src / 'tools/aftermath/cast.js').read_bytes() + b'\n'
        code += (src / 'tools/coverage/field.js').read_bytes() + b'\nwindow.fieldMotion=fieldClips('
        code += json.dumps(registry, separators=(',', ':')).encode() + b');\n'
        for row in changes:
            p = stage / row['file']
            if p.exists() and hashlib.sha256(p.read_bytes()).hexdigest() != row['sha256']:
                raise ValueError('Page collision ' + str(p))
        shutil.copytree(tmp / 'art/takes', stage / 'art/takes', dirs_exist_ok=True)
        shutil.copyfile(tmp / 'identity-data.js', eng / 'identity-data.js')
        (eng / 'male.js').write_bytes(code)
        for name in ['engine/city.js','engine/dog.js','engine/rat.js','engine/modules.js','mapper/saves.mjs']:
            shutil.copyfile(src / name, stage / name)
        print('Verified additions', len(changes), 'unique pages', len({r['file'] for r in changes}))


if __name__ == '__main__':
    upgrade(*(Path(a).resolve() for a in sys.argv[1:]))
