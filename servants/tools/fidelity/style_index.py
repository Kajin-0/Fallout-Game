"""Append body-only placement records to an isolated installation.

The existing masks, head WebPs, angle and source rectangles are immutable.
Each lookup binds an existing six-view set with one fixed world density.
This code never renders or edits a face.
"""
import base64
from hashlib import sha256
import json
from pathlib import Path
import struct
import zlib


def fields(text):
    out={}
    for line in text.splitlines():
        if line.startswith('const ') and line.endswith(';'):
            name,payload=line[6:-1].split('=',1)
            out[name]=json.loads(payload)
    return out


def plain(s):
    return json.dumps(s,ensure_ascii=False,separators=(',',':'))


def checksum(file):
    return sha256(Path(file).read_bytes()).hexdigest()


# These are the existing orientation indices for each Vault body key.
# A–D share the same atlas between suits. Reuse just the six references,
# never a body stencil, painted texture, helmet or a different identity.
UNARMED = {'free/Punch': (109, 10), 'free/Kick': (119, 16),
           'free/Dodge': (212, 8), 'free/Hit1': (200, 6), 'free/Hit2': (206, 6)}


def same_gesture(actor, key):
    if actor=='Vault' and key.endswith('/React'):
        return True
    if actor in ('Combat','Metal','Leather','Jacket') and key.endswith('/Reel'):
        return True
    if actor not in ('Combat','Metal','Leather','Jacket') or key not in UNARMED:
        return False
    return actor == 'Combat' or key not in ('free/Kick','free/Dodge')


def gesture_slots(key):
    if key.endswith('/React'):
        # Vault stores the entire front and rear hits. The final pose in
        # each is the equipped guard and keeps its own registered view.
        return (*range(200,205), None, *range(206,211), None)
    if key.endswith('/Reel'):
        # Each impact finishes in its own held idle, not in the extra atlas.
        return (*range(200,205), *range(206,211))
    offset,count=UNARMED[key]
    return tuple(range(offset,offset+count))


def inherited(actor,key):
    # Use the exact source view for native poses. The R10 run in
    # particular has its own heading samples in the accepted bank.
    if actor=='Vault' and key.startswith('@huntingRifle/'):
        if key.split('/',1)[1].split(':',1)[0] not in ('Draw','Dodge','Unequip','React','Lower'):
            return key[1:]
    return None


def checked(before,after):
    """Reject changed existing records, new face views or new source pages."""
    a=fields(before)
    b=fields(after)
    decode=lambda s:zlib.decompress(base64.b64decode(s))
    raw=decode(b.pop('identitySpans'))
    prior=decode(a.pop('identitySpans'))
    i,j=a.pop('identityIndex'),b.pop('identityIndex')
    if a!=b or not raw.startswith(prior) or set(i)!=set(j):raise ValueError('Changed appearance source')
    approved={tuple(row[::2]) for casts in i.values() for row in casts.values()}
    entries=0
    for actor,original in i.items():
        for key,row in original.items():
            if j[actor].get(key)!=row:raise ValueError('Original appearance record differs')
        ppm=191.25 if actor=='Vault' else 127.5
        for key in j[actor].keys()-original.keys():
            r=j[actor][key]
            if not key.startswith('@') or len(r)!=12 or tuple(r[::2]) not in approved:
                raise ValueError('Unregistered appearance angle')
            prior_key=inherited(actor,key)
            if prior_key and r[::2]!=original[prior_key][::2]:raise ValueError('Changed inherited view')
            entry, sample = key[1:].split(':')
            if entry=='smg10/SnapHigh' and r[::2]!=j[actor]['@smg10/Snap:'+sample][::2]:
                raise ValueError('SMG target height changed the registered head view')
            if same_gesture(actor,entry):
                slots=gesture_slots(entry)
                if not 0 <= int(sample) < len(slots):
                    raise ValueError('Invalid gesture sample')
                slot=slots[int(sample)]
                if slot is not None and r[::2]!=i['Vault'][str(slot)][::2]:
                    raise ValueError('Changed approved body orientation')
            if any(v>=a['terminalHeadStart'] for v in r[::2]):raise ValueError('Terminal pose lookup')
            for at in r[1::2]:
                if at<len(prior) or struct.unpack_from('<H',raw,at+4)[0]!=round(4*ppm):
                    raise ValueError('Changed scale or offset')
            entries+=1
    return dict(added_keys=entries,original_records=sum(map(len,i.values())),
                prior_bytes=len(prior),body_bytes=len(raw)-len(prior),
                unchanged=sha256(prior).hexdigest())


