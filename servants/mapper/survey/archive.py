"""Read a local DAT and decode geographical records without executing its scripts.

Offsets are byte positions in the on-disk formats. See README for field sources.
The output belongs in the private kit, never the source tree.
"""
import argparse
import hashlib
import json
import re
import struct
import zlib
from functools import lru_cache
from pathlib import Path

KINDS = ('items', 'critters', 'scenery', 'walls', 'tiles', 'misc')


class Archive:
    def __init__(self, path):
        self.file = path.open('rb')
        size = self.file.seek(-8, 2) + 8
        directory, check = struct.unpack('<II', self.file.read(8))
        if check != size or directory > size-8:
            raise ValueError('Invalid DAT length')
        start = size - directory - 8
        self.file.seek(start)
        self.entries = {}
        def word():
            return int.from_bytes(self.file.read(4), 'little')
        for _ in range(word()):
            n = word()
            if not 0 < n < 2048:
                raise ValueError('Invalid directory record')
            key = self.file.read(n).decode('cp1252').replace('\\','/').lower()
            compressed, raw, count, pos = struct.unpack('<BIII', self.file.read(13))
            if pos+count > start or raw > 64*1024*1024 or compressed > 1:
                raise ValueError('Invalid file size')
            self.entries[key] = (pos, count, raw, compressed)
        if self.file.tell() != size-8:
            raise ValueError('Truncated directory')
        self.lists = {}
        for kind in KINDS:
            for folder in ('proto','art'):
                key = f'{folder}/{kind}/{kind}.lst'
                if key in self.entries:
                    self.lists[folder,kind] = [line.split(';')[0].strip().lower().split(',')[0]
                                              for line in self.read(key).decode('cp1252').splitlines()]
        self.names = {}
        for num, section in re.findall(r'^\[Map (\d+)\](.*?)(?=^\[Map |\Z)',
                                      self.read('data/maps.txt').decode('cp1252'), re.S|re.M|re.I):
            pairs = {k.lower(): v.strip() for k,v in re.findall(r'^(\w+)\s*=\s*([^;\n]+)',section,re.M)}
            self.names.setdefault(pairs.get('map_name','').lower(),[]).append(
                (int(num),pairs.get('lookup_name','')))

    def read(self, key):
        pos, count, raw, compressed = self.entries[key.lower()]
        self.file.seek(pos)
        block = self.file.read(count)
        if compressed:
            block = zlib.decompress(block)
        if len(block) != raw:
            raise ValueError('Short record '+key)
        return block

    @lru_cache(None)
    def proto(self, pid):
        kind = KINDS[pid >> 24]
        number = pid & 0xffffff
        if not number:
            raise ValueError('Empty prototype')
        name = self.lists['proto',kind][number-1]
        buf = self.read('proto/'+kind+'/'+name)
        ref, message, fid, radius, power, flags = struct.unpack_from('>6I',buf)
        sub = struct.unpack_from('>i',buf,32)[0] if kind in ('items','scenery') else -1
        return dict(file=name, pid=ref, message=message, fid=fid, flags=flags, sub=sub, radius=radius, power=power)

    @lru_cache(None)
    def messages(self, kind):
        # The prototype's text base is independent of both art and PID.
        table = ('item', 'crit', 'scen', 'wall', 'tile', 'misc')[kind]
        key = f'text/english/game/pro_{table}.msg'
        if key not in self.entries:
            return {}
        raw = self.read(key).decode('cp1252', errors='replace')
        return {int(n): ' '.join(text.split()) for n,text in re.findall(
            r'\{\s*(\d+)\s*\}\s*\{[^{}]*\}\s*\{([^{}]*)\}',raw)}

    def description(self, pid):
        index = self.proto(pid)['message']
        if index in (0, 0xffffffff):
            return '', ''
        lines = self.messages(pid >> 24)
        return lines.get(index, ''), lines.get(index+1, '')

    def art(self, fid):
        kind = KINDS[(fid >> 24) & 15]
        return 'art/'+kind+'/'+self.lists['art',kind][fid & 4095]

    def maps(self):
        return sorted(k for k in self.entries if k.startswith('maps/') and k.endswith('.map'))


