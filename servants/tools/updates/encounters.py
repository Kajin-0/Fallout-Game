"""Build one C01 delta against verified private M01 and survey receipts."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import zipfile
from complete import (BASE, HERE, ROOT, SUMS, INDEX, archived, build_states, digest, dos,
                      inventory, launcher, require, source)

TITLE = "C01-Complete"
START = "a9cdbd6d174ed341cfc3b77e8da812d79aea735d"
PRIOR = "28935b029e53de0bc69b28138a9ec2ea69aa8ff9"
C = "0bb1aca644479d74bfba98874296d52b732f4f64561e4b4c734c6257fd4b33e3"
D = "b479308324cdbe067db4df77a5d988a6f0ef0b97b359e5bda7f91dd815ffa8f2"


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
    return plan['verifiers'], dict(zip(names, versions))


def build(base, first, second, receipt, survey, directory):
    require(not directory.is_relative_to(ROOT), "Use a private output directory")
    verifiers, versions = history(base, first, second, receipt, survey)
    def git(*args):
        return subprocess.check_output(['git', '-C', ROOT, *args]).decode().strip()
    rev = git('rev-parse', 'HEAD')
    git('merge-base', '--is-ancestor', START, rev)
    delta = dict(versions['VC01-P02D'])
    rows = inventory(delta[SUMS])
    changed = git('diff', '--name-only', START, rev, '--', 'servants/engine', 'servants/mapper').splitlines()
    for f in sorted(set(changed) | {'servants/mapper/frontier/records.mjs'}):
        if not f.endswith(('.js', '.mjs')) or Path(f).name.startswith('test_'):
            continue
        require(re.fullmatch(r'servants/(engine/(modules|male|rat|dog)\.js|mapper/(runtime\.js|'
                             r'(frontier/(charter/)?)?[a-z_]+\.mjs))', f), f)
        # The install owns the registered action pages after the source prefix.
        # Do not replace those pages with a bare development renderer.
        if f == "servants/engine/male.js":
            data = (survey / f).read_bytes()
            prefix = source(START, f)
            require(digest(data) == rows[f] and data.startswith(prefix), f)
            delta[f] = source(rev, f) + data[len(prefix):]
            rows[f] = digest(delta[f])
            continue
        old = BASE if f in ("servants/mapper/frontier/records.mjs", "servants/mapper/frontier/main.mjs", "servants/mapper/frontier/explore.mjs") else START
        require(rows.get(f) == digest(source(old, f)) if f in rows else
                Path(f).name in ('range.mjs', 'crossfire.mjs', 'road_tactics.mjs'), f)
        delta[f] = source(rev, f)
        rows[f] = digest(delta[f])
    delta[SUMS] = ''.join(f'{rows[f]}  {f}\n' for f in sorted(rows)).encode()
    paths = sorted(delta.keys() - {SUMS}) + [SUMS]
    payload = {p: digest(delta[p]) for p in paths}
    plan = dict(target=payload[SUMS], verifiers=verifiers, states=[], payload=payload)
    for name, data in [*versions.items(), (TITLE, delta)]:
        hashes = inventory(data[SUMS])
        hashes[SUMS] = digest(data[SUMS])
        require(all(hashes.get(f) == rows[f] or f in payload for f in rows), name)
        changes = [dict(path=p, before=hashes.get(p), after=payload[p])
                   for p in paths if hashes.get(p) != payload[p]]
        plan['states'].append(dict(name=name, inventory=hashes[SUMS], changes=changes))
        print(name, hashes[SUMS], len(changes))
    template = (HERE / 'Update.ps1').read_text()
    engine = dos(template.replace('VC01-P02B Complete', TITLE).replace('VC01 rollback', 'C01 rollback')
                 .replace('@@PLAN@@', json.dumps(plan, indent=2)))
    files = {'Payload/' + p: data for p, data in delta.items()}
    files['Update.ps1'] = engine
    for action in ('Install', 'Rollback'):
        files[action + '.cmd'] = launcher(action, digest(engine))
    instructions = (HERE / 'Instructions.txt').read_text()
    steps = instructions[instructions.index('1. Close'):instructions.index('Corrected M01 and P02A')]
    files['Instructions.txt'] = dos(
        'C01 Complete | Offline Windows update for corrected M01\n\n'
        'Includes VC01-P02A through P02D, Annex, Charter dialogue and C01.\n'
        'Use this update alone. Do not run older patches afterward.\n\n' +
        steps.replace('VC01-P02B-Complete', TITLE) +
        'Supported starting versions include corrected M01, P02A, P02B with or\n'
        'without Annex, P02C and P02D. A repeat install verifies C01.\n\n' +
        instructions[instructions.index('To undo this update'):])
    files['Version.txt'] = dos(f"{TITLE}\nApplication {rev}\nBase {BASE}\nInventory SHA256 {plan['target']}\n")
    files['Checksums.txt'] = dos(''.join(f'{digest(files[f])}  {f}\n' for f in sorted(files)))
    out = directory / (TITLE + '.zip')
    with zipfile.ZipFile(out, 'x') as z:
        for name, data in sorted(files.items()):
            item = zipfile.ZipInfo(TITLE + '/' + name, (2026, 12, 29, 0, 0, 0))
            item.external_attr = 0o100644 << 16
            z.writestr(item, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=7)
    print(out.name, out.stat().st_size, digest(out.read_bytes()))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    for arg in ('m01', 'p02a_zip', 'p02b_zip', 'p02c_inventory', 'p02d', 'output_dir'):
        cli.add_argument(arg, type=lambda p: Path(p).resolve())
    build(*vars(cli.parse_args()).values())
