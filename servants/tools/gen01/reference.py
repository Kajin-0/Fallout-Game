"""Two untouched ENV01 family holdouts. Read private data locally only."""
import csv
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'env01'))
import native as n
import views


def export(dat, ce, study, dest, sites=None):
    assert n.sha(dat) == '1c7507ef59d90f74b3cf39db68b8be9fc82ba589fce801ea157dd7b917096c85'
    assert n.sha(ce / 'cycle.cc') == '318747f2eccacb5a757d4d9fbd4b2df915ac4b1f3952d497963ed7d1cff4ad93'
    dest.mkdir(mode=0o700)
    bank = n.Bank(dat)
    views.palette(bank, ce)
    def rows(name):
        with (study / (name+'.csv')).open() as f:
            return list(csv.DictReader(f))
    roles = {r['art']:r['role'] for r in rows('frames') if r['role'] in n.NATURE}
    (dest/'roles.json').write_text(json.dumps(roles, sort_keys=True))
    census = {r['ref']:r for r in rows('coverage')}
    split = {r['ref']:r for r in rows('panel')}
    for site in sites or json.loads(Path(__file__).with_name('brief.json').read_text())['evidence']['comparable']:
        ref = site+'.0'
        assert split[ref]['split'] == 'holdout'
        rec = census[ref]
        import hashlib
        sha = hashlib.sha256(bank.dat.read('maps/'+site+'.map')).hexdigest()
        assert sha == rec['mapSHA']
        scene = views.scene(bank, site)
        masks = views.zones(study, ref)
        assert masks['core'].sum() == int(rec['core'])
        points = []
        for _, _, _, o, _ in scene[1]:
            if o['pid'] >> 24 == 2:
                role = bank.describe(o['pid'],o['fid'],o['dir'],o['frame'])['role']
                if role in n.NATURE:
                    points.append([o['hex'],role,'survey-'+str(o['at'])])
        # No historic camera exists for these holdouts. Use the header start.
        center = int(rec['entry'])
        data = dict(site=site, sha=sha, center=center, nature=points, family=split[ref]['family'])
        for name in ['core','walk','roof','interior','exit','inside','scroll','water','void']:
            data[name] = np.flatnonzero(masks[name]).tolist()
        data['floor'] = {str(i)+','+str(j):bank.tiles[int(z)&4095]
                         for (i,j),z in zip(n.UV,scene[0]) if 1 < (int(z)&4095) < len(bank.tiles)}
        (dest/(site+'.json')).write_text(json.dumps(data,separators=(',',':')))
        print(site,sha,center,len(points))


if __name__ == '__main__':
    export(*map(Path,sys.argv[1:]))
