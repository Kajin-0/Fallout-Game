"""Append to unchanged production tables from the original R21 base.
Run from servants/ after heads.py and bake_deaths.py.
"""
from pathlib import Path
import base64, json, os, shutil, zlib
import numpy as np

out=Path(os.environ['O'])
a=json.loads((out/'atlas.json').read_text())
h=json.loads((out/'heads.json').read_text())
assert h['matrices'].keys()==a['heads'].keys()
assert all(np.allclose(m,a['heads'][k]) for k,m in h['matrices'].items())
assert h['index'].keys()==a['shadow'].keys()==a['skin'].keys()
frames=Path('engine/frames.js')
ident=Path('engine/identity-data.js')
f=frames.read_text()
s=ident.read_text()
assert 'body/Ripped' not in f+s, 'Start with the unextended R21 data tables'
def read(text,key):
    return json.JSONDecoder().raw_decode(text.split('const '+key+'=',1)[1])[0]
def encode(x):
    return json.dumps(x,separators=(',',':'))
def prepend(text,key,entries,layer=''):
    i=text.index('"Vault":{',text.index('const '+key+'='))+len('"Vault":{')
    if layer:
        head='"'+layer+'":{'
        i=text.index(head,i)+len(head)
    return text[:i]+encode(entries)[1:-1]+','+text[i:]
def replace(text,key,value):
    i=text.index('const '+key+'=')+len('const '+key+'=')
    return text[:i]+encode(value)+text[text.index(';',i):]

# Ground and projectile sheets retain their positions relative to the end.
files=read(f,'humanSheets')
paths=['art/human/'+t for t in a['files']]
assert files[-1].endswith('/flight.webp')
f=replace(f,'humanSheets',files[:-2]+paths+files[-2:])
for rows in [*a['shadow'].values(),*[row for take in a['body'].values() for row in take]]:
    assert len(rows)==6
    for r in rows:r[0]=len(files)-2+a['files'].index(r[0])
f=prepend(f,'humanFrames',a['body'])
f=prepend(f,'humanLayers',a['shadow'],'shadows')
assert all(read(f,'humanFrames')['Vault'][k]==v for k,v in a['body'].items())
rect=read(s,'identityRects')
start=len(rect[0])
for old,extra in zip(rect,h['rects']):
    assert len(old)==start and len(extra)==145
    old.extend(extra)
blob=bytearray(zlib.decompress(base64.b64decode(read(s,'identitySpans'))))
indices={}
for key,row in h['index'].items():
    indices[key]=[]
    for pose,record in zip(row,a['skin'][key]):
        indices[key].extend([start+pose,len(blob)])
        blob.extend(base64.b64decode(record))
s=prepend(s,'identityIndex',indices)
s=replace(s,'identityRects',rect)
s=replace(s,'identitySpans',base64.b64encode(zlib.compress(blob,9)).decode())
head='art/identity/Vault-deaths-heads.webp'
s+=f'\nconst terminalHeadStart={start};\nconst terminalHeadPage="{head}";\n'
for target in paths+[head]:
    shutil.copyfile(out/Path(target).name,target)
frames.write_text(f)
ident.write_text(s)
print('Installed',len(indices)*6,'cells. First terminal angle',start)
