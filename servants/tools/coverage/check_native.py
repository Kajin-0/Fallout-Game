"""Byte-compare base and proposed terminal plates and the original appearance data.

Supply the project, previous private release and proposed game roots.
The original game masks precede optional held-object masks in both builds.
Overlay order can vary independently. Compare both to the original.
No generated portrait or re-fit is permitted in these routes.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import zlib


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def constants(path,names):
    text=path.read_text()
    dec=json.JSONDecoder()
    return {name:dec.raw_decode(text,text.index('const '+name+'=')+len(name)+7)[0] for name in names}


def verify(old,new):
    names='identitySources identityRects terminalHeadStart terminalHeadPage identitySpans identityIndex'
    a,b=[constants(root/'engine/identity-data.js',names.split()) for root in (old,new)]
    for name in names.split()[:4]:
        if a[name]!=b[name]:raise ValueError(name)
    x,y=[zlib.decompress(base64.b64decode(o['identitySpans'])) for o in (a,b)]
    if not y.startswith(x):raise ValueError('Lost the original masks')
    for actor,table in a['identityIndex'].items():
        for key,mask in table.items():
            if b['identityIndex'].get(actor,{}).get(key)!=mask:
                raise ValueError(('Original mask changed',actor,key))
    files={'engine/identity.js',*a['identitySources'],a['terminalHeadPage']}
    fa,fb=[constants(root/'engine/frames.js',['humanFrames','humanSheets']) for root in (old,new)]
    plates={}
    for actor in ('Vault','Jacket','Leather','Combat','Metal','Peasant','T51b'):
        for pose,n in [('body/Chunk',22)]+([('body/Explode',19),('body/Ripped',22)] if actor=='Vault' else []):
            source=fa['humanFrames'][actor][pose]
            if source!=fb['humanFrames'][actor][pose] or len(source)!=n:
                raise ValueError((actor,pose))
            styled=actor not in ('Peasant','T51b')
            for i,view in enumerate(source):
                if len(view)!=6:raise ValueError('Incomplete strip')
                for page,*_ in view:
                    if fa['humanSheets'][page]!=fb['humanSheets'][page]:raise ValueError('Redirected page')
                    files.add(fa['humanSheets'][page])
                key=pose+':'+str(i)
                base,now=[t['identityIndex'].get(actor,{}).get(key) for t in (a,b)]
                if base!=now or (styled and len(base)!=12):raise ValueError((actor,key))
            plates[actor+'/'+pose]={'cells':6*n,'styles':'ABCD' if styled else ''}
    result={}
    for f in sorted(files):
        before=digest(old/f)
        if digest(new/f)!=before:raise ValueError(f)
        result[f]=before
    return dict(plates=plates,mask_bytes=len(x),masks=hashlib.sha256(x).hexdigest(),files=result)


if __name__=='__main__':
    arg=argparse.ArgumentParser()
    for name in ('original','accepted','candidate','output'):arg.add_argument(name,type=Path)
    c=arg.parse_args()
    result=verify(c.original,c.candidate)
    if result!=verify(c.original,c.accepted):raise ValueError('Previous release mismatch')
    c.output.write_text(json.dumps(result,indent=2)+'\n')
    print(len(result['files']),'unchanged assets and renderer,',sum(k['cells'] for k in result['plates'].values()),'original views')
