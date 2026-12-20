"""Fail closed if a page, test, decode, reopened rig or evidence file is missing."""
import base64,json,hashlib,os,sys,csv
from pathlib import Path
import imageio_ffmpeg as ff
from rig import *
from anatomy import angle,skins
F=R/'proof'
def digest(data):return hashlib.sha256(data).hexdigest()
def bundle(path,files):
 data=path.read_bytes();prefix=b'const humanSheets='
 j=data.index(prefix)+len(prefix)
 embedded=json.loads(data[j:data.index(b'];',j)+1])
 assert len(embedded)==len(files)
 for tag,f in zip(embedded,files):
  assert tag.startswith('data:image/webp;base64,') and base64.b64decode(tag.split(',',1)[1])==Path(f).read_bytes(),f
 expected=path.with_suffix('.html.sha256').read_text().split()[0]
 assert expected==digest(data)
 return dict(name=path.name,bytes=len(data),sha256=expected,pages=len(files))
def compare():
 data=list(csv.DictReader(open(F/'frames.csv')))
 assert len(data)==473
 info={}
 for target in [5,49,126,149,150,248,315,368]:
  row=data[target];take=row['clip'];key=int(row['key']);info[target]=dict(row)
  for label,path in [('R1',Path(os.environ['B'])/'work'),('R2',O)]:
   m=np.load(path/'Vault-keys.npz')[take][key].astype(float)
   p=m[:,:3,3];zero=np.load(O/'Vault.npz')['zero']
   d=m[:,:3,:3]@zero[:,:3,:3].transpose(0,2,1)
   wrist=[angle(p[j+2]-p[j+1],-d[j+2][:,2]) for j in (5,9)]
   knee=[angle(p[j+1]-p[j],p[j+2]-p[j+1]) for j in (12,16)]
   ankle=[angle(p[j+2]-p[j+1],d[j+2]@(zero[j+2,:3,3]-zero[j+1,:3,3])) for j in (12,16)]
   info[target][label]=dict(wrist=np.round(wrist,2).tolist(),knee=np.round(knee,2).tolist(),ankle=np.round(ankle,2).tolist())
 return info
def main():
 name=sys.argv[1]
 files=json.loads(Path('engine/frames.js').read_text().split('const humanSheets=')[1].split(';')[0])
 assert set(files)==set(str(f) for f in Path('art/human').glob('*.webp'))
 assert len(files)==71
 out={'issues':compare(),'editions':{},'movies':{}}
 for ed in ('standard','private','modular'):
  p=F/ed;log=(p/'motion.log').read_text()
  assert 'PASS offline' in log and 'PASS save' in (p/'items.log').read_text()
  assert 'ALL SERVANTS OF THE GATE ACT I QA CHECKS PASSED' in (p/'act.log').read_text()
  report=json.load(open(p/'progression.json'))
  assert not report['errors'] and report['audioStats']==([47,47] if ed=='private' else [0,0])
  for key,n in dict(cellsSeen=20580,takes=434,pages=71,strideChecks=1008,swaps=81,bearings=48,labRuns=252).items():assert report[key]==n
  assert len(report['attacks'])==46 and report['flightDraws']>0
  if ed=='modular':out['editions'][ed]={'name':'index.html','pages':len(files)}
  else:
   path=R/'builds'/(name+('_Private' if ed=='private' else '')+'.html')
   assert path.name in log
   out['editions'][ed]=bundle(path,files)
 check=json.load(open(F/'rig-checks.json'))
 anatomy=json.load(open(F/'anatomy.json'))
 for skin in skins:
  d=check[skin]
  assert d['joinMm']<.1 and max(d['climbDriftMm'].values())<1
  assert d['decoded']==2940 and d['alphaEdges']==0 and d['shadowEdges']==0
  assert d['maxGrip']<.001
  assert ('Reopened '+skin+' 62 actions 490 samples') in (F/'reopen.txt').read_text()
  assert (R/'actors'/(skin+'.blend')).is_file()
  a=anatomy[skin]['R2All']['summary']
  for key in ('kneeSide','ankle','wristExcess','kneeFlex','elbowFlex'):assert a[key]['above']==0,(skin,key,a[key])
 for film,n in [('game',404),('compare',473),('quarter',473),('motion',473)]:
  length,seconds=ff.count_frames_and_secs(str(F/(film+'.mp4')))
  assert length==n
  out['movies'][film]=[length,seconds]
 (F/'release.json').write_text(json.dumps(out,indent=2))
 print('PASS exact embedded pages and checksums',out['editions'])
if __name__=='__main__':main()
