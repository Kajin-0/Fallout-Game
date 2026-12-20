"""Independently project the lower-body bone owners and check encoded tint runs.
Use the same source rectangles for the pre-change bank and current bank.
"""
from masks import *
import pickle

def decode(data,shape):
 at=6
 for i in range(3):
  count=struct.unpack_from('<H',data,at)[0]
  at+=2
  if i==2:
   result=np.zeros(shape,bool)
   for x,y,n in struct.iter_unpack('<HHH',data[at:at+count*6]):result[y,x:x+n]=1
   return result
  at+=count*6

def audit(old):
 index=json.loads(Path(old).read_text().splitlines()[2].split('=',1)[1][:-1])['Metal']
 raw=zlib.decompress(base64.b64decode(json.loads(Path(old).read_text().splitlines()[3].split('=',1)[1][:-1])))
 current=pickle.loads((O/'Metal-spans.bin').read_bytes())
 rig=Rig('Metal')
 owner=rig.w[rig.faces].mean(1).argmax(1)
 regions=np.where((owner>=12)|(owner==0),8,0).astype('i')
 groups={};samples=[]
 subset=['0','1','5','11','16','free/Run:1','free/Run:5','huntingRifle/Run:3',
         '112','115','124','127','204','400','404','pistol/Idle:5','pistol/High:3',
         'huntingRifle/Fire:1','huntingRifle/FireHigh:1','spear/Thrust:3','body/Forward:3',
         'body/Back:3','body/Prone:0','body/Supine:0','body/Chunk:14','body/RiseChest:5']
 for key,m,meta,ppm,rows in frames('Metal'):
  group=('idle' if key=='0' else 'walk' if key.isdigit() and int(key)<100 or '/Walk:' in key
         else 'run' if '/Run:' in key else 'floor' if key.startswith('body/') else 'other actions')
  stats=groups.setdefault(group,dict(cells=0,protected=0,before=0,after=0,beforeCells=0,afterCells=0))
  for d,(a,center,_,part) in enumerate(project(rig,key,m,meta,ppm,rows,regions)):
   lower=(part==8)&(a[:,:,3]>=100)
   stats['cells']+=1;stats['protected']+=int(lower.sum())
   for version,data in [('before',memoryview(raw)[index[key][2*d+1]:]),('after',current[key][d])]:
    count=int((lower&decode(data,lower.shape)).sum())
    stats[version]+=count;stats[version+'Cells']+=int(count>0)
   if key in subset:
    # Store runs in row-major order for browser comparison at native source scale.
    runs=np.flatnonzero(np.diff(np.r_[False,lower.ravel(),False])).tolist()
    samples.append([int(key) if key.isdigit() else key,d,lower.shape[1],lower.shape[0],runs])
 (O/'lower.json').write_text(json.dumps(samples))
 (F/'regions.json').write_text(json.dumps(groups,indent=2))
 print(len(samples),groups)
 assert len(samples)==len(subset)*6 and all(t['after']==0 for t in groups.values())
if __name__=='__main__':audit(sys.argv[1])
