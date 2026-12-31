"""One private cumulative update for the registered Passenger walk."""
import json
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

from complete import digest, dos, inventory, launcher, require, SUMS
from stage_guard import writable

TITLE = 'M01-FieldIdle'
PRIOR = 'M01-J16'
ZIP_SHA = '482ecac6a9d83cf27ab41e9824b3c20f1ba435f026c3b672b8cbd3dd0f42ac7f'
PRIOR_SHA = '1cd91955639e3480a5c0f765380afc3f2aa75fd36a5844f12621a0a371dbb6a1'
TARGET_SHA = 'af97811af4171f1cd4cc85190fb2a803e1971fceedf08f19cb9aecb5066d5d81'


def load_plan(archive, title):
    with ZipFile(archive) as z:
        return json.loads(z.read(title+'/Update.ps1').decode().split("@'")[1].split("'@")[0])


def build(donor, prior_zip, stage, output):
    require(digest(prior_zip.read_bytes()) == ZIP_SHA, 'Unexpected cumulative predecessor')
    previous = load_plan(prior_zip, PRIOR)
    raw = (donor/SUMS).read_bytes()
    require(digest(raw) == previous['target'] == PRIOR_SHA, 'Unexpected donor')
    donor_files = {**inventory(raw), SUMS: PRIOR_SHA}
    raw = (stage/SUMS).read_bytes()
    require(digest(raw) == TARGET_SHA, 'Unexpected Passenger stage')
    goal = {**inventory(raw), SUMS: TARGET_SHA}
    require(donor_files.keys() <= goal.keys(), 'A rollback asset is missing')
    states, payload = [], {}
    for state in previous['states']:
        before = donor_files.copy()
        for edit in state['changes']:
            key = edit['path']
            require(before[key] == edit['after'], 'Predecessor inventory mismatch')
            before[key] = edit['before']
        require(before[SUMS] == state['inventory'], 'Unknown starting inventory')
        for key, pin in previous['verifiers'].items():
            require(before[key] == goal[key] == pin, 'Verifier changed')
        changes = []
        for key, after in goal.items():
            if before.get(key) != after:
                payload[key] = after
                changes.append(dict(path=key, before=before.get(key), after=after))
        states.append(dict(name=state['name'], inventory=before[SUMS], changes=changes))
    states.append(dict(name=TITLE, inventory=TARGET_SHA, changes=[]))
    plan = dict(states=states, target=TARGET_SHA, verifiers=previous['verifiers'], payload=payload)
    script = Path(__file__).with_name('Update.ps1').read_text()
    script = dos(script.replace('VC01-P02B Complete', TITLE).replace('@@PLAN@@', json.dumps(plan, indent=2)))
    extra = {'Update.ps1': script}
    for action in ('Install', 'Rollback'):
        extra[action+'.cmd'] = launcher(action, digest(script))
    extra['Version.txt'] = dos(''.join(s['name']+' '+s['inventory']+'\n' for s in states))
    extra['Instructions.txt'] = dos(
        'M01-FieldIdle | Private SFX edition. See Version.txt for accepted games.\n'
        'Close the game and stop the server. Extract the whole M01-FieldIdle folder beside M01.cmd.\n'
        'Open Install.cmd and confirm the detected version. Keep the complete folder and Backup.\n'
        'Start M01.cmd and refresh the page on the same host and port.\n'
        'To restore the starting version, close the game and server, run Rollback.cmd in that\n'
        'folder and use a save from the restored version. No earlier update is needed.\n')
    checks = {p: digest(b) for p, b in extra.items()}
    checks.update({'Payload/'+k: v for k, v in payload.items()})
    extra['Checksums.txt'] = dos(''.join(f'{checks[k]}  {k}\n' for k in sorted(checks)))
    with ZipFile(writable(output), 'x', ZIP_DEFLATED) as z:
        for key in sorted(list(checks)+['Checksums.txt']):
            data = extra[key] if key in extra else (stage/key[8:]).read_bytes()
            if key in checks:
                require(digest(data) == checks[key], key)
            z.writestr(ZipInfo(TITLE+'/'+key), data, ZIP_DEFLATED, compresslevel=4)
    require(load_plan(output, TITLE) == plan, 'Plan round trip')
    print(len(states), 'accepted inventories,', len(payload), 'cumulative files')


if __name__ == '__main__':
    if len(sys.argv) != 5:
        raise SystemExit('passenger_update.py J16_M01 J16_ZIP FIELD_STAGE NEW_OUTPUT_ZIP')
    build(*map(Path, sys.argv[1:]))
