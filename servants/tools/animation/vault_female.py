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
