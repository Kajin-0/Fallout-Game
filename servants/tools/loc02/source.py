"""Read-only LOC02 survey. Keep the resulting database outside the source tree."""
from collections import Counter
from functools import lru_cache
from pathlib import Path
import csv
import json
import struct
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'env01'))
import native as n
from archive import Reader
import numpy as np

# Ranges refer to *listed* MAPS.TXT entries, not fallible MAP header numbers.
# Explicitly include the surrounding districts, caves and outliers of a region.
AREAS = {
    'Klamath': [*range(9, 15), 48], 'Den': [6, 7, 8, 52],
    'Modoc': list(range(18, 24)), 'Vault City': [15, 16, 17, 30],
    'Gecko': list(range(31, 35)), 'Broken Hills': [78, 79],
    'New Reno': [*range(54, 62), 147], 'NCR': list(range(42, 48)),
    'San Francisco': [*range(135, 141), 148], 'Redding': list(range(62, 68)),
    'Navarro': [109], 'Vault 15': list(range(36, 40))
}
HOLD = {'Redding', 'Modoc', 'New Reno'}
RESERVE_ALIASES = {'newr1a', 'newr2a', 'gstfarm', 'gstcav1', 'gstcav2'}
# A record on an assembly or a registered script is not a runtime observation.
MARKS = {
    0x80B6:'move', 0x80B9:'override', 0x80CE:'walk', 0x80E4:'transfer',
    0x80E8:'heal', 0x80EA:'clock', 0x80EB:'seconds', 0x80F0:'timer',
    0x80F6:'hour', 0x80FC:'advance', 0x80FF:'place', 0x8107:'light',
    0x8111:'walkToObject', 0x8113:'walkToTile', 0x8129:'barter', 0x814E:'barterMod'
}
MASTER = '1c7507ef59d90f74b3cf39db68b8be9fc82ba589fce801ea157dd7b917096c85'
CE = 'e97087b9582f37075db347a89898887320753f8b'


def check(ok, why):
    if not ok:
        raise ValueError(why)


def table(path, key):
    with path.open(newline='') as f:
        return {row[key]: row for row in csv.DictReader(f)}


def read(path):
    return json.loads(path.read_bytes())


def serial(v):
    return json.dumps(v, separators=(',', ':'), default=int, allow_nan=False, sort_keys=True)


def entries(archive, filename):
    return archive.read(filename).decode('cp1252', errors='replace').splitlines()


def script_markers(data):
    """Scan procedure bodies, skipping four-byte operands of CE push opcodes.

    Only count direct call sites. No symbolic execution, game state or text.
    Reject odd, missing or out-of-range bodies instead of scanning constants.
    """
    u32 = lambda off: struct.unpack_from('>I', data, off)[0]
    count = u32(42)
    stop = 46 + 24 * count
    check(0 < count < 20000 and stop <= len(data), 'procedure table')
    bodies = sorted(set(u32(off+16) for off in range(46,stop,24)
                        if not u32(off+4) & 4 and u32(off+16)))
    check(bodies and min(bodies) >= stop and max(bodies) < len(data), 'procedure address')
    marks = Counter()
    for start, end in zip(bodies, bodies[1:]+[len(data)]):
        j = start
        while j < end:
            op = struct.unpack_from('>H', data, j)[0]
            j += 2
            if (op & 0x3fff) == 1 or op in (0x9001, 0x9801, 0xA001, 0xE001):
                j += 4
            elif op in MARKS:
                marks[MARKS[op]] += 1
        check(j == end, 'instruction width')
    return count, dict(marks)


class BoundMap(Reader):
    """scripts.cc scriptRead, object.cc objectRead and script owner reassignment."""
    def skip_scripts(self):
        self.scripts = {}
        for group in range(5):
            size = self.size(50000)
            for first in range(0, size, 16):
                for slot in range(16):
                    sid, _ = self.words(2)
                    extras = self.words({1: 2, 2: 1}.get(sid >> 24, 0))
                    flags, ix, _, owner, *_ = self.words(14)
                    if first + slot < size:
                        check(sid not in self.scripts, 'duplicate script ID')
                        self.scripts[sid] = (group, ix, owner, extras)
                check(self.words(2)[0] == min(16, size-first), 'script extent')