def extend(source,output,groups,cache,orientations):
    path='engine/identity-data.js'
    prior=(source/path).read_text()
    catalog=fields(prior)
    data=bytearray(zlib.decompress(base64.b64decode(catalog['identitySpans'])))
    index=catalog['identityIndex']
    old_index=plain(index)
    approved=json.loads(orientations.read_text())
    if any(checksum(source/k)!=v for k,v in approved['frozen'].items()):
        raise ValueError('Approval baseline mismatch')
    angles=checksum(orientations)
    registrations={}
    for actor,group in groups.items():
        registrations[actor]={}
        for key,take in group.items():
            name=key.replace('/','-')+'.json'
            record=cache/actor/name
            info=json.loads(record.read_text())
            plate=(output/take['src']).resolve().with_name(name)
            if (info['key']!=key or info['actor']!=actor or info['views']!=angles or
                    info['plate']!=checksum(plate)):
                raise ValueError('Different pose, source or style calibration')
            addition=zlib.decompress(base64.b64decode(info['data']))
            for i,cells in enumerate(take['frames']):
                pose='@'+key+':'+str(i)
                if pose in index[actor]:raise ValueError('Already registered')
                a=info['index'][pose].copy()
                sample=info['samples'][i]
                if a[::2]!=approved['groups'][sample['group']]['ids'] or sample['local']>1e-8:
                    raise ValueError('Unknown rigid view')
                if len(a)!=12 or len(cells)!=6:raise ValueError('Missing heading')
                for d,frame in enumerate(cells):
                    w,h=frame[0][2:4]
                    at=a[d*2+1]
                    x,y,scale=struct.unpack_from('<HHH',addition,at)
                    if x>=16*w or y>=16*h or scale!=frame[0][6]*4:
                        raise ValueError('Invalid pivot or scale')
                    cursor=at+6
                    for layer in range(3):
                        n=struct.unpack_from('<H',addition,cursor)[0]
                        cursor+=2
                        for u,v,width in struct.iter_unpack('<HHH',memoryview(addition)[cursor:cursor+n*6]):
                            if u+width>w or v>=h or not width:raise ValueError('Bad stencil run')
                        cursor+=n*6
                    if cursor>len(addition):raise ValueError('Truncated stencil')
                    a[d*2+1]+=len(data)
                existing=inherited(actor,pose)
                if existing:
                    old=index[actor][existing]
                    a[::2]=old[::2]
                if same_gesture(actor,key):
                    slots=gesture_slots(key)
                    if (len(take['frames'])!=len(slots) or info.get('numeric')!=slots[0] or
                            info['rotation_error']>5.e-6):
                        raise ValueError('Unverified body orientation or exposure')
                    if slots[i] is not None:
                        a[::2]=index['Vault'][str(slots[i])][::2]
                index[actor][pose]=a
            data.extend(addition)
            registrations[actor][key]=dict(receipt=checksum(record),delta_deg=info['max_rotation'])
            if actor=='Vault' and key.endswith('/React'):
                # The two stationary keys retain their measured residual.
                rest=[i for i,slot in enumerate(gesture_slots(key)) if slot is None]
                residual=max(info['samples'][i]['rotation_deg'] for i in rest)
                registrations[actor][key].update(inherited_views=True,guard=rest,delta_deg=residual)
            elif inherited(actor,'@'+key+':0') or same_gesture(actor,key):
                registrations[actor][key].update(inherited_views=True,delta_deg=0.)
    encoded=base64.b64encode(zlib.compress(data,7)).decode()
    if prior.count(old_index)!=1:raise ValueError('Changed appearance layout')
    after=prior.replace(old_index,plain(index)).replace(catalog['identitySpans'],encoded)
    audit=checked(prior,after)
    dest=output/path
    if dest.exists() or dest.is_symlink():raise FileExistsError(dest)
    with dest.open('x') as f:f.write(after)
    return dict(before=checksum(source/path),after=checksum(dest),actors=registrations,
                calibration=angles,audit=audit,textures=approved['frozen'])
