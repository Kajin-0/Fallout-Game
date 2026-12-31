"""Apply the field scheduler to an approved private staging copy, retaining packed banks."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[4]
FILES = ['servants/engine/' + n + '.js' for n in ('core', 'modules', 'city', 'dog', 'male', 'rat')]
FILES.append('servants/mapper/sheets.mjs')


def private_clocks(text):
    # Private animation extensions are appended to male.js after the public source.
    if 'function humanIdle()' not in text:
        return text
    pairs = [
        ('const period=.115*98,cycle=Math.floor(now/period),t=(now-cycle*period)*1000;',
         'const age=window.fieldFidgets.age(player);if(age<0)return null;'
         'const cycle=Math.round((now-age)*1000),t=age*1000;'),
        ('if(s.cue!==null||(!(audio?.enabled&&audio?.ctx)&&now>=s.due)){',
         'if(window.fieldFidgets.age(player)<0){s.start=null;s.cue=null;return null}if(s.cue!==null){'),
        ('const at=now+t.x*.03/1.55,cycle=Math.floor(at/14);',
         'const at=window.fieldFidgets.age(t);if(at<0)return;const cycle=Math.round((now-at)*1000);'),
        ('const i=Math.floor((at-14*cycle)/.115);', 'const i=Math.floor(at/.115);'),
    ]
    for before, after in pairs:
        if text.count(before) != 1:
            raise ValueError('Review updated private idle clocks before staging')
        text = text.replace(before, after)
    return text


def overlays(donor, base='11bb345'):
    result = {}
    for name in FILES:
        original = subprocess.check_output(['git', 'show', base + ':' + name], cwd=ROOT)
        target = (ROOT / name).read_bytes()
        raw = (donor / name).read_bytes()
        if raw.startswith(original):
            data = target + raw[len(original):]
        elif name.endswith('/core.js'):
            start = original.index(b'  // Classic Fallout 2 rare idle')
            end = original.index(b'  // Classic Fallout 2 12-segment')
            if raw.count(original[start:end]) != 1:
                raise ValueError('Reconcile core.js before staging')
            data = raw.replace(original[start:end], target[target.index(b'  // CE e97087b'):target.index(b'  // Classic Fallout 2 12-segment')])
        else:
            raise ValueError('Reconcile ' + name + ' before staging')
        result[name] = private_clocks(data.decode()).encode() if name.endswith('/male.js') else data
    return result
