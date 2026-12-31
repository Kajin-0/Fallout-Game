"""Install the reviewed actor on an independent private M01 stage."""
import json, hashlib, sys, os, tempfile, subprocess
from pathlib import Path
repo=Path(__file__).resolve().parents[4]
sys.path.insert(0,str(repo/'servants/tools'))
from stage_guard import writable
def sha(b):return hashlib.sha256(b).hexdigest()
def main(stage,results):
 stage=Path(stage).resolve()
 if stage.is_relative_to(repo):raise ValueError('Use a private disposable stage')
 writable(stage)
 subprocess.run(['./WorldMapper','--verify'],cwd=stage,check=True)
 root='servants/mapper/'
 cast=root+'restored.mjs'
 runtime=root+'runtime.js'
 art='servants/art/restored/'
 original='servants/art/originals/RoadLocal.json'
 index=stage/'SHA256SUMS'
 sums={l[66:]:l[:64]for l in index.read_text().splitlines()}
 def read(path):
  b=(stage/path).read_bytes()
  if sha(b)!=sums[path]:raise ValueError(path)
  return b
 old=read(cast).decode()
 data=old.split('const installed = ',1)[1].splitlines()[0]
 banks=json.loads(data)
 marker='/* private restored clips */ null'
 # Both the unpatched A08 layout and a repeated installation are supported.
 code=(repo/cast).read_text()
 launch=(repo/runtime).read_text()
 def base(name):
  return subprocess.check_output(['git','show','e3192be4009b84348b74cce33e19efe8c3e34f2f:'+name],cwd=repo).decode()
 if old not in (code.replace(marker,data),base(cast).replace(marker,data)):
  raise ValueError('Unknown packed cast revision')
 if read(runtime).decode() not in (launch,base(runtime)):
  raise ValueError('Unknown campaign loader')
 src=json.loads(read(original))
 assert src['id']==106 and src['order']=='NE E SE SW W NW'.split()
 payload={runtime:launch.encode()}
 reg=json.loads((results/'bank.json').read_text())
 assert set(reg)=={'Idle','Walk','Punch','Hit'}
 from PIL import Image
 from io import BytesIO
 rows=[]
 for name,(id_,n,ms) in {'Idle':(0,10,1900),'Walk':(1,12,460),'Punch':(5,12,760),'Hit':(3,5,280)}.items():
  row=reg[name]
  assert row['page']=='106-'+name+'.webp'
  assert src['groups']['Body']['clips'][name][:3]==[id_,n,5 if name=='Punch' else None]
  times=row.pop('ms')
  assert times[0]==0 and times[-1]==ms and all(x<y for x,y in zip(times,times[1:]))
  # Clock coordinates are expressed in original strip keys. Punch reaches
  # native key 5 at the damage tick, even with a shortened windup.
  def phase(t):
   if name=='Punch':return 5*t/260 if t<=260 else 5+7*(t-260)/500
   return t*n/ms
  raw=(results/row['page']).read_bytes()
  im=Image.open(BytesIO(raw))
  im.load()
  assert im.mode=='RGBA' and im.size==(row['width'],row['height'])
  assert len(row['frames'])==6
  for line in row['frames']:
   assert len(line)==len(times)
   for x,y,w,h,u,v in line:
    assert min(x,y,w,h)>=2 and x+w+2<=im.width and y+h+2<=im.height
    assert im.crop((x-2,y-2,x+w+2,y+h+2)).getbbox()==(2,2,w+2,h+2)
  file=f"106-{name}-{sha(raw)[:16]}.webp"
  row.update(page=file,sid=106,group='Body',name=name,block=id_,keys=n,times=list(map(phase,times)))
  rows.append(row)
  payload[art+file]=raw
 if banks.get('RoadLocal',rows)!=rows:raise ValueError('Another release already owns 106')
 banks['RoadLocal']=rows
 payload[cast]=code.replace(marker,json.dumps(banks,separators=(',',':'))).encode()
 for name,data in payload.items():
  if name.startswith(art) and (stage/name).exists() and read(name)!=data:raise ValueError(name)
  sums[name]=sha(data)
 payload['SHA256SUMS']=''.join(f'{h}  {n}\n' for n,h in sorted(sums.items())).encode()
 for name,data in payload.items():
  path=writable(stage/name)
  if path.is_file() and path.read_bytes()==data:continue
  if path.is_symlink() or path.parent!=path.parent.resolve():raise ValueError(path)
  with tempfile.NamedTemporaryFile(dir=path.parent,delete=False)as f:f.write(data)
  os.replace(f.name,path)
 subprocess.run(['./WorldMapper','--verify'],cwd=stage,check=True)
 print('106 loaded',len(rows),'pages',sha(index.read_bytes()))
if __name__=='__main__':main(Path(sys.argv[1]),Path(sys.argv[2]))
