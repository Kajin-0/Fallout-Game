"""Register independently verified cast motions in a private game stage.

Keep the native city sheets in the normal game. The default appearance of
each campaign actor is unchanged. A cast in the practice launcher has full
hand, combat and interaction control, with the same inventory and clocks.
"""
import json
import math
from pathlib import Path

SCRIPTS=('Primitive','LongHair','PrimitiveFemale','VaultFemale','Workwear')
FEMALE={'VaultFemale','PrimitiveFemale','Workwear'}
HELD=('pistol','smg10','huntingRifle','spear','knife','rocketLauncher','heavy','minigun')
EXCLUDE={'body/Climb','body/Flaming','knife/Idle','knife/Slash','knife/Throw','spear/Swing'}
BLUE='c8cb324e1ea2fd3eb254cfc0f3bfe56c80eb710a940b6248264518edfb568735'
CLOTH='cc63d8fe920c8d9440ef211b9b558b253eb86c4da434c9b597eee4c36b3454ff'


def records(here,prior,actor):
    if actor=='VaultFemale':
        # Only the two independent A04 exports belong to this older
        # catalog. The live registry is compiled by issue_overlay.
        base=here/'bakes/independent/VaultFemale'
        return {'free/'+k:base/('free-'+k+'.json') for k in ('Walk','Punch')}
    banks=[]
    if actor in ('VaultFemale','Workwear'):
        banks=[prior/'bakes'/b for b in ('women01','fvrot01','fvnew01','fv01','fv02',
                                         'nativeheat39','residue42','arms01')]
        if actor=='Workwear':
            banks.append(here/'bakes/worker')
    else:
        banks=[here/'bakes'/b for b in ('citydeath','citybase','wardrobe','straight')]
    banks.append(here/'bakes/routes')
    if actor in ('VaultFemale','Workwear'):
        banks.append(here/'bakes/independent')
    banks.append(here/'bakes/phase')
    selected={}
    for directory in banks:
        for path in sorted((directory/actor).glob('*.json')):
            item=json.loads(path.read_bytes())
            key=item.get('key')
            # Old caches may also contain a carried run. Never register it.
            if key and key.endswith('/Run') and key!='free/Run':
                continue
            if key and not item.get('partial'):
                if path.stem!=key.replace('/','-'):
                    raise ValueError('Non-canonical take '+str(path.name))
                selected[key]=path
    return selected


def view(point,elevation):
    # Same side and elevation as camera_city. Offsets from the ground
    # origin in metres, never from the edge of a cropped sprite.
    x,y,z=point
    e=math.radians(elevation)
    out=[]
    for angle in (150,90,30,-30,-90,-150):
        a=math.radians(angle)
        out.append([round(-math.cos(a)*x+math.sin(a)*y,6),
                    round(math.sin(e)*(math.sin(a)*x+math.cos(a)*y)-math.cos(e)*z,6)])
    return out


def register(store,here,prior,city):
    for actor in SCRIPTS:
        native=actor in ('VaultFemale','Workwear')
        skin=city.get(actor,actor)
        source=records(here,prior,actor)
        notes=here/'masters/phase/marks'/(actor+'.json')
        marks=json.loads(notes.read_bytes()) if native and notes.exists() else {}
        if native and not marks:
            continue
        target=store.data.setdefault('cast',{}).setdefault(skin,{})
        for key,path in source.items():
            group,clip=key.split('/')
            if group not in (*HELD,'free','body') or key in EXCLUDE:
                continue
            if key in ('spear/Throw','smg10/Single') and (
                    'spear/Cast' if group=='spear' else 'smg10/Snap') in source:
                continue
            if key=='huntingRifle/Equip' and 'huntingRifle/Draw' in source:
                continue
            if group=='body' and actor!='VaultFemale':
                continue  # reuse city ground and ending registrations
            if group=='body' and clip in ('RiseBack','RiseChest','Prone','Supine'):
                # Player defeat ends at the last exposed cell of a fall.
                # Standing up belongs to NPCs and uses the city banks.
                continue
            if key=='free/Survey' and actor=='Workwear':
                continue  # the current native workwear survey already ships
            data=json.loads(path.read_bytes())
            # The last four run samples belong to the production tail,
            # never to the 20-cell cycle. Keep both shot contact keys.
            full={'free/Run':24,'pistol/High':9,'pistol/Low':7,'pistol/Idle':11}
            if key in full and data.get('sampled')!=list(range(full[key])):
                raise ValueError('Incomplete master exposures '+actor+' '+key)
            if native:
                albedo=data.get('albedo',data.get('verification',{}).get('albedo'))
                if albedo!=(BLUE if actor=='VaultFemale' else CLOTH):
                    raise ValueError('Costume mismatch '+actor+' '+key)
            if not all(c['ppm']==153 and c['shadow']['ppm']==76.5 for r in data['frames'] for c in r):
                raise ValueError('Projection drift '+key)
            if native and group in HELD and key not in marks:
                if path.parent.parent.name=='routes':
                    continue
                raise ValueError('Missing grip witness '+key)
            # The named shot map is the complete planned input list.
            # Body verification, tile bounds, atlas size and hashes are
            # enforced by Install.plate before a source is linked.
            take=store.plate(actor,key,path)
            if group in HELD:
                if native:
                    if marks[key]['receipt']!=store.changes[-1]['receipt']:
                        raise ValueError('Socket registration stale '+key)
                    sockets=marks[key]['sockets']
                else:
                    sockets=[r.get('sockets',{}) for r in data['samples']]
                projected=[]
                for sample,s in zip(data['samples'],sockets,strict=True):
                    p=s.get('muzzle',s.get('tip'))
                    projected.append(view(p,sample.get('tilt',sample.get('elevation',22.5))) if p else None)
                if any(projected) and clip in ('Fire','High','Low','Single','Snap','SnapHigh','FireHigh',
                                               'Launch','Burst','Flame','Cast','Throw','Thrust','Near'):
                    take['point']=projected
            if data.get('sampled'):
                take['order']=data['sampled']
            if key=='free/Survey' and actor in ('Primitive','PrimitiveFemale'):
                # Share the native district idle schedule and its vetoes.
                # The practice selector reads its bank from city, too.
                bank=store.data['city'][skin]
                if clip in bank:
                    raise ValueError('Duplicate city survey')
                bank[clip]=take
                continue
            if key in target:raise ValueError('Duplicate playable action '+key)
            target[key]=take