class Corpus:
    def __init__(self, master, ce, data, sites):
        check(n.sha(master) == MASTER, 'different MASTER.DAT')
        rev = subprocess.check_output(['git','-C',str(ce),'rev-parse','HEAD'],text=True).strip()
        check(rev == CE, 'different CE revision')
        subprocess.run(['git','-C',str(ce),'diff','--exit-code','HEAD','--',
                        'object.cc','map.cc','scripts.cc','interpreter.cc',
                        'interpreter_extra.cc','tile.cc','obj_types.h'],check=True)
        self.bank = n.Bank(master)
        self.archive = a = self.bank.dat
        self.sites = sites
        self.names = {num:site for site, codes in a.names.items() for num,_ in codes}
        self.areas = {num:k for k,codes in AREAS.items() for num in codes}
        self.families = table(data/'families.csv','ref')
        self.coverage = table(data/'coverage.csv','ref')
        self.surveys = table(data/'sites.csv','site')
        self.data = data
        self.held = {r['family'] for ref,r in self.families.items()
                     if self.region(ref.split('.')[0]) in HOLD
                     or ref.split('.')[0] in RESERVE_ALIASES}
        self.codes = [s.split('.')[0].strip().lower() for s in entries(a,'scripts/scripts.lst')]
        self.paths = {Path(k).stem:k for k in a.maps()}
        self.maps_hash = n.digest(a.read('data/maps.txt'))
        self.scripts_hash = n.digest(a.read('scripts/scripts.lst'))
        self.maps_override = (master.with_name('maps.txt').is_file() and
                              n.sha(master.with_name('maps.txt')) == self.maps_hash)

    def region(self, key):
        found = {self.areas.get(num) for num,_ in self.archive.names.get(key,[])}
        return next(iter(found)) if len(found)==1 and None not in found else 'Other'

    def split(self, ref):
        return 'reserve' if self.families[ref]['family'] in self.held else 'fit'

    @lru_cache(None)
    def footprint(self, fid):
        try:
            return Path(self.archive.art(fid)).stem
        except (IndexError, KeyError):
            return ''

    def script(self, index):
        if not 0 <= index < len(self.codes):
            return ('unknown', '', None, {})
        name = self.codes[index]
        try:
            data = self.archive.read('scripts/'+name+'.int')
            count, tags = script_markers(data)
            return name,n.digest(data),count,tags
        except (ValueError, KeyError, struct.error):
            return name,'',None,{}

    def page(self, key):
        r = BoundMap(self.archive, self.paths[key])
        doc = r.decode()
        for z,floor in doc['floors'].items():
            ref = f'{key}.{z}'
            cov = self.coverage[ref]
            check(doc['sha'] == cov['mapSHA'], ref+' MAP digest')
            check(len(floor['objects']) == int(cov['objects']), ref+' placement count')
            for o in floor['objects']:
                sid, raw = struct.unpack_from('>ii', r.data, o['at']+64)
                ix = r.scripts.get(sid,(None,None))[1] if sid != -1 else None
                o.update(sid=sid, saved=raw, binding=ix,
                         frameName=self.footprint(o['fid']) if o['pid']>>24 in (0,2,3) else '')
        doc['mapScript'] = struct.unpack_from('>i', r.data,36)[0] - 1
        doc['scripts'] = r.scripts
        return doc

    def masks(self, ref, floor):
        # Reconstruct from native data. The private ENV01 table is a cross-check.
        cov = self.coverage[ref]
        m, stats = n.zones(self.bank,floor,int(cov['entry']),cov['env'])
        with np.load(self.data/'zones'/(ref+'.npz')) as old:
            for key,mask in m.items():
                check(np.array_equal(np.packbits(mask),old[key]),ref+' '+key)
        return m

    def index(self, db):
        db.executescript("""
        CREATE TABLE files(site PRIMARY KEY, area, codes, header, levels, sha256, mapScript,
                           placements, nested, surveyLevels, surveyHash);
        CREATE TABLE lookup(code PRIMARY KEY, site, area, stored);
        CREATE TABLE layers(ref PRIMARY KEY, site, z, area, family, split, environment, entry,
                            paints, roofHex, stamp, objects, wallRecords, actorRecords,
                            bound, sidMissing, savedIndexDiff, sourceSurvey, reachRule);
        CREATE TABLE scripts(num PRIMARY KEY, name, digest, procedures, tags);
        CREATE TABLE attached(site, sid, kind, script, owners, anchor, elevation, radius);
        CREATE TABLE unique_bases(family PRIMARY KEY, members, split, primaryArea);
        """)
        needed = set()
        check(len(self.paths) == 155 and len(self.families) == 221, 'unrecognized census')
        for code,key in sorted(self.names.items()):
            db.execute('INSERT INTO lookup VALUES(?,?,?,?)',
                       (code,key,self.region(key),int(key in self.paths)))
        for key in self.paths:
            doc = self.page(key)
            area = self.region(key)
            survey = 'survey-'+key.replace('_','-')
            file = self.sites/(survey+'.json')
            digest = n.sha(file)
            check(digest == self.surveys[survey]['sha256'], survey+' changed')
            codes = [i for i,_ in self.archive.names.get(key,[])]
            si = doc['mapScript']
            if si>=0:
                needed.add(si)
            db.execute('INSERT INTO files VALUES(?,?,?,?,?,?,?,?,?,?,?)',
                       (key,area,serial(codes),doc['map'],len(doc['floors']),doc['sha'],
                        si if si>=0 else None,doc['placed'],doc['nested'],
                        int(self.surveys[survey]['levels']),digest))
            owners = Counter()
            for z,level in doc['floors'].items():
                ref = f'{key}.{z}'
                obs = level['objects']
                cov = self.coverage[ref]
                owners.update(o['sid'] for o in obs if o['sid'] != -1)
                pair = np.array(level['tiles'],dtype='<u4') & 0x0fff0fff
                db.execute('INSERT INTO layers VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(
                    ref,key,z,area,self.families[ref]['family'],self.split(ref),cov['env'],
                    int(cov['entry']),int(cov['tiles']),int(cov['roof']),n.digest(pair.tobytes()),len(obs),
                    sum(o['pid']>>24==3 for o in obs),sum(o['pid']>>24==1 for o in obs),
                    sum(o['binding'] is not None for o in obs),
                    sum(o['sid']!=-1 and o['binding'] is None for o in obs),
                    sum(o['binding'] is not None and o['binding']!=o['saved'] for o in obs),
                    int(cov['survey']),cov['boundary']))
            for sid,(group,ix,owner,extra) in doc['scripts'].items():
                h=z=radius=None
                if group==1 and len(extra)==2:
                    h=extra[0]&0x3ffffff
                    z=(extra[0]>>29)&7
                    radius=extra[1]
                db.execute('INSERT INTO attached VALUES(?,?,?,?,?,?,?,?)',
                           (key,sid,group,ix,owners[sid],h,z,radius))
                if ix>=0:
                    needed.add(ix)
        for ix in sorted(needed):
            name,sig,count,tags = self.script(ix)
            db.execute('INSERT INTO scripts VALUES(?,?,?,?,?)',(ix,name,sig,count,serial(tags)))
        db.execute('INSERT INTO unique_bases SELECT family,count(*),min(split),min(area) FROM layers GROUP BY family')
        check(db.execute('SELECT count(*) FROM layers').fetchone()[0]==221, 'missing levels')
