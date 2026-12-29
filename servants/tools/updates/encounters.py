"""Build one C01 delta against verified private M01 and survey receipts."""
import argparse
import base64
import os
import json
from pathlib import Path
import re
import subprocess
import tempfile
import zipfile
from complete import (BASE, HERE, ROOT, SUMS, INDEX, archived, build_states, digest, dos,
                      inventory, launcher, require, source)

TITLE = "C01-Creatures"
ROAD = "1bbfada66d4aaa69aff8ff7526d7478a6ce4945a"
ROAD_SUMS = "8239db3c645a5f68deeb636648e016670ce72abdf84962fbfc5b803361b98ed3"
START = "a9cdbd6d174ed341cfc3b77e8da812d79aea735d"
PRIOR = "28935b029e53de0bc69b28138a9ec2ea69aa8ff9"
C = "0bb1aca644479d74bfba98874296d52b732f4f64561e4b4c734c6257fd4b33e3"
D = "b479308324cdbe067db4df77a5d988a6f0ef0b97b359e5bda7f91dd815ffa8f2"


E = "a75fb47f994df0fc0b4a68ed28eaf672baec227fcc9b66f37dcaeceef83ac1cf"
OPENING = "ea1855c6ef87fee32dc87324cd1952300dd8034b"


def git(*args):
    return subprocess.check_output(['git', '-C', ROOT, *args]).decode().strip()


def locker_cues(data):
    """Extend the private field bank without replacing its score or extras."""
    bank = Path(os.environ['GATE_INTERFACE_ZIP'])
    require(digest(bank.read_bytes()) == '08cb94c979cda5e46b84160670ed74f5de0a8f742cff8ddf2a0a18606010984b',
            'Unknown private interface bank')
    prefix = b'window.LAST_DRAW_BAKED_SFX = '
    require(data.count(prefix) == 1, 'Expected one private effect table')
    head, _, original = data.partition(prefix)
    table, end, tail = original.partition(b'};')
    sounds = json.loads(table + b'}')
    require(len(sounds) == 78 and end, 'Unexpected source cue count')
    with zipfile.ZipFile(bank) as z:
        for key, letter in [('locked', 'L'), ('unlock', 'N'), ('lockerOpen', 'O'), ('lockerClose', 'C')]:
            wave = z.read('Interface/I' + letter + 'CNTNRB.wav')
            require(key not in sounds and wave.startswith(b'RIFF'), key)
            sounds[key] = 'data:audio/wav;base64,' + base64.b64encode(wave).decode('ascii')
    return head + prefix + json.dumps(sounds, separators=(',', ':')).encode() + b';' + tail


def overlay(survey, prior, rev):
    """Apply only the public source delta to the installed private release."""
    git('merge-base', '--is-ancestor', START, rev)
    delta = dict(prior)
    rows = inventory(delta[SUMS])
    ui = {'servants/art/ui_skilldex_' + part + '.webp' for part in ('btn', 'plate')}
    ui.add('servants/engine/hud.css')
    changed = git('diff', '--name-only', START, rev, '--', 'servants/engine', 'servants/mapper', *sorted(ui))
    for f in changed.splitlines():
        if f in ui:
            require(rows[f] == digest(source(START, f)), 'Private UI override in ' + f)
            delta[f] = source(rev, f)
            rows[f] = digest(delta[f])
            continue
        if not f.endswith(('.js', '.mjs')) or Path(f).name.startswith(('test_', 'test-')):
            continue
        require(re.fullmatch(r'servants/(engine/(modules|core|male|identity|world_scroll|rat|dog)\.js|mapper/(runtime\.js|'
                             r'(frontier/((charter|districts)/)?)?[a-z_]+\.mjs))', f), f)
        data = source(rev, f)
        if f in rows:
            require(digest((survey / f).read_bytes()) == rows[f], f)
            old = source(START, f)
            if rows[f] != digest(old):
                # Includes private SFX, animation registries and the shipped survey.
                # Reject conflicts instead of choosing either entire file.
                with tempfile.TemporaryDirectory() as folder:
                    a, b = Path(folder) / 'old', Path(folder) / 'new'
                    a.write_bytes(old)
                    b.write_bytes(data)
                    data = subprocess.check_output(['git', 'merge-file', '-p', survey / f, a, b])
        else:
            require(f in {'servants/mapper/' + p + '.mjs' for p in
                          ('frontier/districts/arrivals', 'frontier/range', 'crossfire', 'road_tactics')}, f)
        if f == 'servants/engine/rat.js' and b'const roadFauna=' in data:
            from fauna import private_bank
            data += private_bank()
        delta[f] = data
        rows[f] = digest(data)
    if b'lockerOpen:' in delta.get('servants/engine/core.js', b''):
        f = 'servants/engine/music.js'
        data = (survey / f).read_bytes()
        require(digest(data) == rows[f], 'Private sound donor has changed')
        delta[f] = locker_cues(data)
        rows[f] = digest(delta[f])
    delta[SUMS] = ''.join(f'{rows[f]}  {f}\n' for f in sorted(rows)).encode()
    return delta


