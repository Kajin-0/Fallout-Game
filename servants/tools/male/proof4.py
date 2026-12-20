"""R6 local review, spear identity, locked silhouettes and grounded masks."""
from sources4 import *
from overlays import canvas,art,prev
from anatomy import skins
import hashlib,csv
prior=Path(os.environ['R5'])/'proof'
def locked():
 baseline=json.load(open(prior/'silhouettes.json'))
 by={}
 scores=[]
 for r in baseline['rows']:
  k,i,d=r['clip'],r['key'],names.index(r['direction'])
  z=126/scale[k];offset=A(baseline['origins'][k][names[d]])*z
  origin=A([336,382])
  if 'Thrust' in k:origin[0]-=44
  if mapping[k] in ('body/Pool','body/Supine'):origin[1]-=72
  src=canvas(cell(k,i,d),z,origin-offset)
  im,o=art(table[mapping[k]][i][d],False)
  m=canvas(im,126/127.5,origin-o*126/127.5)
  scores.append(dict(clip=k,direction=names[d],key=i,R5=r['R5'],R6=round(float((src&m).sum()/(src|m).sum()),6)))
 def aggregate(rs):
  return {k:round(float(np.mean([t[k] for t in rs])),6) for k in ['R5','R6']}
 for k in mapping:by[k]=aggregate([r for r in scores if r['clip']==k])
 assert len(scores)==771
 print('Locked IoU',aggregate(scores),by['SMG_Burst'])
 (F/'locked-silhouettes.json').write_text(json.dumps(dict(rows=scores,byClip=by,all=aggregate(scores)),indent=1))
def spear():
 report={};pages={}
 for s in skins:
  old,new=[np.load(p/(s+'-keys.npz')) for p in [O/'prev',O]]
  a,b=[json.load(open(p/(s+'-table.json'))) for p in (O/'prev',O)]
  keys=[k for k in a if k.startswith('spear/')]
  for k in keys:
   assert np.array_equal(old[k],new[k]) and a[k]==b[k],(s,k)
  for k in ['spear0','spear1','spear2']:assert np.array_equal(old[k],new[k])
  assert np.array_equal(new['body/Forward'][-1],new['body/Pool'][0])
  assert np.array_equal(new['body/Prone'][0],new['body/RiseChest'][0])
  assert np.array_equal(new['body/Supine'][0],new['body/RiseBack'][0])
  report[s]=dict(keys=sum(len(a[k]) for k in keys),cells=6*sum(len(a[k]) for k in keys))
 for path in [*Path('art/human').glob('*-spear-*.webp'),Path('art/human/flight.webp')]:
  raw=path.read_bytes()
  assert raw==(Path(os.environ['W5'])/path).read_bytes()
  pages[path.name]=hashlib.sha256(raw).hexdigest()
 print('Spear',len(pages),sum(v['cells'] for v in report.values()))
 (F/'spear.json').write_text(json.dumps(dict(actors=report,pages=pages),indent=1))

def dashboard():
 html=(prior/'Review.html').read_text().replace('R5','R6').replace('R4','R5')

 html=html.replace('</header>','<button id="rifle">Rifle in play</button><button id="angles">Rifle × 6</button></header>')
 html=html[:html.index('<footer>')]+'''<footer>
 <a href="game-detail.jpg">2× gameplay</a><a href="Vault-inspection.jpg">All directions</a>
 <a href="pools.jpg">Pool growth</a><a href="terminal-tracks.jpg">NW tracks</a>
 <a href="stain-edges.png">Visible edges</a><a href="deposits.json">Stain data</a>
 <a href="floor-detail.jpg">Floor × 6</a><a href="landings-close.jpg">NW landings</a>
 <a href="idle-E.jpg">Idle E</a><a href="idle-W.jpg">W</a><a href="idle-NE.jpg">NE</a>
 <a href="idle-NW.jpg">NW</a><a href="idle-SE.jpg">SE</a><a href="idle-SW.jpg">SW</a>
 <a href="by-heading.csv">Frozen sets</a><a href="leg-angles.csv">Leg angles</a>
 <a href="idle-marks.csv">Idle marks</a><a href="support-mm.csv">Floor contacts</a>
 <a href="floor.json">Floor fits</a><a href="dense.csv">Dense audit</a>
 <a href="quarter.mp4">Quarter-speed file</a><a href="game.mp4">Raw capture</a><a href="../REPORT.md">Report</a>
 </footer><script>'''
 series=[[[r['sheet'],r['heading']+' · '+r['key']] for r in csv.DictReader(open(F/'frames.csv'))],
         [[r['event'],r.get('light') or str(r.get('pose',''))] for r in json.load(open(F/'game.json'))],
         [[r['pose'].split('/')[1],'Live · E'] for r in json.load(open(F/'standard/rifle-game.json'))],
         [[f'Idle {i:02}','Six directions'] for i in [0]*4+list(range(15))+[0]*5]]
 stops=sorted(int(p.name[1:4]) for p in F.glob('n*-six.jpg'))
 selections=[[j for j,v in enumerate(seq) if not j or v[0]!=seq[j-1][0]] for seq in series]
 selections[0]=sorted(set(stops+selections[0]))
 data=f'const lists={json.dumps(series)},stops={stops},bookmarks={selections};'
 script=(prior/'Review.html').read_text()
 html+=data+script[script.index('const el='):script.index(' mode=m;')]
 html+=''' mode=m;rate=[11,16,16,4][m];v.src=['compare','game-indexed','standard/rifle-game','idle-six'][m]+'.mp4';
 ['compare','native','rifle','angles'].forEach((id,i)=>mark(id,i===m));mark('slow',false);
 v.defaultPlaybackRate=v.playbackRate=1;
 el('hint').textContent=[
 '11 fps · 2× detail below · Orange shows the supplied outline, cyan the projection and ivory their overlap.',
 '16 fps · Standalone gameplay with the motion lab off. Silent capture. The caption sits below the untouched viewport.',
 '16 fps · Live walk, stop, idle and full return to rest. Standard build, silent capture.',
 '4 fps · Supplied, R5 and R6 in each view. Pauses on key zero are shortened here.'
 ][m];
 el('jumps').replaceChildren(...bookmarks[m].map(n=>{
 '''+script[script.index("  const b=document.createElement('button')"):script.index("v.ontimeupdate=")]+script[script.index('v.ontimeupdate='):]
 html=html.replace('v.ontimeupdate=',"el('rifle').onclick=()=>change(2);el('angles').onclick=()=>change(3);v.ontimeupdate=")
 (F/'Review.html').write_text(html)
if __name__=='__main__':
 for test in __import__('sys').argv[1:]:{'locked':locked,'spear':spear,'dashboard':dashboard}[test]()
