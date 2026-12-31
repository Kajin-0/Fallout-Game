"""Derive camera transforms and original source-space locations, including old numeric banks."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from motion_registry import active
from sculpts import *
from camera5 import basis
from rig import Rig
R10=Path(os.environ['R10'])/'proof'
art=Path(os.environ['W'])/'servants/art'
out=art/'identity'
names='Vault Jacket Leather Metal Peasant Combat'.split()
def frames(name):
 vault=name=='Vault'
 legacy=np.load(O/(name+'-classic.npz'))
 for stem,key,first in [('shift','01',0),('punch','20',109 if vault else 110),('kick','31',119),('react','33',200),('interact','51',400)]:
  if name=='Peasant' and stem!='shift':continue
  if vault:track=legacy[stem]
  elif stem=='shift':track=np.vstack((legacy['01'],legacy['19' if name=='Peasant' else '11']))
  elif stem=='kick':
   # Build 22 replaced the old 31 action by the retargeted 16-key sweep.
   motion=json.loads((Path(os.environ['A'])/'lastdraw-17/unarmed/proof/solution.json').read_text())['Kick']
   track=np.repeat(legacy['01'],16,axis=0)
   track[:,:,:3,:3]=np.array(motion['R'])@track[:,:,:3,:3]
   track[:,:,:3,3]=motion['p']
  elif stem=='react':track=np.vstack([legacy[k] for k in ['33','34','32']])
  elif stem=='interact':track=np.vstack([legacy[k] for k in ['51','52']])
  else:track=legacy[key]
  path=stem+'-'+name+'.webp'
  w,h=Image.open(art/path).size;w//=len(track);h//=6
  for j,m in enumerate(track):
   ppm=106.25;oy=236.25
   if stem=='shift':ppm=(179 if j and name!='Peasant' else 170)*w/320;oy=326*h/368
   if stem=='interact':
    ppm=127.5;oy=261
    if not vault:
     track=json.loads((Path(os.environ['A'])/'lastdraw-20/proof'/('ground-'+name+'.json')).read_text())
     delta=next(d for idx,f,d in track['Pickup' if j<9 else 'Use'] if idx==j%9+(9 if j>=18 else 0))
     m=m.copy();m[:,2,3]+=delta
   if not vault:
    if stem=='punch':oy=218.75
    if stem=='kick':oy=246.25
    if stem=='react' and j==4:oy=196.875
   kind='wrap' if stem=='punch' and 1<=j<=8 else 'open' if stem=='interact' and 1<(j if j<9 else j-9)<8 else 'rest'
   yield str(first+j),m,dict(hands=[kind]*2),ppm,[[path,j*w,d*h,w,h,w/2,oy] for d in range(6)]
 if name=='Peasant':return
 mats=np.load(O/(name+'-keys.npz'))
 table=json.loads((O/(name+'-table.json')).read_text());moves=json.loads((O/(name+'-motion.json')).read_text())
 density=191.25 if vault else 127.5
 for key,take in table.items():
  if not active(key):continue
  for j,row in enumerate(take):
   yield key+':'+str(j),mats[key][j],moves[key][j],density,[['human/'+r[0],*r[1:7]] for r in row]
 run=np.load(R10/(name+'-run.npz'))
 for k,record in json.loads((R10/(name+'-run.json')).read_text()).items():
  if k!='free':continue
  for j,frame in enumerate(record):
   frame['prop']=None
   yield 'free/Run:'+str(j),run['free_mat'][j],frame,density,runrects(name,k,j)
def runrects(name,k,j):
 global runs,runSheets
 if 'runs' not in globals():
  rows=(art.parent/'engine/frames.js').read_text().split('// R10 run banks')[1].splitlines()
  runSheets,runs=[json.loads(line.split('=',1)[1][:-1]) for line in rows if line.startswith(('const runSheets=','const runCells='))]
 return [[runSheets[t[0]][4:],*t[1:7]] for t in runs[name][k][j]]
def views(meta):
 z,p=basis(meta.get('elevation',22.5))
 return np.concatenate((p,z[:,None,:]),1)
def collect():
 a=[];mapping={};index={};err=0
 for name in names:
  inv=np.linalg.inv(np.load(O/(name+'.npz'))['bind'][3])
  sub=index[name]={}
  for k,m,meta,ppm,rects in frames(name):
   view=views(meta)@(m[3]@inv)[:3,:3]
   ids=[]
   for r in view:
    assert abs(np.linalg.det(r)+1)<.0001
    token=tuple(np.rint(r.ravel()*1000))
    if token not in mapping:mapping[token]=len(a);a.append(r)
    idx=mapping[token];ids.append(idx)
    err=max(err,np.linalg.norm(r-a[idx],2)*150)
   sub[k]=ids
  print(name,len(sub),len(a),round(err,4),flush=True)
 np.save(O/'views.npy',np.array(a))
 (O/'angles.json').write_text(json.dumps(index))
if __name__=='__main__':collect()
