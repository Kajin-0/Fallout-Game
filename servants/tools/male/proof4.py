"""R7 local review, spear identity, locked silhouettes and grounded masks."""
from sources4 import *
from overlays import canvas,art,prev
from anatomy import skins
import hashlib,csv
prior=Path(os.environ['R6'])/'proof'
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
  scores.append(dict(clip=k,direction=names[d],key=i,R6=r['R6'],R7=round(float((src&m).sum()/(src|m).sum()),6)))
 def aggregate(rs):
  return {k:round(float(np.mean([t[k] for t in rs])),6) for k in ['R6','R7']}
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
  assert raw==(Path(os.environ['W6'])/path).read_bytes()
  pages[path.name]=hashlib.sha256(raw).hexdigest()
 print('Spear',len(pages),sum(v['cells'] for v in report.values()))
 (F/'spear.json').write_text(json.dumps(dict(actors=report,pages=pages),indent=1))

def dashboard():
 html=(prior/'Review.html').read_text().replace('R6','R7').replace('R5','R6')

 html=html.replace('</header>','<button id="detail">Contact detail</button></header>')
 html=html[:html.index('<footer>')]+'''<footer>
 <a href="boot-picks.png">Pad, toe and shaft</a><a href="leg-signed.csv">Checked directions</a>
 <a href="boot-surface.csv">Boot surfaces</a><a href="terminal-surface.csv">NW traces</a>
 <a href="finger-local.csv">Finger contacts</a><a href="idle-interkeys.csv">Between keys</a>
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
 series.append(series[0])
 stops=sorted(int(p.name[1:4]) for p in F.glob('n*-six.jpg'))
 selections=[[j for j,v in enumerate(seq) if not j or v[0]!=seq[j-1][0]] for seq in series]
 selections[0]=sorted(set(stops+selections[0]))
 selections[4]=sorted(set(selections[0]+[242,245,250,253,258,389,394,417,422,*range(425,473,4)]))
 data=f'const lists={json.dumps(series)},stops={stops},bookmarks={selections};'
 script=(prior/'Review.html').read_text()
 html+=data+script[script.index('const el='):script.index(' mode=m;')]
 html+=''' const match=(m===4&&mode===0)||(m===0&&mode===4),frame=match?current():0;
 mode=m;rate=[11,16,16,4,11][m];v.src=['compare','game-indexed','standard/rifle-game','idle-six','detail'][m]+'.mp4';
 ['compare','native','rifle','angles','detail'].forEach((id,i)=>mark(id,i===m));mark('slow',false);
 v.onloadedmetadata=()=>{if(match)seek(frame)};
 v.defaultPlaybackRate=v.playbackRate=1;
 el('hint').textContent=[
 '11 fps · 2× detail below · Orange shows the supplied outline, cyan the projection and ivory their overlap.',
 '16 fps · Standalone gameplay with the motion lab off. Silent capture. The caption sits below the untouched viewport.',
 '16 fps · Live walk, stop, idle and full return to rest. Standard build, silent capture.',
 '4 fps · Supplied, R6 and R7 in each view. Pauses on key zero are shortened here.',
 '11 fps · Switch to the comparison at the same frame. The rifle idle, both special deaths and holds use matching crops across columns.'
 ][m];
 el('jumps').replaceChildren(...bookmarks[m].map(n=>{
 '''+script[script.index("  const b=document.createElement('button')"):script.index("v.ontimeupdate=")]+script[script.index('v.ontimeupdate='):]
 html=html.replace("el('angles').onclick=()=>change(3);","el('angles').onclick=()=>change(3);el('detail').onclick=()=>change(4);")
 (F/'Review.html').write_text(html)
if __name__=='__main__':
 for test in __import__('sys').argv[1:]:{'locked':locked,'spear':spear,'dashboard':dashboard}[test]()
