"""Verify the compressed atlas, actual contacts, continuity and fit independently."""
import review as rv
from review import *
from body import play
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.ndimage import label
from collections import defaultdict
def measure(name):
 table=json.load(open(O/(name+'-table.json')));data=json.load(open(O/(name+'-motion.json')))
 q=Rig(name);weights=q.w
 def crossed(w):return int(np.count_nonzero((w[:,4:12].sum(1)>.001)&(w[:,12:].sum(1)>.001)))
 tri=q.faces
 graph=coo_matrix((np.ones(3*len(tri)),(tri.ravel(),tri[:,[1,2,0]].ravel())),shape=(len(q.w),)*2)
 count,ids=connected_components(graph,directed=False)
 parts=np.bincount(ids);unreferenced=int((np.bincount(tri.ravel(),minlength=len(q.w))==0).sum())
 metrics=json.load(open(O/(name+'-metrics.json')))
 metrics.update(armLegMixedBefore=crossed(np.load(O/(name+'.npz'))['weights']),armLegMixedAfter=crossed(weights),components=count,unusedVertices=unreferenced,smallParts=int((parts<=5).sum()))
 assert not metrics['armLegMixedAfter']
 def mark(k,i,key):return A(data[k][i]['points'][key])
 def drift(k,first,last,key):
  points=A([mark(k,i,key) for i in range(first,last+1)])
  return round(float(np.ptp(points,axis=0)@np.ptp(points,axis=0))**.5*1000,3)
 metrics['climbDriftMm']={key:drift('body/Climb',j,j+3,key) for j,key in [(0,'rungR'),(4,'rungL'),(0,'stepL'),(4,'stepR')]}
 metrics['thrustPlantMm']=[drift('spear/'+k,3,4,'bootB') for k in ('Thrust','Low','Near')]
 metrics['burstPlantMm']={k:drift(k,0,len(data[k])-1,'bootA') for k in data if k.endswith('/Fire')}
 metrics['rootTravelMm']=round(850*q.scale)
 a=weights.argmax(1)
 pressure=[]
 for i in (3,4,5):
  play(q,'RiseChest',i);q.settle()
  palms=[float(hands.posed(q,j)[0][:,2].min()) for j in (5,9)]
  v=q.deform()[:,2];ground=min(*palms,v.min());v-=ground
  pressure.append([round(1000*float(val-ground),2) for val in palms]+[round(1000*float(v[(a==j)|(a==j-1)].min()),2) for j in [15,19]])
 metrics['pressSurfaceGapMm']=pressure
 def same(k,i,k2,j):
  left=data['body/'+k][i]['points'];right=data['body/'+k2][j]['points']
  return max(np.linalg.norm(A(left[a])-right[a]) for a in set(left)&set(right))
 metrics['joinMm']=round(float(max(same(*x) for x in [('Forward',-1,'Prone',0),('Back',-1,'Supine',0),('Prone',0,'RiseChest',0),('Supine',0,'RiseBack',0),('LadderIn',-1,'Climb',0),('LadderOut',0,'Climb',0)]))*1000,3)
 # Net drift over three loaded samples at the game's 214px presentation.
 # Include the travel of the actual hex centre and the orthographic projection.
 slips=[]
 for d in range(6):
  step=A([[42,-40],[84,0],[42,40],[-42,40],[-84,0],[-42,-40]][d])/4
  for n,leg in [(3,'bootA'),(7,'bootB')]:
   p=[step*i+project[d]@mark('spear/Walk',(n+i)%8,leg)*q.ppm*(214 if q.power else 214*.94)/310 for i in range(3)]
   slips.append(round(float(np.linalg.norm(p[-1]-p[0])),3))
 metrics['walkNetAnklePxAt214']=slips
 metrics['walkPhaseMatchMm']=round(max(float(np.linalg.norm(mark(w+'/Walk',i,b)-mark('spear/Walk',i,b))) for w in weapons for i in range(8) for b in ('bootA','bootB'))*1000,4)
 # Compressed pixels, including all facings and reused rectangles.
 perpage=defaultdict(list)
 for k,frames in table.items():
  for i,arr in enumerate(frames):
   for d,r in enumerate(arr):perpage[r[0]].append((k,i,d,r))
 edges=0;loose=[];markers=[];shadows=0;scalechecks=[];grips=[];cells=0
 for file,items in perpage.items():
  alpha=np.asarray(page(file))[:,:,3]
  for k,i,d,r in items:
   _,x,y,w,h,l,t,*uv=r
   pix=alpha[y:y+h,x:x+w]>96;cells+=1
   assert pix.shape==(h,w) and pix.sum()>2400
   edges+=int(pix[0].any() or pix[-1].any() or pix[:,0].any() or pix[:,-1].any())
   shadows+=int(l>432 or t>420 or w-l>432 or h-t>252)
   def gap(pt):
    col,row=np.round(A(pt)+[l-.5,t-.5]).astype(int)
    if 0<=col<w and 0<=row<h and pix[row,col]:return 0
    py,px=np.nonzero(pix)
    return round(float(np.hypot(px-col,py-row).min()),2)
   if uv:markers.append(gap(uv[:2]))
   points=data[k][i]['points']
   if 'grip' in points:grips.append(gap(project[d]@points['grip']*q.ppm*.75))
   if k in ('smg10/Fire','spear/Thrust','huntingRifle/Fire','body/Climb','body/RiseChest'):
    components,n=label(pix,structure=np.ones((3,3)))
    sizes=sorted(np.bincount(components.ravel())[1:],reverse=True)
    if len(sizes)>1 and sizes[1]>15:loose.append([k,i,d,int(sizes[1])])
   if k.endswith('/Equip') and i==0:scalechecks.append([d,h])
 metrics.update(alphaEdges=edges,shadowEdges=shadows,decoded=cells,markerGapPx=stats(markers),gripAlphaGapPx=stats(grips),detachedRegionsOver15px=loose,standingPlateHeights=scalechecks[:6])
 assert cells==metrics['cells'] and edges==0
 return metrics
