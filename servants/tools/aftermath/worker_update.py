"""Append only body coverage for selected native Peasant poses."""
import base64
import hashlib
import json
import re
import struct
import zlib

CLIPS={'body/Back':10,'body/Forward':6,'body/RiseChest':11,'body/RiseBack':17,
       'body/Chest':19,'body/Pool':1,'body/Supine':1,'body/Prone':1,'free/Run':20}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def decode(s):
    return zlib.decompress(base64.b64decode(s,validate=True))


def fields(s):
    return {k:json.loads(v) for k,v in re.findall(r'^const (\w+)=(.+);$',s,re.M)}


def append(before,dest,proof,frames):
    entry=json.loads(proof.read_bytes())
    if digest(before)!=entry['issued'] or digest(frames)!=entry['frames']:
        raise ValueError('Source revision changed')
    if dest.exists() or dest.is_symlink():
        raise ValueError('Require a fresh installation')
    original=before.read_text()
    base=fields(original)
    catalog=base['identityIndex']
    stream=decode(base['identitySpans'])
    extension=decode(entry['stream'])
    expected={k+':'+str(i) for k,n in CLIPS.items() for i in range(n)}
    if set(entry['index'])!=expected or set(catalog['Peasant'])&expected:
        raise ValueError('Unknown or duplicate keys')
    evidence={r['pose']:r for r in entry['evidence']}
    if set(evidence)!=expected:raise ValueError('Missing receipts')
    text=frames.read_text()
    def read(k):return json.JSONDecoder().raw_decode(text.split('const '+k+'=',1)[1])[0]['Peasant']
    tables=[read('humanFrames'),read('runCells')]
    last=0
    for pose,pairs in entry['index'].items():
        meta=evidence[pose]
        if max(v/limit for v,limit in [(meta['rotation'],5e-6),(meta['local'],1e-8),
                                       (meta['raster'],1e-5)])>1:
            raise ValueError('Unverified pose '+pose)
        if len(pairs)!=12 or pairs[::2]!=catalog['Jacket'][pose][::2]:
            raise ValueError('Incorrect view set '+pose)
        key,index=pose.split(':')
        cells=(tables[1]['free'] if key=='free/Run' else tables[0][key])[int(index)]
        for d,at in enumerate(pairs[1::2]):
            if at!=last:raise ValueError('Offset discontinuity')
            w,h=cells[d][3:5]
            x,y,scale=struct.unpack_from('<HHH',extension,at)
            if x>=16*w or y>=16*h or scale!=510:raise ValueError('Bad registration '+pose)
            pairs[2*d+1]+=len(stream)
            last=at+6
            for layer in range(3):
                n=struct.unpack_from('<H',extension,last)[0]
                last+=2
                if layer==0 and n==0:raise ValueError('Unverified coverage')
                for _ in range(n):
                    u,v,count=struct.unpack_from('<HHH',extension,last)
                    if count==0 or u+count>w or v>=h:raise ValueError('Outside plate')
                    last+=6
        catalog['Peasant'][pose]=pairs
    if last!=len(extension):raise ValueError('Unclaimed spans')
    base['identitySpans']=base64.b64encode(zlib.compress(stream+extension,6)).decode()
    result=original
    for name in ('identityIndex','identitySpans'):
        row='const '+name+'='+json.dumps(base[name],separators=(',',':'))+';'
        result,n=re.subn(r'^const '+name+r'=(.+);$',lambda _:row,result,flags=re.M)
        if n!=1:raise ValueError('Non-unique constant '+name)
    restored=fields(result)
    old=fields(original)
    if decode(restored.pop('identitySpans'))!=decode(old.pop('identitySpans'))+extension:
        raise ValueError('Changed original runs')
    for key in expected:del restored['identityIndex']['Peasant'][key]
    if restored!=old:raise ValueError('Changed original record or head')
    with dest.open('x') as f:f.write(result)
    return dict(poses=len(expected),views=6*len(expected),before=digest(before),after=digest(dest),
                evidence=digest(proof),append=len(extension))
