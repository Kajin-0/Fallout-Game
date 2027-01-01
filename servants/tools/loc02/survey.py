"""Native hex measurements for private use. No scripts or actor actions are run."""
from collections import Counter, defaultdict, deque
from functools import cached_property
import math
import re
import json

import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from source import n, serial

# Axial clockwise order, not offsets on the rectangular DAT storage array.
RING = ((1,0),(0,1),(-1,1),(-1,0),(0,-1),(1,-1))
NEXT = np.column_stack([n.INDEX[n.RC[0]+r,n.RC[1]+q] for q,r in RING])
PAIRED = n.X//2 + 100*(n.Y//2)
CELL = {int(k):tuple(int(i) for i in row if i>=0) for k,row in enumerate(NEXT)}
SIX = tuple(zip(n.Q.tolist(),n.R.tolist()))


def number(x):
    return None if x is None or not math.isfinite(x) else round(float(x),4)


def fraction(a,b):
    return number(a/b) if b else None


def median(xs):
    xs=[x for x in xs if x is not None]
    return number(np.median(xs)) if xs else None


def components(cells):
    remaining=set(cells)
    while remaining:
        head=min(remaining)
        run=[head]
        remaining.remove(head)
        for h in run:
            for i in CELL[h]:
                if i in remaining:
                    run.append(i)
                    remaining.remove(i)
        yield run


def region(v):
    labels,count=nd.label(n.grid(v),n.HEX)
    return labels[n.RC],int(count)


def dist(a,b):
    x,y=SIX[a]
    i,j=SIX[b]
    return max(abs(x-i),abs(y-j),abs(x+y-i-j))


def search(space,starts):
    seen={int(h):None for h in starts if space[h]}
    queue=deque(seen)
    while queue:
        a=queue.popleft()
        for b in CELL[a]:
            if b not in seen and space[b]:
                seen[b]=a
                queue.append(b)
    return seen


def path(seen,goal):
    result=[]
    while goal is not None:
        result.append(goal)
        goal=seen[goal]
    return result[::-1]


def bends(run):
    steps=[(SIX[i][0]-SIX[j][0],SIX[i][1]-SIX[j][1]) for i,j in zip(run,run[1:])]
    return sum(a!=b for a,b in zip(steps,steps[1:]))


def corridor(space):
    """Two sweeps on the largest walked road component. A span, not a longest-path claim."""
    labs,size=region(space)
    if not size:
        return []
    main=np.bincount(labs)[1:].argmax()+1
    head=int(np.flatnonzero(labs==main)[0])
    far=next(reversed(search(space,[head])))
    back=search(space,[far])
    return path(back,next(reversed(back)))


def nearest(samples,anchors):
    return cKDTree(n.XY[anchors]).query(n.XY[samples])[0] if np.any(anchors) else []


def sight(free, samples, maximum=12):
    """Count free cells along each of six axial legs. Stop before first opacity."""
    at=np.repeat(n.H[samples,None],6,axis=1)
    clear=np.zeros_like(at)
    valid=np.ones_like(at,dtype=bool)
    for _ in range(maximum):
        at=NEXT[at,np.arange(6)]
        valid &= (at>=0) & free[at]
        clear += valid
    return clear


def stroke_width(surface):
    """Axis chord widths. Take the shorter axis at each native floor tile."""
    def chords(a):
        out=np.zeros(a.shape,dtype=int)
        for row,vals in enumerate(a):
            ends=np.flatnonzero(np.diff(np.r_[False,vals,False]))
            for start,end in ends.reshape(-1,2):
                out[row,start:end]=end-start
        return out
    a=surface.reshape(100,100)
    return np.minimum(chords(a),chords(a.T).T)[a]


