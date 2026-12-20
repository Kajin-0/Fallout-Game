"""Probe actual rigid sections, saved hand meshes, pixels and socket coordinates."""
from r14.study import *
from contacts import depth
from arms import bore,length
from scipy.spatial import cKDTree
import base64,hashlib
table=json.load(open(O/'Vault-table.json'))
motion=json.load(open(O/'Vault-motion.json'))
props=np.load(O/'Vault-keys.npz')
oldprops=np.load(O/'prev/Vault-keys.npz')
shots=[('pistol','High',3),('pistol','Low',2),('huntingRifle','Fire',0),('huntingRifle','FireHigh',0)]
def section(v,t,y):
 tri=v[t]
 a=tri.reshape(-1,3);b=np.roll(tri,1,axis=1).reshape(-1,3)
 ids=(a[:,1]<y)&(b[:,1]>=y)
 a=a[ids];b=b[ids]
 return a+(b-a)*(y-a[:,1:2])/(b[:,1:2]-a[:,1:2])
def numbers():
 result={}
 for w in ['pistol','huntingRifle']:
  measurements={}
  stations={'frame':.204,'slide':.204,'front':.265,'tang':.01} if w=='pistol' else {'butt':-.256,'wrist':-.075,'receiver':.138,'wood':.402,'barrel':.654}
  for name,src in [('R13',oldprops),('R14',props)]:
   v,t=src[w+'0'],src[w+'1'];data=measurements[name]={}
   data['length']=round(float(np.ptp(v[:,1]))*1000,1)
   for s,y in stations.items():
    p=section(v,t,y)
    if s=='slide':p=p[p[:,2]>=.097]
    data[s]=np.round(np.ptp(p,0)[[0,2]]*1000,1).astype(float).round(1).tolist()
   for k,i,ppm in ([('High',2,171),('Idle',0,180),('Low',2,179)] if w=='pistol' else [('Walk',0,170),('Raise',2,183),('Fire',0,174),('FireHigh',1,174),('Idle',6,107)]):
    m=motion[w+'/'+k][i];T=A(m['prop'][3:]).reshape(3,3)
    x=A(m['points']['muzzle'])-m['points']['grip']
    rows=[]
    for d in range(6):
     proj=project[d]@T
     forward=proj[:,1]/np.linalg.norm(proj[:,1])
     rows.append(np.r_[project[d]@x,np.ptp(v@proj.T@forward)]*ppm)
    data[k]=np.round(rows,2).tolist()
  result[w]=measurements
  print(w,{k:{s:r[s] for s in ['length',*stations]} for k,r in measurements.items()})
  print('E',[(k,r[1]) for k,r in measurements['R14'].items() if k not in ['length',*stations]])
 return result
def socket():
 errors=[];tiles=[];checks=[]
 for key,rows in motion.items():
  w=key.split('/')[0]
  if w not in ['pistol','huntingRifle']:continue
  v=props[w+'0']
  muzzle=np.array([0,length[w],bore[w]])
  end=v[np.isclose(v[:,1],length[w],atol=.00001)]
  assert abs(v[:,1].max()-length[w])<.00001
  assert np.linalg.norm((end.min(0)+end.max(0))/2-muzzle)<.00001
  for i,m in enumerate(rows):
   if m['prop'] is None:continue
   tip=A(m['prop'][:3])+A(m['prop'][3:]).reshape(3,3)@muzzle
   assert np.linalg.norm(tip-m['points']['muzzle'])<2e-6
   for d,rec in enumerate(table[key][i]):
    errors.append(np.linalg.norm(project[d]@tip*127.5-rec[7:9]))
    assert rec[7:9]==before[key][i][d][7:9]
    if (w,key.split('/')[1],i) not in shots:continue
    raw,x,y,ppm=get(cur,table,key,i,d)
    a=np.asarray(raw)[:,:,3];p=np.rint(np.array([x,y])+1.5*A(rec[7:9])).astype(int)
    j,h=np.nonzero(a>68);dist=np.hypot(h-p[0],j-p[1]).min()
    checks.append(float(dist))
    mxy=(A(m['points']['grip'])+tip)*.5
    u,v=project[d]@mxy
    tile=place((raw,x,y,ppm),348,252,320,u,v)
    mx,my=174+320*(rec[7]/127.5-u),126+320*(rec[8]/127.5-v)
    g=ImageDraw.Draw(tile)
    g.ellipse((mx-5,my-5,mx+5,my+5),outline='#ffbd57',width=1)
    g.text((9,7),dirs[d]+'    '+key.split('/')[1],fill='#fecc84')
    tiles.append(tile)
 assert max(errors)<.006 and len(tiles)==24
 matte(tiles,6,'Trigger, support and flash anchor    /    R14 decoded','Amber circles mark the unmodified in-game flash centres.   Foreshortening and hand occlusion retained.',F/'sockets.jpg')
 print('sockets',len(errors),max(errors),max(checks))
 return dict(checked=len(errors),maxPx=float(max(errors)),lit=len(checks),nearestOpaquePx=checks)
def contacts():
 grid=np.load(O/'sample-hands.npy')
 samples=json.load(open(O/'sample-hands.json'))
 out={};rng=np.random.default_rng(14)
 for w in ['pistol','huntingRifle']:
  v,t=props[w+'0'],props[w+'1']
  a,b,c=v[t].transpose(1,0,2)
  area=np.linalg.norm(np.cross(b-a,c-a),axis=1).astype(float)
  f=t[rng.choice(len(t),220000,p=area/area.sum())]
  tree=cKDTree(np.einsum('ij,ijk->ik',rng.dirichlet(np.ones(3),len(f)),v[f]))
  for take,frames in samples.items():
   if not take.startswith(w+'/'):continue
   track=out[take]=[]
   for step,index in frames:
    row=[step]
    for h in grid[index]:
     nearest=tree.query(h)[0].min()
     overlap=depth(v,t,h).max()
     row.extend([round(float(nearest*1000),2),round(float(overlap),2)])
    track.append(row)
   print(take,'R gap/depth L gap/depth',np.max(track,axis=0)[1:])
 return out
def embedded():
 root=cur.parent;html=(F/'local.html').read_bytes()
 assert base64.b64encode((Path(os.environ['OLD'])/'delivery/private/vault.mp3').read_bytes()) in html
 manifest={}
 for sub in ['human/Vault-*.webp','run/Vault-*.webp','*-Vault.webp']:
  for file in cur.glob(sub):
   key=str(file.relative_to(cur));data=file.read_bytes()
   if data==(base/key).read_bytes():continue
   assert base64.b64encode(data) in html,key
   manifest[key]=hashlib.sha256(data).hexdigest()
 print('verified embedded assets',len(manifest))
 return manifest
if __name__=='__main__':
 measurements=dict(sections=numbers(),sockets=socket(),contacts=contacts())
 (F/'profiles.json').write_text(json.dumps(measurements))
 (F/'embedded.json').write_text(json.dumps(embedded(),indent=1))
