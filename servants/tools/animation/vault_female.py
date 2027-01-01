"""Install verified VF02 pages in the production claimant bank.

No discovery by glob or action-name similarity. A trusted private ledger
identifies the approved recovery, including its two surfaces and solver.
The renderer supplies one evidence row per pose and six paired layer crops.
"""
from hashlib import sha256
import csv
from PIL import Image

DIRECTIONS = 'NE E SE SW W NW'.split()
KEYS = dict(Survey=(0,18), Walk=(1,8), Pickup=(3,9), Use=(4,12),
            Dodge=(5,8), Hit1=(6,5), Hit2=(7,6), Punch=(8,9), Kick=(9,16),
            Throw=(10,11), Run=(11,10))
STANDARD = 'vf01-p06-r05'


def digest(data):
    return sha256(data).hexdigest()


def require(ok, context):
    if not ok:
        raise ValueError(context)


def source(root, trusted_digest):
    ledger = (root/'RECOVERY.sha256').read_bytes()
    require(digest(ledger) == trusted_digest, 'Unexpected recovery')
    pins = {line[66:]:line[:64] for line in ledger.decode().splitlines()}
    for key in ['shell5.py', 'bake5.py', 'private/bodyC5.npz', 'private/bobC5.npz',
                'private/VaultFemale-R05.glb', 'plates.so', 'reports/views-672.csv']:
        require(digest((root/key).read_bytes()) == pins[key], key)
    with (root/'reports/views-672.csv').open() as f:
        control = list(csv.DictReader(f))
    lookup = {(r['action'], int(r['key'])-1, r['view']):r for r in control}
    expected = {(name,k,d) for name,(_,n) in KEYS.items()
                for k in range(n) for d in DIRECTIONS}
    require(len(control) == len(lookup) and set(lookup) == expected, 'Control coverage')
    return lookup


def match(control, name, k, proof):
    for j,d in enumerate(DIRECTIONS):
        row = control[name,k,d]
        require((proof['pose'], proof['surface'], proof['control'][j]) ==
                (row['pose_sha256'], row['r05'], int(row['r05_pixels'])), (name,k,d))


def decode(root, record):
    a = record['atlas']
    path = root/a['file']
    require(path.parent == root and path.name == a['file'], 'Invalid page name')
    require(digest(path.read_bytes()) == a['sha256'], 'Stale page')
    im = Image.open(path).convert('RGBA')
    require(list(im.size) == a['size'], 'Page geometry')
    for k,(frames,proof) in enumerate(zip(record['frames'],record['proof'],strict=True)):
        require(len(frames) == len(proof['pixels']) == 6, 'Missing heading')
        for d,(layers,pixels) in enumerate(zip(frames,proof['pixels'])):
            for rect,sha,rate in zip(layers,pixels,(153,76.5),strict=True):
                x,y,w,h,ox,oy,p = rect
                require(p == rate and x>=0 and y>=0 and x+w<=im.width and y+h<=im.height
                        and min(w,h)>0, (k,d,rect))
                require(digest(im.crop((x,y,x+w,y+h)).tobytes()) == sha, (k,d,sha))
    return path


def attach(bank, record, root, control):
    key = record['key']
    old = bank[key]
    name = key.removeprefix('free/')
    block,count = KEYS[name]
    require(key == 'free/'+name and old['source'] == [133,block]
            and len(record['proof']) == len(old['frames']) == count
            and old['order'] == list(range(count)), key)
    for i,proof in enumerate(record['proof']):
        match(control,name,i,proof)
    path = decode(root,record)
    atlas = record['atlas']
    dst = 'art/takes/VaultFemale/issue-vf02-'+name.lower()+'-'+atlas['sha256'][:16]+'.webp'
    take = dict(old, src=dst, frames=record['frames'], size=atlas['size'],
                standard=STANDARD, sha256=atlas['sha256'])
    if name == 'Survey':
        idle = bank['free/Idle']
        require(take['frames'][0] == take['frames'][-1] and take['ms'] == [115]*18
                and idle['source'] == [133,0] and idle['order'] == [0], 'Rest/gesture')
        bank['free/Idle'] = dict(idle,src=dst,size=take['size'],frames=take['frames'][:1],
                                 standard=STANDARD,sha256=atlas['sha256'])
    bank[key] = take
    return dst,path


def solve(rig, matrices):
    """Evaluate a new production pose using the private, initialized R05 stack."""
    previous = rig.job
    isolation = previous.stage3
    original = isolation.body(matrices)
    neutral = original
    if isolation.intensity(matrices) or previous.power(matrices):
        neutral = isolation.body(isolation.control(matrices))
    jacket = isolation.model.apply(matrices, original, neutral)
    carrier = previous.model4.solve(matrices, jacket, neutral)
    full = rig.model.solve(matrices, carrier)
    require(0 < rig.model.n < len(full), 'Expected independent body and hair')
    return full


