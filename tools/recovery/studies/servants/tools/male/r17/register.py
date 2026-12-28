"""Regenerate affected entries only. Projected head angles come from the
matching R16 poses. Preserve the immutable pages for every other actor."""
from pathlib import Path
import sys,os,json,zlib,base64,pickle
from masks import join,O
from run10 import carries,weapons
from classic8 import schedule
base=Path(os.environ['W16'])/'servants/engine'
def compact(x):return json.dumps(x,separators=(',',':'))
def masks(root):
 paths,rects,index,encoded=[json.loads(x.split('=',1)[1][:-1]) for x in (root/'identity-data.js').read_text().splitlines() if x.startswith('const ')]
 raw=zlib.decompress(base64.b64decode(encoded))
 starts=sorted({o for group in index.values() for row in group.values() for o in row[1::2]})
 limits=dict(zip(starts,starts[1:]+[len(raw)]))
 angles={n:{k:r[::2] for k,r in group.items()} for n,group in index.items()}
 data={n:{k:[raw[i:limits[i]] for i in r[1::2]] for k,r in group.items()} for n,group in index.items()}
 return [paths,rects,angles],data
def register(names,trial=False):
 catalog,rows=masks(base)
 for j,a in enumerate(catalog[1]):(O/f'anchors{j}.json').write_text(compact(a))
 angles=catalog[2]
 src=(base/'frames.js').read_text()
 keys=['humanSheets','humanFrames','humanLayers','humanPlants','runSheets','runCells']
 def read(k):return json.JSONDecoder().raw_decode(src.split('const '+k+'=')[1])[0]
 pages,frames,layers,plants,runs,cells=map(read,keys)
 alt=dict(zip(map(str,range(200,213)),map(str,[201,203,207,209,220,*range(212,220)])))
 for name in names:
  samples=[];measure={};touched=set()
  def place(group,bank,prefix):
   for r in group:
    if isinstance(r[0],int):continue # a deduplicated cell
    file=prefix+r[0]
    assert Path(file).is_file(),file
    if file not in bank:bank.append(file)
    r[0]=bank.index(file)
  for item in (['shift','interact','huntingRifle','pistol'] if trial else [*schedule,*weapons,'body',*['run-'+k for k in carries]]):
   table,masks1,counts,regions=pickle.loads((O/(name+'-'+item+'.fit')).read_bytes())
   if item=='gun':
    assert len(counts)==22
    continue
   samples+=regions;measure.update(counts)
   for k,data in masks1.items():
    assert k in rows[name] and len(data)==6
    rows[name][k]=data;touched.add(k)
    angles[name][k]=angles['Vault'][alt.get(k,k)]
   if item in schedule:continue
   for k,take in table.items():
    if item.startswith('run-'):
     for group in take:place(group,runs,'')
     cells[name][k.split('/')[0]]=take
    else:
     for group in take:place(group,pages,'art/human/')
     frames[name][k]=take
  if not trial:
   assert len(touched)==790
   plants[name]=plants['Vault']
   layers[name]=bank=json.loads((O/(name+'-layers.json')).read_text())
   for kind in bank.values():
    for group in kind.values():place(group,pages,'art/human/')
   if name=='Metal':
    assert len(samples)==156
    (O/'lower.json').write_text(compact(samples))
  (O/(name+'-measure.json')).write_text(compact(measure))
  print(name,len(touched),len(samples))
 for name,data in rows.items():(O/(name+'-spans.bin')).write_bytes(pickle.dumps(data))
 (O/'angles.json').write_text(compact(angles))
 join()
 for k,obj in zip(keys,[pages,frames,layers,plants,runs,cells]):
  prefix='const '+k+'='
  s,t=src.split(prefix)
  stop=json.JSONDecoder().raw_decode(t)[1]
  data=compact(obj) if k!='humanFrames' else '{\n'+',\n'.join(json.dumps(a)+':'+compact(b) for a,b in obj.items())+'\n}'
  src=s+prefix+data+t[stop:]
 Path('engine/frames.js').write_text(src)
if __name__=='__main__':register([s for s in sys.argv[1:] if s!='trial'],'trial' in sys.argv)
