"""Build private map documents and reusable frame registrations.

All coordinates remain in the current game's 84 by 32 staggered grid.
An input map's rectangular 200² hex array lies on an oblique diamond,
while each of its 100² floor squares covers four hex centres.
"""
import argparse
from collections import Counter, defaultdict, deque
import json
from pathlib import Path
import re

from archive import Archive, Reader, KINDS
from frames import FrameBank, SX, SY
from encounters import encounter_metadata
from passages import link_sites
from pack import pack

X0, Y0 = 411, 3584
OX, OY = X0-84, Y0+5
W, H = 21840, 10400


def pin(index):
    y, x = divmod(index,200)
    u, east = divmod(199-x,2)
    return X0+126*u+84*east+42*y, Y0+32*(y-u)


def cell(index):
    x,y = pin(index)
    return (x-75)//84,y//32


def point(c):
    i,j = c
    return 75+84*i+42*(j%2),32*j


def square(index):
    v,x = divmod(index,100)
    return 99-x,v


def tile_pin(u,v):
    return OX+126*u+84*v,OY-32*u+64*v


def touching(c):
    i,j = c
    k = i+(j&1)
    return ((i+1,j),(i-1,j),(k,j+1),(k-1,j+1),(k,j-1),(k-1,j-1))


def tiling(u,v):
    # The odd (eastern) column stands on the next diamond.
    return [cell((2*v+y)*200+199-2*u+x) for x in (0,1) for y in (0,1) if 2*u>=x]


def component(start, allowed, near=touching):
    pending = deque([start])
    seen = {start}
    while pending:
        for c in near(pending.popleft()):
            if c in allowed and c not in seen:
                seen.add(c)
                pending.append(c)
    return seen


def groups(tiles):
    cells = {square(i) for i,raw in enumerate(tiles) if (raw>>16)&4095 > 1}
    out = {}
    def neighbors(p):
        x,y = p
        return ((x-1,y),(x+1,y),(x,y-1),(x,y+1))
    while cells:
        start = min(cells)
        group = component(start,cells,neighbors)
        cells.difference_update(group)
        name = 'eave-%d-%d' % start
        for c in group: out[c] = name
    return out


def closest(cells, dest):
    x,y = point(dest)
    def distance(c):
        a,b = point(c)
        return (a-x)**2+3*(b-y)**2,c
    return min(cells,key=distance)


def write(path, data):
    path.parent.mkdir(exist_ok=True,parents=True)
    payload = json.dumps(data,separators=(',',':'),ensure_ascii=False).encode()
    if not path.is_file() or path.read_bytes()!=payload:
        path.write_bytes(payload)


def safe_id(key):
    return 'survey-'+re.sub('[^a-z0-9-]+','-',Path(key).stem.lower())


def cave_lights(key, floor):
    """The source uses invisible markers to cast pools of light on cave floors."""
    if not re.fullmatch(r'cave[1-5]', Path(key).stem.lower()):
        return []
    return [[e['hex'], *e['light']] for e in floor['objects']
            if 0 <= e['hex'] < 40000 and not e['flags'] & 1 and min(e['light']) > 0
            and e['fid'] == (2 << 24 | 21)]