def history(base, first, second, receipt, survey):
    plan, annex = build_states(base, first, second)
    c, d = receipt.read_bytes(), (survey / SUMS).read_bytes()
    require(digest(c) == C and digest(d) == D, "Unrecognized survey revisions")
    subprocess.run([survey / 'WorldMapper', '--verify'], cwd=survey, check=True)
    base_rows, c_rows, d_rows = inventory((base / SUMS).read_bytes()), inventory(c), inventory(d)
    require(base_rows.keys() <= c_rows.keys() <= d_rows.keys(), "Unsupported deletion")
    overlays = []
    for revision, rows, sums in [(PRIOR, c_rows, c), (START, d_rows, d)]:
        files = {SUMS: sums}
        for f, sha in rows.items():
            if sha == base_rows.get(f):
                continue
            if f in annex and digest(annex[f]) == sha:
                data = annex[f]
            elif f == INDEX or re.fullmatch(r'kit/survey/banks/[a-f0-9]{24}\.webp', f):
                data = (survey / f).read_bytes()
            else:
                require(f.startswith('servants/') and f != 'servants/engine/core.js', f)
                data = source(revision, f)
            require(digest(data) == sha, f)
            files[f] = data
        overlays.append(files)
    versions = [{SUMS: (base / SUMS).read_bytes()}, archived(first, 'P02A')[0],
                archived(second, 'P02B')[0], annex, *overlays]
    names = [s['name'] for s in plan['states']] + ['VC01-P02C', 'VC01-P02D']
    opening = overlay(survey, overlays[-1], OPENING)
    require(digest(opening[SUMS]) == E, 'Expected verified P02E including Charter')
    road = overlay(survey, overlays[-1], ROAD)
    require(digest(road[SUMS]) == ROAD_SUMS, 'Expected original C01 receipt')
    return plan['verifiers'], {**dict(zip(names, versions)), 'VC01-P02E': opening, 'C01-Complete': road}


def build(base, first, second, receipt, survey, directory):
    require(not directory.is_relative_to(ROOT), "Use a private output directory")
    verifiers, versions = history(base, first, second, receipt, survey)
    rev = git('rev-parse', 'HEAD')
    git('merge-base', '--is-ancestor', ROAD, rev)
    delta = overlay(survey, versions['VC01-P02D'], rev)
    emit(verifiers, versions, delta, rev, directory)


def emit(verifiers, versions, delta, rev, directory, title=TITLE, extra=''):
    require(not directory.is_relative_to(ROOT), "Use a private output directory")
    rows = inventory(delta[SUMS])
    paths = sorted(delta.keys() - {SUMS}) + [SUMS]
    payload = {p: digest(delta[p]) for p in paths}
    plan = dict(target=payload[SUMS], verifiers=verifiers, states=[], payload=payload)
    for name, data in [*versions.items(), (title, delta)]:
        hashes = inventory(data[SUMS])
        hashes[SUMS] = digest(data[SUMS])
        require(all(hashes.get(f) == rows[f] or f in payload for f in rows), name)
        changes = [dict(path=p, before=hashes.get(p), after=payload[p])
                   for p in paths if hashes.get(p) != payload[p]]
        plan['states'].append(dict(name=name, inventory=hashes[SUMS], changes=changes))
        print(name, hashes[SUMS], len(changes))
    template = (HERE / 'Update.ps1').read_text()
    engine = dos(template.replace('VC01-P02B Complete', title).replace('VC01 rollback', title.split('-')[0] + ' rollback')
                 .replace('@@PLAN@@', json.dumps(plan, indent=2)))
    files = {'Payload/' + p: data for p, data in delta.items()}
    files['Update.ps1'] = engine
    for action in ('Install', 'Rollback'):
        files[action + '.cmd'] = launcher(action, digest(engine))
    instructions = (HERE / 'Instructions.txt').read_text()
    steps = instructions[instructions.index('1. Close'):instructions.index('Corrected M01 and P02A')]
    files['Instructions.txt'] = dos(
        f"{title.replace('-', ' ')} | Offline Windows update for corrected M01\n\n"
        'Includes VC01-P02A through P02E, Annex, Charter, interface updates and C01.\n'
        + extra + 'Use this update alone. Do not run older patches afterward.\n\n' +
        steps.replace('VC01-P02B-Complete', title) +
        'Supported starting versions include corrected M01, P02A, P02B with or\n'
        'without Annex, P02C, P02D, P02E and C01-Complete. Keep the older folder.\nUse a save from before this update if you roll back.\n\n' +
        instructions[instructions.index('To undo this update'):])
    files['Version.txt'] = dos(f"{title}\nApplication {rev}\nBase {BASE}\nInventory SHA256 {plan['target']}\n")
    files['Checksums.txt'] = dos(''.join(f'{digest(files[f])}  {f}\n' for f in sorted(files)))
    out = directory / (title + '.zip')
    with zipfile.ZipFile(out, 'x') as z:
        for name, data in sorted(files.items()):
            item = zipfile.ZipInfo(title + '/' + name, (2026, 12, 29, 0, 0, 0))
            item.external_attr = 0o100644 << 16
            z.writestr(item, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=7)
    print(out.name, out.stat().st_size, digest(out.read_bytes()))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    for arg in ('m01', 'p02a_zip', 'p02b_zip', 'p02c_inventory', 'p02d', 'output_dir'):
        cli.add_argument(arg, type=lambda p: Path(p).resolve())
    build(*vars(cli.parse_args()).values())