def exposure_bin(label,stem,kind,sub):
    # Purpose clues from physical labels, not implied script bindings.
    if kind==0:
        if sub!=1:
            return None
        if label in {'desk','workbench','tool board','mining machine'}:
            return 'staff'
        if label in {'table','pool table'}:
            return 'surface'
        if label in {'ice chest','fridge','iguana stand'}:
            return 'food'
        if label in {'bones','gravesite','dead redshirt','stone head','pot','stuff','bag'}:
            return None
        return 'stored'
    if kind not in (2,3) or stem.startswith('sign'):
        return None
    if kind==2 and sub in range(5):
        return ('door','stairs','lift','up','down')[sub]
    for group,pattern in (
        ('window',r'window|plate glass'),
        ('opening',r'door frame|doorway|archway'),
        ('barrier',r'fence|gate|railing'),
        ('damage',r'ruin|broken|wreck|burnt|crack|boarded|debris|trash|rubble|damaged'),
        ('sleep',r'\bbed\b|bunk|mattress|bedroll'),
        ('control',r'console|computer|terminal|monitor|^vdu$|panel'),
        ('staff',r'workbench|\bdesk\b|counter|^bar$|lathe|machine|pump|generator|anvil|tools'),
        ('food',r'stove|oven|fire pit|grill|refrigerator|kitchen'),
        ('stored',r'box(es)?\b|barrel|locker|cabinet|crate|shel[fv]|bookcase|trunk'),
        ('seat',r'chair|couch|pew|stool|bench|sofa'),
        ('surface',r'table|cot\b'),
        ('water',r'well\b|water tower|sink|tap\b'),
        ('medical',r'medical|operating|surgery|doctor|hospital|stretcher')
    ):
        if re.search(pattern,label,re.I):
            return group
    return None


FURNISHING={'sleep','staff','food','medical','stored','control','surface','seat','water'}
UPRIGHTS={'up','down','stairs','lift'}
ROLES={'public':{'seat','medical','food','surface'},'work':{'staff','control'},
       'delivery':{'stored'},'private':{'sleep'}}
MEASURES={
    'core':'hex','open3':'fraction','unoccupied':'fraction','sightMedian':'hex',
    'fullSight':'fraction','roadHex':'hex','laneWidth':'tile','span':'step',
    'turns':'count','junctions':'count','band':'hex','arrivalGap':'hex',
    'plots':'count','plotSize':'tile','setback':'hex pitch','gap':'tile gap',
    'windows':'count','openings':'count','damage':'count','doorFaces':'fraction',
    'faceAccess':'fraction','markers':'count','powered':'count',
    'publicRun':'step','workRun':'step','deliveryRun':'step','privateRun':'step',
    'roadShare':'fraction','naturalDensity':'per 100 core','natureGap':'hex pitch',
    'clear4':'fraction','sameSoil':'fraction'
}


def terrain(floor,bank,mask,objects):
    core=mask['core']
    tiles=np.unique(n.TILE[core])
    families={i:n.family(bank.tiles[floor['tiles'][i]&4095]) for i in tiles if i<10000}
    pairs=[families[t]==families[t+k] for t in families for k in (1,100)
           if (k==100 or t%100<99) and t+k in families]
    naturals=[h for h,role in objects if core[h] and role in n.NATURE]
    pins=list(set(naturals))
    gaps=[]
    clear=core.sum()
    if pins:
        tree=cKDTree(n.XY[pins])
        clear=np.count_nonzero(tree.query(n.XY[core])[0]>4.01)
        if len(pins)>1:
            gaps=tree.query(n.XY[pins],2)[0][:,1]
    return dict(naturalDensity=fraction(len(naturals)*100,core.sum()),
                natureGap=median(gaps),clear4=fraction(clear,core.sum()),
                sameSoil=fraction(sum(pairs),len(pairs)))


