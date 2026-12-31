"""Reuse the unchanged banks and head catalog, rebinding only Vault."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from motion_registry import active
import json,os,pickle,zlib,base64,runpy
import numpy as np
O=Path(os.environ['O']);F=Path(os.environ['F'])
base=Path(os.environ['W13'])/'servants/engine'
def readrows(s):
 return [json.loads(x.split('=',1)[1][:-1]) for x in s.splitlines() if x.startswith('const ')]
def compact(x):return json.dumps(x,separators=(',',':'))
def masks(path):
 sources,rects,index,encoded=readrows((path/'identity-data.js').read_text())
 index={n:{k:v for k,v in a.items() if active(k)} for n,a in index.items()}
 raw=zlib.decompress(base64.b64decode(encoded))
 starts=sorted({o for group in index.values() for row in group.values() for o in row[1::2]})
 limits=dict(zip(starts,starts[1:]+[len(raw)]))
 angles={n:{k:r[::2] for k,r in group.items()} for n,group in index.items()}
 data={n:{k:[raw[i:limits[i]] for i in r[1::2]] for k,r in group.items()} for n,group in index.items()}
 return [sources,rects,angles],data
def run():
 catalog,rows=masks(base)
 if 'check' in sys.argv:
  new,other=masks(Path('engine'))
  assert catalog==new
  for k in rows:
   if k!='Vault':assert rows[k]==other[k]
  assert rows['Vault'].keys()==other['Vault'].keys()
  print('Identity records checked',[(k,len(v)*6) for k,v in rows.items()])
  print('Vault source masks changed',sum(a!=b for k,row in rows['Vault'].items() for a,b in zip(row,other['Vault'][k])))
  return
 for j,rects in enumerate(catalog[1]):(O/f'anchors{j}.json').write_text(compact(rects))
 (O/'angles.json').write_text(compact(catalog[2]))
 for n,bank in rows.items():
  if n!='Vault':(O/(n+'-spans.bin')).write_bytes(pickle.dumps(bank))
 tag='// R10 run banks'
 path=Path('engine/frames.js')
 from motion_registry import frames
 old=frames((base/'frames.js').read_text())
 files,table,speeds=readrows(old.split(tag)[1])
 markers={};poses={}
 for k in table['Vault']:
  stem=O/('Vault-'+k+'-run')
  obj=json.loads(stem.with_suffix('.json').read_text())
  assert speeds['Vault']==obj['pace']
  for r in obj['frames']:
   for d in r:d[0]=files.index(d[0])
  table['Vault'][k]=obj['frames']
  markers[k]=obj['markers']
  for a,b in np.load(stem.with_suffix('.npz')).items():poses[k+'_'+a]=b
 oldrun=np.load(Path(os.environ['R10'])/'proof/Vault-run.npz')
 print('run max delta',max(abs(poses[k]-oldrun[k]).max() for k in poses))
 assert all(np.allclose(poses[k],oldrun[k],atol=1e-6) for k in poses)
 np.savez_compressed(F/'Vault-run.npz',**poses)
 (F/'Vault-run.json').write_text(compact(markers))
 ref=np.load(O/'prev/Vault-keys.npz');current=np.load(O/'Vault-keys.npz')
 err=max(abs(current[k]-ref[k]).max() for k in ref if '/' in k)
 print('main joint matrix delta',err)
 for k in ref:
  if '/' not in k:continue
  diff=current[k]-ref[k]
  # A new lowest point on the hip changes the floor offset at contact.
  if k=='body/Chest':
   floor=diff[11,0,2,3]
   assert abs(floor)<.005
   diff[11,:,2,3]-=floor
   print('Chest 11 floor',float(floor))
  assert abs(diff).max()<1e-6,k
 runpy.run_path(str(Path(__file__).parents[1]/'index.py'))
 lines=path.read_text().rstrip()+'\n'+tag+'\n'
 for key,val in [('runSheets',files),('runCells',table),('runPace',speeds)]:
  lines+='const '+key+'='+compact(val)+';\n'
 path.write_text(lines)
 assert len(files)==len(list(Path('art/run').glob('*.webp')))
 print('R10 banks',len(files))
if __name__=='__main__':run()
