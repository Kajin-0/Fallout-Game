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
 assert len(data)==473 and data==list(csv.DictReader(open(Path(os.environ['R6'])/'proof/frames.csv')))
 info={}
 for target in [5,49,126,149,150,248,315,368]:
  row=data[target];take=row['clip'];key=int(row['key']);info[target]=dict(row)
  for label,path in [('R1',Path(os.environ['B'])/'work'),('R6',O/'prev'),('R7',O)]:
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
 assert len(files)==73
 assert not any('-laserRifle-' in f or '-combatShotgun-' in f for f in files)
 out={'issues':compare(),'editions':{},'movies':{}}
 for ed in ('standard','private','modular'):
  p=F/ed;log=(p/'motion.log').read_text()
  assert 'PASS offline' in log and 'PASS save' in (p/'items.log').read_text()
  assert 'ALL SERVANTS OF THE GATE ACT I QA CHECKS PASSED' in (p/'act.log').read_text()
  assert len(json.load(open(p/'resets.json')))==8
  report=json.load(open(p/'progression.json'))
  assert not report['errors'] and report['audioStats']==([47,47] if ed=='private' else [0,0])
  for key,n in dict(cellsSeen=24024,takes=672,pages=73,groundDraws=504,origins=792,legacy=600,reused=7308,stopChecks=256,strideChecks=1008,swaps=81,bearings=48,labRuns=252).items():assert report[key]==n
  for event in report['attacks']:
   assert event['calls']==1
   if event['id'] in ('pistol','pistol223','plasmaPistol'):
    assert event['flashes']==[event['id']+('/High:3' if event['selector']==1 else '/Low:2')]
  assert len(report['attacks'])==46 and report['flightDraws']>0
  run=json.load(open(p/'combat.json'))
  assert len(run['results'])==35 and not run['errors']
  build=Path('index.html') if ed=='modular' else R/'builds'/(name+('_Private' if ed=='private' else '')+'.html')
  assert run['file']==build.name
  rifle=json.load(open(p/'rifle.json'))
  assert rifle['file']==build.name and not rifle['errors'] and len(rifle['cases'])==12
  assert {(r['id'],r['reduced'],r['battle']) for r in rifle['cases']}=={(i,a,b) for i in ['huntingRifle','laserRifle','combatShotgun'] for a in (True,False) for b in (True,False)}
  for r in rifle['cases']:
   assert r['idle']==['huntingRifle/Idle:'+str(i) for i in ([0] if r['reduced'] else [*range(15),0])]
  for artifact in ('rifle.json','combat.json','progression.json','act.log','items.log','motion.log'):
   assert (p/artifact).stat().st_mtime>=build.stat().st_mtime,(ed,artifact)
  for fps in (15,30,60):
   group=[r for r in run['results'] if r['fps']==fps and not r.get('reduced')]
   assert all(any(r.get('lethal',{}).get('clip')==clip and r['retry'] for r in group) for clip in ('Chest','Chunk'))
  if ed!='modular':
   assert len(run['pairs'])==17 and max(t['worst'] for t in run['pairs'])==0
  assert 'Solid wall blocks ranged' in (p/'act.log').read_text()
  if ed=='modular':out['editions'][ed]={'name':'index.html','pages':len(files)}
  else:
   path=R/'builds'/(name+('_Private' if ed=='private' else '')+'.html')
   assert path.name in log
   out['editions'][ed]=bundle(path,files)
 check=json.load(open(F/'rig-checks.json'))
 anatomy=json.load(open(F/'anatomy.json'))
 for skin in skins:
  old,new=[np.load(path/(skin+'-keys.npz')) for path in (O/'prev',O)]
  unchanged=0
  for key in old:
   if key.startswith(('body/Forward','body/Back','body/Prone','body/Supine','body/Pool','body/Rise','body/Chest','body/Chunk','huntingRifle/Idle')):continue
   assert np.array_equal(old[key],new[key]),(skin,key)
   if '/' in key:unchanged+=len(new[key])
  out.setdefault('lockedPoses',{})[skin]=unchanged
  assert np.array_equal(new['body/Back'][-1],new['body/Supine'][0])
  assert np.array_equal(new['body/Forward'][-1],new['body/Prone'][0])
  for u,v in [('Pool','Prone'),('Prone','RiseChest'),('Supine','RiseBack')]:
   assert np.array_equal(new['body/'+u][0],new['body/'+v][0])
  assert np.array_equal(new['huntingRifle/Idle'][0],new['huntingRifle/Idle'][-1])
  assert np.array_equal(old['huntingRifle/Idle'][0],new['huntingRifle/Idle'][0])
  d=check[skin]
  assert d['joinMm']<.1 and max(d['climbDriftMm'].values())<1
  assert d['decoded']==3432 and d['alphaEdges']==0 and d['shadowEdges']==0
  assert d['maxGrip']<.001 and max(d['thrustPlantMm'])<.5
  assert d['armLegMixedAfter']==0
  surfaces=json.load(open(F/'surfaces.json'))[skin]
  assert len(surfaces)==30
  assert max(r['bodyMmMedianP99Max'][-1] for r in surfaces)<.05
  assert max(r.get('propMmMedianP99Max',[0])[-1] for r in surfaces)<.01
  steps=json.load(open(F/'interkeys.json'))[skin]
  assert len(steps)==388 and min(r['lowestMm'] for r in steps)>-.01,(skin,min(r['lowestMm'] for r in steps))
  for i in (10,11):
   z=next(r['lowestMm'] for r in steps if r['clip']=='body/Chest' and r['key']==i)
   assert z>150
  for clip in ['body/Forward','body/Back','body/Chunk','body/Chest','body/RiseBack','body/RiseChest']:
   for row in steps:
    if row['clip']!=clip or clip=='body/Forward' and 2<row['key']<3 or clip=='body/Chest' and 9<row['key']<12:continue
    assert row['lowestMm']<.1,(skin,row)
  audit=json.load(open(F/(skin+'-audit.json')))
  assert audit['matrices']==572 and audit['maxError']<.000002
  assert audit['endpoints']==3174 and audit['maxPixelError']<.008
  assert len(json.load(open(F/'transitions.json'))['rows'][skin])==48
  assert ('Reopened '+skin+' 96 actions 572 samples') in (F/'reopen.txt').read_text()
  assert (R/'actors'/(skin+'.blend')).is_file()
  a=anatomy[skin]['R7All']['summary']
  for key in ('kneeSide','ankle','wristExcess','kneeFlex','elbowFlex','localStep'):assert a[key]['above']==0,(skin,key,a[key])
 assert len(json.load(open(F/'silhouettes.json'))['rows'])==771
 assert len(list(csv.DictReader(open(F/'distances.csv'))))==564
 assert len(list(csv.DictReader(open(F/'worst.csv'))))==19
 assert len(list((F/'overlays').glob('*.jpg')))==19
 assert len(list((F/'comparisons').glob('*.jpg')))==19
 assert len(list(F.glob('n*-six.jpg')))==44
 assert min(r['minPixels'] for s in json.load(open(F/'contact-summary.json')).values() for r in s['exposure'].values())>0
 assert len(json.load(open(F/'game.json')))==321
 assert json.load(open(F/'comparison.json'))['shipped']['R7']['all']['n']==564
 assert len(json.load(open(F/'player.json')))==5
 assert (F/'game-detail.jpg').is_file()
 assert all((F/(skin+'-inspection.jpg')).is_file() for skin in skins)
 assert len(json.load(open(F/'terminal.json'))['rows'])==41
 assert len(json.load(open(F/'receiver.json'))['rows'])==12
 assert len(json.load(open(F/'camera.json')))==2
 assert len(json.load(open(F/'floor.json'))['rows'])==12
 assert len(json.load(open(F/'capture.json'))['results'])==8
 resets=json.load(open(F/'resets.json'))
 assert len(resets)==8 and all(r['lowHpIdentical'] for r in resets[-2:])
 assert len(json.load(open(F/'locked-silhouettes.json'))['rows'])==771
 assert len(json.load(open(F/'pool-masks.json')))==72
 assert len(json.load(open(F/'gun-masks.json'))['rows'])==12
 assert len(json.load(open(F/'spear.json'))['pages'])==15
 assert len(list(csv.DictReader(open(F/'dense.csv'))))==1002
 assert all(v['seamPixels']==[0,0] for v in json.load(open(F/'pistol-map.json')).values())
 assert (F/'Review.html').is_file()
 variants=json.load(open(F/'variants.json'))
 assert set(variants)==set(skins)
 assert all(len(rows)==6 and max(r['mmMax'] for r in rows)<.05 for rows in variants.values())
 assert len(json.load(open(F/'idle.json'))['rows'])==90
 assert len(list(csv.DictReader(open(F/'trigger.csv'))))==15
 assert all(s['full']['n']==564 for s in json.load(open(F/'rigid-trigger.json')).values())
 assert len(json.load(open(F/'standard/rifle-game.json')))==190
 assert len(json.load(open(F/'deposits.json'))['rows'])==72
 assert all((F/('idle-'+d+'.jpg')).is_file() for d in ('NE','E','SE','SW','W','NW'))
 for name in ['floor-detail.jpg','landings-close.jpg','stain-edges.png','support-mm.csv','leg-angles.csv','by-heading.csv','idle-marks.csv']:
  assert (F/name).stat().st_size>0
 assert len(list(csv.DictReader(open(F/'support-mm.csv'))))==7*47
 for key,n in [('distances',564),('dense',1002)]:assert json.load(open(F/'frozen.json'))[key]['identicalR6']==n
 assert len(list(csv.DictReader(open(F/'idle-interkeys.csv'))))==399
 assert len(list(csv.DictReader(open(F/'terminal-surface.csv'))))==82
 assert len(list(csv.DictReader(open(F/'boot-surface.csv'))))==24
 for s in json.load(open(F/'hands.json'))['clearance'].values():
  assert max(s['vertex'],s['face'])<.5,s
 assert (F/'played-idle.jpg').is_file()
 assert len(json.load(open(F/'validated-legs.json'))['all']['worst']['R7'])==4
 assert all(abs(row['lowestMm'])<.1 for series in json.load(open(F/'interkeys.json')).values()
            for row in series if row['clip']=='body/Forward' and row['key']>=4.75)
 samples=json.load(open(F/'loaded-boots.json'))
 assert {r['skin'] for r in samples}==set(skins)
 for r in json.load(open(F/'deposits.json'))['rows']:
  if r['matched'] and r['sheet']=='Chunk_Death':
   assert abs(r['source']['area']-r['R7']['area'])<=1
 import tarfile
 with tarfile.open(F/'poses.tar.gz') as archive:
  assert len(archive.getnames())==35
  for f in archive.getmembers():assert archive.extractfile(f).read()==(O/f.name).read_bytes() and not f.uname and not f.gname
 for film,n in [('idle-six',24),('standard/rifle-game',190),('game-indexed',321),('game',321),('compare',473),('quarter',473),('motion',473),('detail',473)]:
  length,seconds=ff.count_frames_and_secs(str(F/(film+'.mp4')))
  assert length==n
  out['movies'][film]=[length,seconds]
 (F/'release.json').write_text(json.dumps(out,indent=2))
 print('PASS exact embedded pages and checksums',out['editions'])
if __name__=='__main__':main()