def compare():
 old=Path(os.environ['B'])/'work'/'Vault-motion.json'
 assert old.exists()
 new=rv.motion
 baseline=json.loads(old.read_text())
 values={}
 for screen in ['original','anatomical','shipped']:
  values[screen]={}
  for label,data in [('R1',baseline),('R2',json.load(open(O/'prev/Vault-motion.json'))),('R3',new)]:
   rv.motion=data;scores=[];clips={}
   for k in marks:
    errors=[]
    for i,f in enumerate(marks[k]['frames']):
     d=single.get(k,i if ref[k]['facingAxis']=='column' else 1)
     if screen=='original' and k in ['Chest_Burst','Chunk_Death']:d=3
     if screen=='anatomical' and k.startswith('Knockdown'):
      f=dict(f);f['handB']=f.pop('handA')
     reg=register(k,0 if ref[k]['facingAxis']=='column' else i,d,f)
     errors.extend(reg['percentHeight'].values())
    clips[k]=stats(errors);scores.extend(errors)
   values[screen][label]=dict(all=stats(scores),clips=clips)
 rv.motion=new
 locked=json.load(open(Path(os.environ['R2'])/'proof/comparison.json'))
 for label,prior in [('R1','before'),('R2','after')]:
  assert values['shipped'][label]==locked['shipped'][prior]
 assert values['shipped']['R3']['all']['n']==564
 (F/'comparison.json').write_text(json.dumps(values,indent=2))
if __name__=='__main__':
 compare()
 out={}
 for skin in 'Vault Jacket Metal Combat Peasant Leather T51b'.split():
  a=out[skin]=measure(skin)
  print(skin,a['alphaEdges'],a['shadowEdges'],a['joinMm'],a['thrustPlantMm'],a['climbDriftMm'],a['markerGapPx'],len(a['detachedRegionsOver15px']),flush=True)
 (F/'rig-checks.json').write_text(json.dumps(out,indent=2))