class Reader:
    def __init__(self, archive, key):
        self.archive = archive
        self.data = archive.read(key)
        self.offset = 0
        self.inventory = 0

    def words(self, n):
        out = struct.unpack_from(f'>{n}i',self.data,self.offset)
        self.offset += n*4
        return out

    def size(self, maximum):
        n, = self.words(1)
        if not 0 <= n <= maximum:
            raise ValueError(f'Count {n} at {self.offset-4}')
        return n

    def skip_scripts(self):
        # Serialized lists are padded to extents of sixteen. Do not load code.
        for _ in range(5):
            n = self.size(50000)
            for i in range(0,n,16):
                for j in range(16):
                    tag = self.data[self.offset]
                    self.offset += {1:72,2:68}.get(tag,64)
                used, _next = self.words(2)
                if used != min(16,n-i):
                    raise ValueError(f'Bad extent {used} at {self.offset}')

    def record(self, depth=0):
        start = self.offset
        rec = self.words(18)
        uid, tile, x, y, _, _, frame, rot, fid, flags, z, pid, _, radius, power = rec[:15]
        kind = pid >> 24
        if not 0 <= kind < len(KINDS) or depth > 20:
            raise ValueError(f'Invalid record {start} PID {pid:x}')
        sub = self.archive.proto(pid)['sub'] if kind in (0,2) else -1
        items = self.size(20000)
        self.offset += 8
        extra = 0
        if kind == 1:
            extra = 10
        elif kind == 0:
            extra = {3:2,4:1,5:1,6:1}.get(sub,0)
        elif kind == 2:
            extra = {0:1,1:2,2:2,3:2,4:2}.get(sub,0)
            if sub in (3,4) and self.version == 19:
                extra = 1
        elif 0x5000010 <= pid <= 0x5000017:
            extra = 4
        state, *detail = self.words(extra+1)
        # Walk the inventory stream only for framing. No imported actors or loot.
        for _ in range(items):
            self.offset += 4
            self.inventory += 1
            self.record(depth+1)
        return dict(at=start,uid=uid,hex=tile,dx=x,dy=y,frame=frame,dir=rot,fid=fid,
                    flags=flags&0xffffffff,z=z,pid=pid,sub=sub,light=[radius,power],
                    state=state,detail=detail if kind!=1 else [],items=items)

    def decode(self):
        self.version, name, tile, z, rotation, local, _, flags, dark, shared, number, _ = struct.unpack_from(
            '>I16s10i',self.data)
        if self.version not in (19,20) or min(local,shared)<0:
            raise ValueError('Unsupported map header')
        self.offset = 236 + 4*(local+shared)
        floors = {}
        for level in range(3):
            if not flags & (2<<level):
                raw = struct.unpack_from('>10000I',self.data,self.offset)
                self.offset += 40000
                floors[level] = dict(tiles=raw, objects=[])
        self.skip_scripts()
        count = self.size(50000)
        for level in range(3):
            for _ in range(self.size(50000)):
                obj = self.record()
                floors[level]['objects'].append(obj)
        end = len(self.data)-self.offset
        actual = sum(len(f['objects']) for f in floors.values())
        if end or count != actual:
            raise ValueError(f'Expected {count} records, found {actual}, trailing bytes {end}')
        return dict(version=self.version, map=number, sha=hashlib.sha256(self.data).hexdigest(),
                    entry=[tile,z,rotation], darkness=dark, floors=floors, placed=count, nested=self.inventory)


def audit(archive):
    report = {}
    for key in archive.maps():
        try:
            data = Reader(archive,key).decode()
            floors = data.pop('floors')
            data['levels'] = list(floors)
            report[key] = data
        except (ValueError, KeyError, IndexError, struct.error) as exc:
            report[key] = {'error':str(exc)}
    return report


if __name__ == '__main__':
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument('archive', type=Path)
    report = audit(Archive(arg.parse_args().archive))
    print(json.dumps(report,indent=2))
    if any('error' in row for row in report.values()):
        raise SystemExit(1)
