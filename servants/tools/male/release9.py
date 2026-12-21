"""Final verification against the offline bytes, saved traces and reference sheets."""
from release_check import *
import tarfile
def verify(name):
 files=json.loads(Path('engine/frames.js').read_text().split('const humanSheets=')[1].split(';')[0])
 assert len(files)==len(set(files))==81
 assert set(files)==set(str(f) for f in Path('art/human').glob('*.webp'))
 out=dict(builds={},tests={},movies={})
 with tarfile.open(F/'poses.tar.gz') as poses:
  assert len(poses.getmembers())==35
  for f in poses:
   assert poses.extractfile(f).read()==(O/f.name).read_bytes() and not f.uname and not f.gname
 assert len(list((R/'surfaces').glob('*.png')))==3
 assert '101 actions 656 samples' in (F/'reopen.txt').read_text()
 assert 'Sculpt and packed maps verified' in (F/'reopen.txt').read_text()
 assert (R/'actors/Vault.blend').stat().st_size>15000000
 a=json.loads((F/'audit.json').read_text())
 assert a['placements']==3432 and a['maxSocketPx']<.01
 rows=list(csv.DictReader(open(F/'idle.csv')))
 assert len(rows)==66 and sum(r['source']=='inferred' and r['R8 IoU incl gun']=='' for r in rows)==12
 metrics=json.load(open(F/'neutral.json'))
 assert len(metrics)==6 and all(len(v)==3 for v in metrics.values())
 assert all(320<=int(r['R9 atlas height'])<=400 for r in rows if r['key']=='0')
 for version in ['R8','R9']:
  surface=list(csv.DictReader(open(F/(version+'-mesh.csv'))))
  assert [float(r['key']) for r in surface]==[i/4 for i in range(41)]
  vis=list(csv.DictReader(open(F/(version+'-visibility.csv'))))
  assert len(vis)==246
  if version=='R9':
   assert not any(int(r['handOutsideMain']) for r in vis)
   assert max(float(r['stretch']) for r in surface)<5
   for item in ['bootShiftMM','handToHead','sleeveToHead','handToChest','foreToChest','placketArmPct','numberArmPct']:
    assert max(float(r[item]) for r in surface)<.001
 assert len(list(csv.DictReader(open(F/'arm.csv'))))==96
 assert (F/'sleeve.npz').read_bytes()==(O/'sleeve.npz').read_bytes()
 cells=json.load(open(O/'Vault-table.json'))
 assert json.load(open(O/'Vault-metrics.json'))['edges']==0
 expected={k:files.index('art/human/'+k) for k in [row[0] for pose in cells.values() for view in pose for row in view]}
 for ed in ['modular','standard','private']:
  p=F/ed
  path=Path('index.html') if ed=='modular' else R/'builds'/(name+('_Private' if ed=='private' else '')+'.html')
  if ed!='modular':
   out['builds'][ed]=bundle(path,files)
   source=path.read_bytes()
   assert b'shift-Resident' not in source
   for bank in Path('art').glob('*-Vault.webp'):
    assert base64.b64encode(bank.read_bytes()) in source,bank
   assert (b'LAST_DRAW_BAKED_SFX =' in source)==(ed=='private')
   if ed=='standard':assert b'data:audio/wav;base64,' not in source
   del source
  for artifact in ['rifle.json','combat.json','progression.json','game.json','resets.json','act.log','items.log','motion.log']:
   assert (p/artifact).stat().st_mtime>=path.stat().st_mtime,(ed,artifact)
  assert 'PASS offline '+path.name in (p/'motion.log').read_text()
  assert 'PASS save' in (p/'items.log').read_text()
  assert 'ALL SERVANTS OF THE GATE ACT I QA CHECKS PASSED' in (p/'act.log').read_text()
  assert 'Solid wall blocks ranged' in (p/'act.log').read_text()
  assert len(json.load(open(p/'resets.json')))==8
  stats=json.load(open(p/'progression.json'))
  assert not stats['errors'] and stats['audioStats']==([47,47] if ed=='private' else [0,0])
  checks=dict(cellsSeen=24024,takes=672,pages=81,groundDraws=504,origins=792,legacy=600,reused=7308,stopChecks=256,strideChecks=1008,swaps=81,bearings=48,labRuns=252)
  for k,v in checks.items():assert stats[k]==v,(k,stats[k],v)
  assert len(stats['attacks'])==46 and stats['flightDraws']>0
  for event in stats['attacks']:
   assert event['calls']==1
   if event['id'] in ('pistol','pistol223','plasmaPistol'):
    assert event['flashes']==[event['id']+('/High:3' if event['selector']==1 else '/Low:2')]
  run=json.load(open(p/'combat.json'))
  assert not run['errors'] and run['file']==path.name and len(run['results'])==35
  for fps in (15,30,60):
   group=[r for r in run['results'] if r['fps']==fps and not r.get('reduced')]
   assert all(any(r.get('lethal',{}).get('clip')==clip and r['retry'] for r in group) for clip in ('Chest','Chunk'))
  if ed!='modular':assert len(run['pairs'])==17 and max(v['worst'] for v in run['pairs'])==0
  rifles=json.load(open(p/'rifle.json'))
  assert rifles['file']==path.name and not rifles['errors'] and len(rifles['cases'])==12
  for r in rifles['cases']:
   assert r['idle']==['huntingRifle/Idle:'+str(i) for i in ([0] if r['reduced'] else [*range(15),0])]
  game=json.load(open(p/'game.json'))
  assert game['file']==path.name and not game['errors'] and len(game['rows'])==365
  assert {r['pose'] for r in game['rows']}>={'pistol/Low:2','pistol/High:3'}
  assert game['rows'][-1]['rounds']==game['rows'][0]['rounds']-2
  sequence=[r['pose'] for r in game['rows'][23:58]]
  assert [v for j,v in enumerate(sequence) if not j or sequence[j-1]!=v]==['pistol/Idle:'+str(i) for i in [*range(11),0]]
  turns=set()
  for r in game['rows']:
   assert r['npc']>0
   if r['skin']=='Vault' and r['stamp']:
    k,i=r['pose'].split(':');cell=cells[k][int(i)][r['row']]
    assert [expected[cell[0]],*cell[1:7]]==r['stamp']
    if r['pose']=='pistol/Idle:0':turns.add(r['row'])
  assert len(turns)==6
  out['tests'][ed]=dict(**checks,attacks=46,combat=35,resets=8,rifles=12,live=365,
                         exactReplays=len(run['pairs']),audio=stats['audioStats'],act=True,inventory=True)
 for clip,n in [('private/game',395),('wipe',567),('idle-six',319),('walk-fire',350)]:
  frames,duration=ff.count_frames_and_secs(str(F/(clip+'.mp4')))
  assert frames==n,(clip,frames)
  out['movies'][clip]=dict(frames=frames,seconds=duration)
 (F/'release.json').write_text(json.dumps(out,indent=2))
 print('PASS',out['builds'],out['movies'])
if __name__=='__main__':verify(sys.argv[1])
