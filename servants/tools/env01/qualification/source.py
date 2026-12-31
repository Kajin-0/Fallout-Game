"""Recover the fixed original camera panels and core addresses outside Git."""
import csv
import hashlib
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import native as n
import views


def extract(dat, ce, study, out):
    assert n.sha(dat) == '1c7507ef59d90f74b3cf39db68b8be9fc82ba589fce801ea157dd7b917096c85'
    assert n.sha(ce / 'cycle.cc') == '318747f2eccacb5a757d4d9fbd4b2df915ac4b1f3952d497963ed7d1cff4ad93'
    bank = n.Bank(dat)
    views.palette(bank, ce)
    out.mkdir(exist_ok=True, parents=True)
    with (study / 'frames.csv').open() as f:
        roles = {r['art']: r['role'] for r in csv.DictReader(f) if r['role'] in n.NATURE}
    (out / 'roles.json').write_text(json.dumps(roles, sort_keys=True))
    with (study / 'coverage.csv').open() as f:
        census = {r['ref']: r for r in csv.DictReader(f)}
    with (study / 'views.csv').open() as f:
        panels = {r['ref']: int(r['h']) for r in csv.DictReader(f)}
    for site, _, center, *_ in json.loads((HERE / 'briefs.json').read_text()):
        ref = site + '.0'
        sha = hashlib.sha256(bank.dat.read('maps/' + site + '.map')).hexdigest()
        assert panels[ref] == center and sha == census[ref]['mapSHA']
        scene = views.scene(bank, site)
        x, y = int(n.PX[center]), int(n.PY[center])
        views.render(bank, scene, x-640, y-360, 1280, 720).save(out / (site + '.png'))
        masks = views.zones(study, ref)
        assert masks['core'].sum() == int(census[ref]['core'])
        points = []
        for _, _, _, o, _ in scene[1]:
            if o['pid'] >> 24 == 2:
                role = bank.describe(o['pid'],o['fid'],o['dir'],o['frame'])['role']
                if role in n.NATURE:
                    points.append([o['hex'],role,'survey-'+str(o['at'])])
        data = dict(site=site, sha=sha, center=center, xy=[x,y], nature=points)
        for name in ['core','walk','roof','interior','exit','inside','scroll','water','void']:
            data[name] = np.flatnonzero(masks[name]).tolist()
        data['floor'] = {str(i)+','+str(j):bank.tiles[int(z)&4095]
                         for (i,j),z in zip(n.UV,scene[0]) if 1 < (int(z)&4095) < len(bank.tiles)}
        (out / (site+'.json')).write_text(json.dumps(data, separators=(',',':')))
        print(site, sha, len(data['core']), len(points))


if __name__ == '__main__':
    extract(*map(Path,sys.argv[1:]))