class Layer:
    def __init__(self,db,corpus,ref,floor):
        self.db=db
        self.a=corpus
        self.ref=ref
        self.floor=floor
        self.obs=[o for o in floor['objects'] if 0<=o['hex']<40000]
        self.m=corpus.masks(ref,floor)
        rings=self.m
        self.ground=rings['inside'] & ~rings['void'] & ~rings['water'] & ~rings['exit']
        self.data={}
        self.surfaces=np.array([corpus.bank.tiles[t&4095] for t in floor['tiles']])
        self.road=np.array([s.startswith('road') for s in self.surfaces])
        self.curb=np.array([s.startswith('curb') for s in self.surfaces])
        self.street=n.tilemask(self.road|self.curb)
        self.runs=[]
        self.traits=[]
        self.labels={}
        self.fixtures=[]
        self.doors=set()
        self.status=Counter()
        self.lights=[]
        self.targets=defaultdict(list)
        self.pins=defaultdict(list)
        self.paths={}
        self.scan()
        self.structure()
        self.approach()
        self.streets()

    def add(self,table,*args):
        values=(self.ref,*args)
        self.db.execute('INSERT INTO '+table+' VALUES('+','.join(['?']*len(values))+')',
                        [int(v) if isinstance(v,(np.integer,np.bool_)) else v for v in values])

    def scan(self):
        opaque=set()
        solid=set()
        bands=defaultdict(set)
        placed=set()
        self.natural=[]
        for o in self.obs:
            pid,h,s,flags,stem=o['pid'],o['hex'],o['sub'],o['flags'],o['frameName']
            kind=pid>>24
            hidden=bool(flags&1)
            if 0x5000010<=pid<=0x5000017:
                bands[tuple(o['detail'])].add(h)
            if o['binding'] is not None or kind==1 or o['saved']>=0:
                self.add('sites',o['at'],h,kind,pid,o['sid'],o['saved'],o['binding'],int(hidden))
            if o['light'][1]>0 or flags&0x20 or pid in (0x200008d,*range(0x2000123,0x200012a)):
                enabled=bool(flags&0x20) and not hidden and o['light'][1]>0
                self.add('light',o['at'],h,pid,stem,*o['light'],int(enabled),int(bool(flags&16)))
                if enabled:
                    self.lights.append(h)
                    self.status['powered']+=1
                    self.status['markers']+=int(pid==0x200008d)
            if hidden or kind not in (0,1,2,3):
                continue
            if (o['fid']>>24)&15 in (2,3) and not flags&0x20000000:
                opaque.add(h)
            if kind==1:
                placed.add(h)
                continue
            try:
                label=self.a.archive.description(pid)[0].lower()
            except (IndexError,KeyError,ValueError):
                label=''
            role=exposure_bin(label,stem,kind,s)
            if role=='door':
                self.doors.add(h)
            elif n.is_solid(o):
                solid.add(h)
                if flags&2048:
                    solid.update(CELL[h])
            if kind==2:
                self.natural.append((h,n.role(stem,label,s)))
            if kind==0 or not stem.startswith('block'):
                placed.add(h)
            if role:
                self.pins[h].append(role)
                self.traits.append((h,role,o))
                self.status[role]+=1
                if role in FURNISHING:
                    self.fixtures.append((h,role,o))
        self.bands=bands
        self.opaque=n.vector(opaque|self.doors)
        self.occupied=n.vector(placed|solid)
        self.open=self.ground&~n.vector(solid)
        self.closed=self.open&~n.vector(self.doors)
        self.labs,self.count=region(self.closed)
        self.sizes=np.bincount(self.labs)
        cov=self.a.coverage[self.ref]
        start=int(cov['entry'])
        indices=np.flatnonzero(self.open)
        self.seed=int(indices[np.argmin(np.linalg.norm(n.XY[indices]-n.XY[start],axis=1))]) if len(indices) else None
        self.tree=search(self.open,[] if self.seed is None else [self.seed])
        self.access=n.vector(self.tree)
        self.data.update(markers=self.status['markers'],powered=self.status['powered'])
        for (code,landing,z,face),s in sorted(bands.items()):
            for run in components(s):
                dest=self.a.names.get(code)
                kind='special' if code<0 else 'missing' if dest not in self.a.paths else 'listed'
                self.runs.append(run)
                scroll=nearest(run,self.m['scroll'])
                self.add('bands',len(self.runs),code,dest,z,face,kind,landing,len(run),
                         int(self.street[run].sum()),median(scroll),serial(run))
        self.data['band']=median([len(a) for a in self.runs])

    @cached_property
    def roofs(self):
        cells=np.array([(i>>16)&4095>1 for i in self.floor['tiles']])
        labs,size=nd.label(cells.reshape(100,100))
        return labs.reshape(-1),int(size)

    def structure(self):
        roof,groupCount=self.roofs
        canopy=roof[PAIRED]
        self.cover=canopy
        jobs=defaultdict(Counter)
        stops=defaultdict(set)
        for h,kind,o in self.traits:
            jobs[canopy[h]][kind]+=1
            if kind=='door':
                sides=defaultdict(list)
                for i in CELL[h]:
                    if self.closed[i]:
                        sides[int(self.labs[i])].append(i)
                candidate=bool(self.open[h] and len(sides)==2)
                self.add('doors',h,o['frameName'],int(o['detail'][0]&1),o['binding'],canopy[h],
                         int(self.access[h]),len(sides),int(candidate),serial(sides))
                self.status['faces']+=int(candidate)
                for i in sides:
                    stops[i].add(h)
            if kind in UPRIGHTS:
                self.add('verticals',h,kind,o['frameName'],o['binding'],canopy[h],
                         sum(self.access[i] for i in CELL[h]),serial(o['detail']))
        self.plotset=[]
        for group in range(1,groupCount+1):
            place=np.flatnonzero(roof==group)
            u,v=n.UV[place].T
            self.plotset.append((group,place,[min(u),min(v),max(u),max(v)]))
        areas=[]
        setbacks=[]
        gaps=[]
        for group,place,(l,t,r,b) in self.plotset:
            gap=min((math.hypot(max(0,x-r-1,l-u-1),max(0,y-b-1,t-v-1))
                     for j,_,(x,y,u,v) in self.plotset if group!=j),default=None)
            # Six-neighbour, pair-cell backing and drawn tile indices stay separate.
            here=canopy==group
            distance=nearest(here,self.street&self.m['reachable'])
            setback=number(np.min(distance)) if len(distance) else None
            pieces=Counter(map(int,self.labs[here&self.closed]))
            areas.append(len(place))
            setbacks.append(setback)
            gaps.append(gap)
            self.add('plots',group,l,t,r,b,len(place),len(pieces),number(gap),setback,serial(jobs[group]))
        self.data.update(gap=median(gaps),setback=median(setbacks),plots=groupCount,plotSize=median(areas),
                         windows=self.status['window'],openings=self.status['opening'],damage=self.status['damage'],
                         doorFaces=fraction(self.status['faces'],self.status['door']))
        contents=defaultdict(Counter)
        for h,kind,o in self.fixtures:
            faces=[i for i in CELL[h] if self.closed[i]]
            inReach=[i for i in faces if self.access[i]]
            self.add('faces',o['at'],h,kind,o['frameName'],canopy[h],int(n.is_solid(o)),
                     self.m['blocked'][h],o['pid']>>24,
                     len(faces),len(inReach),serial(inReach))
            self.status['accessible']+=int(bool(inReach))
            # Split votes across a component boundary, never multiply one fitting.
            if faces:
                owner=Counter(int(self.labs[i]) for i in faces).most_common(1)[0][0]
                contents[owner][kind]+=1
            for role,kinds in ROLES.items():
                if kind in kinds:
                    self.targets[role].append((h,inReach))
        self.data['faceAccess']=fraction(self.status['accessible'],len(self.fixtures))
        covered=np.bincount(self.labs[canopy>0],minlength=self.count+1)
        for i in range(1,self.count+1):
            if not (covered[i] or stops[i] or contents[i]):
                continue
            self.add('rooms',i,self.sizes[i],covered[i],len(stops[i]),serial(contents[i]))

    def approach(self):
        # One median-distance exemplar per purpose. Missing or unreachable stays explicit.
        order={h:j for j,h in enumerate(self.tree)}
        for role in ROLES:
            links=[]
            for h,access in self.targets[role]:
                if access:
                    p=path(self.tree,min(access,key=order.get))
                    links.append((len(p)-1,h,p))
            links.sort()
            length=h=turns=None
            p=[]
            if links:
                length,h,p=links[(len(links)-1)//2]
                turns=bends(p)
                self.paths[role]=p
            self.data[role+'Run']=length
            self.add('routes',role,len(self.targets[role]),len(links),self.seed,h,length,turns,
                     len(set(p)&self.doors),serial(p))

    def streets(self):
        outdoor=self.m['reachable']
        core=self.m['core']
        lanes=self.street & outdoor
        rays=sight(self.ground & ~self.opaque, outdoor)
        deep=nd.binary_erosion(n.grid(outdoor), n.HEX, iterations=3)[n.RC]
        span=corridor(lanes)
        self.paths['span']=span
        # Coarse junction count from the crossings of long orthogonal runs.
        mat=self.road.reshape(100,100)
        north=nd.binary_opening(mat,structure=np.ones((9,1)))
        east=nd.binary_opening(mat,structure=np.ones((1,9)))
        junctions=nd.label(north & east)[1]
        self.data.update(core=int(core.sum()),open3=fraction(deep.sum(),outdoor.sum()),
                         unoccupied=fraction((outdoor&~self.occupied).sum(),outdoor.sum()),
                         sightMedian=median(rays.ravel()),fullSight=fraction((rays==12).sum(),rays.size),
                         roadHex=int(lanes.sum()),roadShare=fraction(lanes.sum(),outdoor.sum()),
                         laneWidth=median(stroke_width(self.road)),span=len(span)-1 if span else None,
                         turns=bends(span) if span else None,junctions=junctions)
        self.data.update(terrain(self.floor,self.a.bank,self.m,self.natural))
        self.add('spans',len(span),serial(span),int(outdoor.sum()),int(deep.sum()),self.seed,
                 len(self.tree),int(self.closed.sum()),int(self.open.sum()))
        self.add('samples',*map(self.data.get,MEASURES))


def measure(db, corpus):
    """Store supplementary evidence, keeping every unknown as SQL NULL."""
    db.executescript("""
    CREATE TABLE sites(ref, offset, h, kind, pid, sid, saved, script, hidden);
    CREATE TABLE light(ref, offset, h, pid, frame, radius, power, enabled, noBlock);
    CREATE TABLE bands(ref, bandID, code, dest, z, facing, kind, landing, cells, roadway, scroll, run);
    CREATE TABLE doors(ref, h, art, opened, script, roof, reachable, sides, separated, faces);
    CREATE TABLE verticals(ref, h, kind, art, script, roof, approaches, stored);
    CREATE TABLE plots(ref, groupID, l, t, r, b, area, components, gap, setback, clues);
    CREATE TABLE faces(ref, offset, h, kind, art, roof, solid, occupied, category, clear, accessible, approaches);
    CREATE TABLE rooms(ref, component, cells, underRoof, doors, clues);
    CREATE TABLE routes(ref, role, clues, accessible, start, goal, steps, bends, doors, run);
    CREATE TABLE spans(ref, cells, run, outdoor, deep, seed, accessible, closed, opened);
    CREATE INDEX band_target ON bands(dest,z);
    CREATE INDEX plot_site ON plots(ref);
    CREATE INDEX face_site ON faces(ref,kind);
    CREATE INDEX actor_site ON sites(ref,h);
    CREATE TABLE units(metric PRIMARY KEY, unit);
    CREATE VIEW script_sites AS
      SELECT s.*,x.name,x.tags FROM sites s LEFT JOIN scripts x ON x.num=s.script;
    CREATE VIEW operator_candidates AS
      SELECT * FROM script_sites WHERE kind=1 AND hidden=0 AND
        (json_extract(tags,'$.barter') OR json_extract(tags,'$.heal') OR
          (json_extract(tags,'$.hour') AND
           (json_extract(tags,'$.walk') OR json_extract(tags,'$.walkToTile'))));
    """)
    db.execute('CREATE TABLE samples(ref PRIMARY KEY,'+','.join(MEASURES)+')')
    db.executemany('INSERT INTO units VALUES(?,?)',MEASURES.items())
    for k in corpus.paths:
        for z,floor in corpus.page(k)['floors'].items():
            Layer(db,corpus,f'{k}.{z}',floor)
    targets={r[0]:r[1] for r in db.execute('SELECT ref,site FROM layers')}
    runs=defaultdict(list)
    for ref,dest,z,run in db.execute('SELECT ref,dest,z,run FROM bands'):
        runs[ref,dest,z].extend(json.loads(run))
    gaps=defaultdict(list)
    db.execute('ALTER TABLE bands ADD COLUMN reverseDistance')
    for ref,idx,dest,z,h in db.execute('SELECT ref,bandID,dest,z,landing FROM bands').fetchall():
        reverse=runs.get((f'{dest}.{z}',targets[ref],int(ref.split('.')[1])))
        if reverse and 0<=h<40000:
            gap=min(dist(h,i) for i in reverse)
            gaps[ref].append(gap)
            db.execute('UPDATE bands SET reverseDistance=? WHERE ref=? AND bandID=?',(gap,ref,idx))
    for ref,data in gaps.items():
        db.execute('UPDATE samples SET arrivalGap=? WHERE ref=?',(median(data),ref))