class Converter:
    def __init__(self, archive, output, evidence):
        self.dat = archive
        self.output = output
        self.evidence = evidence
        self.frames = FrameBank(archive,output/'ink')
        self.manifest = []
        self.stats = Counter()
        self.problems = {}
        self.blank = {}
        self.anchors = {}
        self.landings = {}

    def level(self, key, data, title, level, floor):
        ref = safe_id(key)+'-'+str(level)
        objects, terrain, ports = [],{},[]
        room = groups(floor['tiles'])
        open_ground, blocked, shut, opaque = set(),set(),set(),set()
        for i,t in enumerate(floor['tiles']):
            u,v = uv = square(i)
            a,b = t&4095,(t>>16)&4095
            if a>1:
                toe = self.frames.register((4<<24)|a,0,0,'terrain')
                if toe:
                    terrain[f'{u},{v}']=toe
                    open_ground.update(tiling(u,v))
            if b>1:
                top = self.frames.register((4<<24)|b,0,0,'roof')
                if top:
                    x,y = tile_pin(u,v)
                    objects.append(dict(id='cap-'+str(i),x=x,y=y,proto=top,group=room[uv],
                                        solid=False,sight=False))
        counters = Counter()
        positions, scroll = [], set()
        painted = set()
        for e in floor['objects']:
            index, pid, fid, sub, flags = (e[k] for k in ('hex','pid','fid','sub','flags'))
            kind = pid>>24
            counters[KINDS[kind]] += 1
            if index<0 or index>=40000:
                counters['offgrid'] += 1
                continue
            c = cell(index)
            x,y = pin(index)
            uid = 'survey-'+str(e['at'])
            if kind==1:
                positions.append(index)
                continue
            if 0x5000010<=pid<=0x5000017 or (kind==2 and sub in (1,2,3,4)):
                ports.append(dict(at=index,kind='edge' if kind==5 else ('stairs','lift','up','down')[sub-1],
                                  data=e['detail'],source=uid))
                if kind==5: continue
            if kind==5 and (pid&0xffffff)==12:
                scroll.add(c)
                counters['scroll']+=1
                continue
            door = kind==2 and sub==0
            solid = not flags&0x10 and not flags&1
            multi = bool(flags & 0x800)
            occupied = (c, *touching(c)) if multi else (c,)
            shot = not flags&0x80000000
            flat = bool(flags&8)
            reg = self.frames.register(fid,e['dir'],0 if door else e['frame'],
                                       'walls' if door or kind==3 else 'props',pid,door,flat)
            if reg is None:
                if solid: blocked.update(occupied)
                if shot and not flags&1: opaque.update(occupied)
                counters['control']+=1
                continue
            if flags & 1:
                counters['hidden']+=1
                continue
            obj = dict(id=uid,x=x,y=y,proto=reg,solid=solid,sight=shot)
            if multi:
                obj['multiHex'] = True
                counters['multiHex'] += 1
            if e['dx'] or e['dy']:
                offset = [round(SX*e['dx']),round(SY*e['dy'])]
                if abs(offset[0])<=128 and -520<=offset[1]<=128:
                    obj['offset']=offset
                else: counters['badOffset']+=1
            if door:
                opened = bool(e['detail'][0]&1)
                obj.update(door={'open':opened},label='Door')
                obj.pop('solid')
                obj.pop('sight')
                if not opened: shut.update(occupied)
            elif solid:
                blocked.update(occupied)
                painted.update(occupied)
            if kind==0 and sub==1:
                label, note = self.dat.description(pid)
                counters['containerNames' if label else 'missingContainerNames'] += 1
                counters['containerNotes' if note else 'missingContainerNotes'] += 1
                label = label[:48] or 'Container'
                obj.update(container=True,label=label,examine=note or label)
            if e['light'][0]>0 and e['light'][1]>0 and counters['lamps']<96:
                obj['lamp']=dict(radius=min(560,max(45,e['light'][0]*72)),color='soft',
                                 strength=round(min(.85,e['light'][1]/65536),3) or .1)
                counters['lamps']+=1
            objects.append(obj)
        pinmask = sorted(blocked - painted)
        allowed = open_ground-blocked
        if not allowed-shut:
            raise ValueError('No open terrain')
        target = cell(data['entry'][0])
        if data['entry'][1]!=level and ports:
            target = cell(ports[0]['at'])
        start = closest(allowed-shut,target)
        reach = component(start,allowed)
        # A common vault pattern is a sea of black cave tiles outside the
        # hull. The largest component can be that empty sea. Prefer an
        # inhabited landing near the lift over the sealed elevator car.
        if data['entry'][1]!=level or len(reach)<min(100,len(allowed)*.04) or (
                len(reach)>10000 and not (set(map(cell,positions))|shut)&reach and (shut or ports)):
            areas = [reach]
            remain = allowed-reach
            while remain:
                island = component(min(remain),remain)
                remain-=island
                if len(island)>=24 and island-shut:areas.append(island)
            people=set(map(cell,positions))
            access=set(c for p in ports if p['kind']!='edge' or p['data'][0]>=0
                       for c in touching(cell(p['at'])))
            def score(zone):
                return (len(people&zone)*20+min(20,len(access&zone))*2+
                        min(len(zone & shut),12)*6+min(len(zone),1500)/180, len(zone))
            reach=max(areas,key=score)
            start=closest(reach-shut,target)
        usable=reach-shut
        # Prefer the hall side of a lift when the closest square is
        # inside its two-cell car. Preserve explicit entry points.
        landing=usable
        if len(component(start,usable))<12 and len(usable)>24:
            remaining=set(usable)
            good=set()
            while remaining:
                island=component(min(remaining),remaining)
                remaining-=island
                if len(island)>=12: good.update(island)
            if good:
                landing=good
                start=closest(good,target)
        # A one-way corridor is only safe to inspect when the encoded
        # destination itself lies on a connected, unoccupied floor.
        reach_mask = bytearray(256*336)
        for i,j in usable:
            if 0 <= i < 256 and 0 <= j < 336:
                reach_mask[i+256*j] = 1
        self.landings[ref] = reach_mask
        for p in ports:
            if p['kind']=='edge' and p['data'][0]<0:continue
            p['cell']=cell(p['at'])
            i,j=p['cell']
            nearby=[(x,y) for x in range(i-5,i+6) for y in range(j-5,j+6) if (x,y) in (landing if p['kind']=='lift' else usable)]
            p['near']=sorted(nearby,key=lambda c: (point(c)[0]-point((i,j))[0])**2+
                            3*(point(c)[1]-point((i,j))[1])**2)[:8]
        meta=dict(source=Path(key).stem,index=data['map'],level=level,entry=data['entry'],
                  pins=pinmask,opaque=sorted(opaque),scroll=sorted(scroll),ports=ports)
        meta.update(encounter_metadata(self.dat,key,floor,tiling))
        lamps = cave_lights(key, floor)
        if lamps:
            meta['lightPins'] = lamps
        document = dict(format='servants.map',version=1,kit=dict(id='turnout',version=1),
                        id=ref,title=title[:54]+' · '+str(level+1),width=W,height=H,origin=[OX,OY],
                        spatial=1,hexY=0,spawn=start,elevation=level,survey=meta,lighting=False,
                        terrain=terrain,objects=objects,actors=[],exits=[])
        self.anchors[ref] = dict(census=counters,source=data['sha'],entry=target,spawn=start,
            reachable=len(reach),mapped=len(open_ground),blocked=len(blocked),pins=len(pinmask),
            doors=len(shut),roofGroups=len(set(room.values())),actors=positions)
        self.stats.update(counters)
        return document

    def build(self,key):
        data = Reader(self.dat,key).decode()
        stem = Path(key).stem
        codes = self.dat.names.get(stem,[])
        title = codes[0][1] if codes else 'Unlisted · '+stem.upper()
        maps = []
        for z,f in data['floors'].items():
            if not any(t&4095 > 1 for t in f['tiles']):
                self.blank[safe_id(key)+'-'+str(z)] = dict(reason='No floor',objects=len(f['objects']))
                continue
            maps.append(self.level(key,data,title,z,f))
        if not maps:
            raise ValueError('No ground on any level')
        identity = safe_id(key)
        root = dict(format='servants.project',version=1,revision=1,id=identity,title=title,
                    survey=1,entry=identity+'-'+str(data['entry'][1]),maps=maps,prototypes={},
                    assemblies=[],dialogues={},quests={},tokens={},hero=dict(caps=0,bag={},hour=11))
        if root['entry'] not in {m['id'] for m in maps}:
            root['entry']=maps[0]['id']
        write(self.output/'sites'/(identity+'.json'),root)
        self.manifest.append(dict(id=identity,title=title,codes=[p[0] for p in codes],entry=root['entry'],
                                  levels=[m['id'] for m in maps]))

    def run(self,selected):
        for key in self.dat.maps():
            if selected and not any(Path(key).stem==x.lower() for x in selected):
                continue
            try:
                self.build(key)
            except (ValueError, KeyError, IndexError) as exc:
                self.problems[key]=str(exc)
        links=link_sites(self.output,self.manifest,self.landings,cell)
        write(self.evidence/'passages.json',links)
        write(self.output/'index.json',dict(version=1,sites=self.manifest))
        write(self.output/'pieces.json',list(self.frames.pieces.values()))
        pack(self.output)
        write(self.evidence/'frames.json',self.frames.sources)
        write(self.evidence/'anchors.json',self.anchors)
        ledger = dict(maps=len(self.manifest),elevations=len(self.anchors),pieces=len(self.frames.pieces),
                      blankLevels=self.blank,images=len(self.frames.stored),totals=self.stats,errors=self.problems,missing=self.frames.misses)
        write(self.evidence/'ledger.json',ledger)
        print(json.dumps(ledger)[:2000])
        if self.problems or not self.manifest: raise SystemExit(1)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('evidence',type=Path)
    parser.add_argument('sites',nargs='*')
    args=parser.parse_args()
    Converter(Archive(args.archive),args.output,args.evidence).run(args.sites)