def authored(old, record, root, references, poses):
    """Check exposure count, provenance, registration and every decoded layer."""
    key = record['key']
    sheet, block = old['source']
    require(sheet == 133 and old.get('unfinished') and not key.startswith('free/'), key)
    require(references['block'] == block and references['keys'] == [key], 'Wrong original')
    count = len(old['frames'])
    require(count == references['dat'] == references['sheet'] == len(poses)
            and len(references['headers']) == 6, key)
    for header in references['headers']:
        require(header['count'] == count and 0 <= header['event'] < count, key)
    for pose,row in zip(poses, record['proof'], strict=True):
        require(row['pose'] == digest(pose.tobytes()), 'Pose mismatch')
        require(len({row['surface'],row['body'],row['hair']}) == 3, 'Missing separate surfaces')
        require(row.get('prop_floor',0) >= -.001 and abs(row['floor']) <= .001 or
                key in ('body/Back','body/Forward') and row['floor'] >= -.001, 'Floor contact')
    path = decode(root,record)
    atlas = record['atlas']
    src = 'art/takes/VaultFemale/issue-vf02-'+key.replace('/','-')+'-'+atlas['sha256'][:16]+'.webp'
    page = dict(old,src=src,size=atlas['size'],frames=record['frames'],views=6,
                standard=STANDARD,sha256=atlas['sha256'],unfinished=False)
    if key.endswith('/Idle'):
        rates = {h['fps'] for h in references['headers']}
        require(len(rates)==1 and min(rates)>0, 'Missing gesture clock')
        page['gesture'] = dict(name=key,ms=[1000/min(rates)]*count)
    return page,path


def refinement(previous, record, pages, baseline, replay, references, stride=None):
    """Register a verified pose-only revision. Never fall back to a different rig."""
    key = record['key']
    name = key.removeprefix('free/')
    require(key == 'free/'+name and name in ('Run', 'Kick', 'Throw', 'Hit1', 'Hit2',
                                             'Dodge', 'Use', 'Pickup'), 'Protected take')
    return _register(previous, record, pages, baseline, replay, references, stride, 'vf03')


def revise_motion(previous, record, pages, baseline, replay, references):
    """Replace one deployed sheet-133 take without changing the player clock or contacts."""
    clocks = {'free/Walk': (10, 0), 'free/Run': (22, 0),
              'free/Throw': (10, 4), 'free/Kick': (10, 6)}
    key = record['key']
    require(key in clocks, 'Protected take')
    require(all((h['fps'], h['event']) == clocks[key] for h in references['headers']),
            'Unexpected clock')
    if key == 'free/Kick':
        require(previous.get('contact') == 6, 'Unexpected strike')
    if key == 'free/Run':
        stride = previous.get('stride')
        require(stride and [i for i, p in enumerate(stride[1]) if p is None] == [3, 8],
                'Unexpected flight')
    for i, row in enumerate(record['proof']):
        if key == 'free/Run' and i in (3, 8):
            require(row['floor'] > 0, 'Flight')
        else:
            require(abs(row['floor']) <= .001, 'Ground')
    require(previous.get('sha256') != record['atlas']['sha256'], 'Unchanged page')
    return _register(previous, record, pages, baseline, replay, references,
                     previous.get('stride'), 'vf03-r01')


def _register(previous, record, pages, baseline, replay, references, stride, revision):
    key = record['key']
    name = key.removeprefix('free/')
    block, count = KEYS[name]
    require(previous.get('standard') == STANDARD and previous.get('source') == [133, block]
            and previous.get('sha256') == baseline['atlas']['sha256']
            and previous['frames'] == baseline['frames'] and baseline['key'] == key
            and previous['order'] == list(range(count)), 'Unexpected baseline')
    headers = references['headers']
    require(references['block'] == block and references['keys'] == [key]
            and len(headers) == len(DIRECTIONS)
            and all(h['count'] == count and h['fps'] == headers[0]['fps']
                    and h['event'] == headers[0]['event'] for h in headers), 'Reference mismatch')
    require(len(record['frames']) == len(replay) == len(previous['frames']) == count, key)
    for i, (proof, verified) in enumerate(zip(record['proof'], replay, strict=True)):
        for field in ('pose', 'body', 'hair', 'surface'):
            require(proof[field] == verified[field] and len(proof[field]) == 64, (i, field))
        require(len({proof['body'], proof['hair'], proof['surface']}) == 3, 'Missing surface')
        require(abs(proof['floor']) <= .001 or name == 'Run' and proof['floor'] > 0, 'Floor')
    path = decode(pages, record)
    atlas = record['atlas']
    src = 'art/takes/VaultFemale/issue-'+revision+'-'+name.lower()+'-'+atlas['sha256'][:16]+'.webp'
    take = dict(previous, src=src, frames=record['frames'], size=atlas['size'], sha256=atlas['sha256'])
    if name == 'Kick':
        require(headers[0]['event'] == 6 and headers[0]['fps'] == 10, 'Unexpected strike')
        take['contact'] = headers[0]['event']
    if name == 'Run':
        require(headers[0]['fps'] == 22 and stride and len(stride[1]) == count
                and stride[0] > 0 and any(stride[1]), 'Missing stride')
        take['stride'] = stride
    return take, path
