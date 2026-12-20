"""R4 local review, spear identity, locked silhouettes and grounded masks."""
from sources4 import *
from overlays import canvas,art,prev
from anatomy import skins
import hashlib,csv
prior=Path(os.environ['R3'])/'proof'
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
  scores.append(dict(clip=k,direction=names[d],key=i,R3=r['R3'],R4=round(float((src&m).sum()/(src|m).sum()),6)))
 def aggregate(rs):
  return {k:round(float(np.mean([t[k] for t in rs])),6) for k in ['R3','R4']}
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
  assert raw==(Path(os.environ['W3'])/path).read_bytes()
  pages[path.name]=hashlib.sha256(raw).hexdigest()
 print('Spear',len(pages),sum(v['cells'] for v in report.values()))
 (F/'spear.json').write_text(json.dumps(dict(actors=report,pages=pages),indent=1))
def dashboard():
 html=(prior/'Review.html').read_text().replace('R3','R4').replace('R2','R3')
 html=html.replace('</header>','<button id="sidearm">Pistol</button><button id="lab">Lab only</button></header>')
 html=html.replace('<footer>','<footer><a href="game-detail.jpg">2× play</a><a href="Vault-inspection.jpg">Six views</a><a href="pools.jpg">Stains</a><a href="gun-masks.jpg">Gun masks</a><a href="dense.csv">Dense audit</a><a href="pistol-map.json">Inferred keys</a>')
 series=[[],[],[],[]]
 for r in csv.DictReader(open(F/'frames.csv')):series[0].append([r['sheet'],r['heading']+' · '+r['key']])
 for j,k,mode,route,pose in json.load(open(F/'game.json')):
  series[1].append([('Lab · ' if route=='lab' else '')+k,str(pose[2])])
 for j,k,i,d,t,n in json.load(open(F/'pistol.json')):series[2].append([k,d+' · '+str(i)+'  /  '+t+' '+str(n)])
 for j,k,d,i,t in json.load(open(F/'lab.json')):series[3].append(['Lab · '+k+' '+names[d],t])
 stops=sorted(int(p.name[1:4]) for p in F.glob('n*-six.jpg'))
 def starts(seq):return [j for j,r in enumerate(seq) if not j or r[0]!=seq[j-1][0]]
 startsByMode=[stops,starts(series[1]),[j for j in range(180) if series[2][j][1].split(' · ')[1].startswith('0 ')],starts(series[3])]
 data=f'const lists={json.dumps(series)},stops={stops},bookmarks={startsByMode};'
 html=html[:html.index('const lists=')]+data+'\n'+html[html.index('const el='):]
 html=html[:html.index(' mode=m;')]+""" mode=m;rate=[11,16,11,200/19][m];v.src=['compare','game','pistol','lab'][m]+'.mp4';
 ['compare','native','sidearm','lab'].forEach((id,i)=>mark(id,i===m));mark('slow',false);
 v.defaultPlaybackRate=v.playbackRate=1;
 el('hint').textContent=[
 '11 fps · 2× below · overlay pairs use orange for supplied, cyan for model, ivory for overlap.',
 '16 fps · game renderer · silent · lab sequences are labeled.',
 '11 fps · 180 supplied cells. Runtime recoil, recovery and tail keys without observations are listed under Inferred keys.',
 'Motion lab only · 95 ms per sample · 1× and 2× · NW observed on the death strips, other death views inferred.'
 ][m];
 el('jumps').replaceChildren(...bookmarks[m].map(n=>{
"""+html[html.index("  const b=document.createElement('button')"):]
 html=html.replace('v.ontimeupdate=',"el('sidearm').onclick=()=>change(2);el('lab').onclick=()=>change(3);\nv.ontimeupdate=")
 (F/'Review.html').write_text(html)
if __name__=='__main__':
 for test in __import__('sys').argv[1:]:{'locked':locked,'spear':spear,'dashboard':dashboard}[test]()
