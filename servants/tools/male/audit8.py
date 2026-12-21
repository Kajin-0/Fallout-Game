"""Offline density, changeset, support and attachment audit."""
from fit8 import *
from body import play
from camera5 import projection
from anatomy import ground
import hashlib
def cost(base):
 paths=list((base/'art/human').glob('Vault-*.webp'))+list((base/'art').glob('*-Vault.webp'))
 return dict(sheets=len(paths),bytes=sum(p.stat().st_size for p in paths),
             rgbaBytes=sum(int(np.prod(Image.open(p).size))*4 for p in paths))
def run():
 root=Path(os.environ['W7']);r=Rig('Vault')
 assert hashlib.sha256((R/'pistol/Idle.webp').read_bytes()).hexdigest()=='5b233b89a7bc0502dfb375b2876c7925f499949125d14c371383791dac8f2a73'
 assert sheet('Idle').size==(1453,2048)
 assert cuts('Idle')==([0,165,331,485,646,813,972,1134,1292,1453],[0,348,690,1029,1373,1713,2048])
 assert not Path('art/shift-Resident.webp').exists()
 assert hashlib.sha256(Path('art/shift-Vault.webp').read_bytes()).hexdigest()!='30b9f8194ee1151beff2599fe325a86fdc687ceb90cbea4c8f813b22da3474ce'
 locked=0
 for p in (root/'art').rglob('*'):
  if p.is_file() and p.name not in ('shift-Resident.webp','shift-faces.webp','ui_bundled-image-7.webp') and not (p.name.startswith('Vault-') or p.name.endswith('-Vault.webp')):
   assert (p.relative_to(root)).read_bytes()==p.read_bytes(),p
   locked+=1
 checks={'R7':cost(root),'R8':cost(Path('.')),'unchangedArt':locked}
 oldkeys=np.load(O/'prev/Vault-keys.npz');keys=np.load(O/'Vault-keys.npz')
 # Audit the relative pose independently of the sole correction.
 poses=[];maxshift=0;anchors=[];n=0;leg=[]
 for take,frames in motion.items():
  if not take.startswith('pistol/'):
   a,b=oldkeys[take].copy(),keys[take].copy()
   delta=(a[:,0,2,3]-b[:,0,2,3])
   maxshift=max(maxshift,float(np.max(abs(delta))))
   b[:,:,2,3]+=delta[:,None]
   if take in ['body/Prone','body/Pool','body/Forward','body/RiseChest']:
    j=-1 if take=='body/Forward' else 0
    assert np.max(abs(b[j,3,:3,:3]-rot(5.5)@a[j,3,:3,:3]))<.000005
    b[j,3,:3,:3]=a[j,3,:3,:3]
    # Existing boot IK measures the actual plantar support on this mesh.
    residual=abs(a[:,12:]-b[:,12:])
    leg.append(float(residual.max()))
    assert residual.max()<.012,take
    assert abs(a[:,:12]-b[:,:12]).max()<.00001,take
   else:assert np.max(abs(a-b))<.00001,take
   poses.append(take)
  for i,f in enumerate(frames):
   for d,row in enumerate(table[take][i]):
    n+=1
    for marker,loc in [('muzzle',7),('tip',7),('butt',9)]:
     if marker=='butt' and 'tip' not in f['points']:continue
     if marker not in f['points']:continue
     pos=projection(f)[d]@f['points'][marker]*127.5
     anchors.append(float(np.linalg.norm(pos-row[loc:loc+2])))
 checks.update(soleIKMatrix=max(leg),placements=n,anchors=len(anchors),maxSocketPx=max(anchors),nonPistolTakes=len(poses),maxRootCorrectionMm=maxshift*1000)
 assert n==3432 and max(anchors)<.01
 for k in ('Prone','Pool','Supine'):
  play(r,k,0);r.settle()
  v=r.skin();floor=min(v[:,2].min(),hands.combine(r)[0][:,2].min())
  checks[k]={name:round(float((v[r.w[:,ids].sum(1)>.55,2].min()-floor)*1000),3) for name,ids in [('head',[3]),('right',[14,15]),('left',[18,19])]}
  assert max(checks[k].values())<6
 for lhs,rhs in [('body/Forward','body/Prone'),('body/Back','body/Supine'),('body/Prone','body/Pool'),('body/Prone','body/RiseChest'),('body/Supine','body/RiseBack'),('pistol/High','pistol/Idle'),('pistol/Low','pistol/Idle'),('pistol/Idle','pistol/Idle')]:
  assert np.allclose(keys[lhs][-1],keys[rhs][0],atol=.000002),(lhs,rhs)
 checks['ground']=ground('Vault')
 (F/'audit.json').write_text(json.dumps(checks,indent=2))
 print({k:v for k,v in checks.items() if k!='ground'})
if __name__=='__main__':run()
