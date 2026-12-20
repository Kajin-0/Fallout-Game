"""Audit stored (not recomputed) matrices and exactly matched action pairs."""
from rig import *
from arms import weapons,pistols
from collections import defaultdict
F=R/'proof';B=Path(os.environ['B'])
skins='Vault Jacket Leather Metal Combat Peasant T51b'.split()
parent=A([0,0,1,2,1,4,5,6,1,8,9,10,0,12,13,14,0,16,17,18])
def rnd(x):return round(float(x),9)
def dif(a,b):
 m=a.swapaxes(-2,-1)@b
 return np.degrees(np.arccos(np.clip((np.trace(m,axis1=-2,axis2=-1)-1)/2,-1,1)))
def angle(a,b):
 a=a/np.maximum(1e-10,np.linalg.norm(a,axis=-1,keepdims=True))
 b=b/np.maximum(1e-10,np.linalg.norm(b,axis=-1,keepdims=True))
 return np.degrees(np.arccos(np.clip((a*b).sum(-1),-1,1)))
def profile(arr):
 a=A(arr)
 return dict(n=len(a),median=rnd(np.median(a)),p95=rnd(np.percentile(a,95)),max=rnd(a.max()))
def analyze(name,src,keys):
 q=Rig(name);db=np.load(src/(name+'-keys.npz'))
 data=json.loads((src/(name+'-motion.json')).read_text())
 out={};allrows=defaultdict(list)
 for clip in keys:
  m=db[clip].astype(float);p=m[:,:,:3,3]
  d=m[:,:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
  local=d[:,parent].transpose(0,1,3,2)@d
  lengths=np.linalg.norm(p[:,1:]-p[:,parent[1:]],axis=-1)
  base=np.linalg.norm(q.home[1:]-q.home[parent[1:]],axis=-1)
  fields={'lengthErrorMm':1000*np.abs(lengths-base),'determinantError':abs(np.linalg.det(d)-1)}
  for kind,joints in [('elbow',[5,9]),('knee',[12,16])]:
   i=A(joints)
   upper=p[:,i+1]-p[:,i];lower=p[:,i+2]-p[:,i+1]
   bend=angle(upper,lower)
   fields[kind+'Flex']=bend
   if kind=='elbow':
    wrist=angle(lower,-d[:,i+2][:,:,:3,2]);fields['wrist']=wrist
    # Weight bearing extension is a different task from aiming or holding.
    limit=A([[85 if frame.get('hands',['',''])[s]=='brace' else 55 for s in [0,1]] for frame in data[clip]])
    fields['wristExcess']=np.maximum(0,wrist-limit)
   else:
    neutral=q.home[i+2]-q.home[i+1]
    fields['ankle']=angle(np.einsum('nlij,lj->nli',d[:,i+2],neutral),lower)
    # Normalized projection on the bend plane, independent of world heading.
    anterior=np.cross(np.cross(upper,lower),upper)
    fields['kneeSide']=angle(-anterior,d[:,i][:,:,:3,1])
  if len(p)>1:
   fields['worldStep']=dif(d[1:],d[:-1])
   fields['localStep']=dif(local[1:],local[:-1])
   fields['handStep']=fields['worldStep'][:,[7,11]]
   fields['ankleStepMm']=1000*np.linalg.norm(np.diff(p[:,[14,18]],axis=0),axis=-1)
  one={}
  for field,a in fields.items():
   assert np.isfinite(a).all(),(clip,field)
   i,j=np.unravel_index(np.argmax(a),a.shape)
   one[field]=[rnd(a.max()),int(i)+int('Step' in field),int(j)]
   allrows[field].extend(a.ravel())
  one['extremeFlexion']=sum(int(np.sum(fields[f+'Flex']>146)) for f in ['elbow','knee'])
  out[clip]=one
 report={}
 for field,a in allrows.items():
  label=max((key for key in keys if field in out[key]),key=lambda k:out[k][field][0])
  report[field]={**profile(a),'worst':[label,*out[label][field][1:]]}
 for field,limit in [('wrist',55),('wristExcess',.01),('localStep',110),('worldStep',110),('ankle',68.1),('kneeSide',90),('kneeFlex',146),('elbowFlex',146)]:
  report[field]['above']=int((A(allrows[field])>limit).sum())
 return {'summary':report,'clips':out}
def transitions(name):
 src=np.load(O/(name+'-keys.npz'))
 def poses(key):
  if key not in cache:cache[key]=src[key].astype(float)
  return cache[key]
 pairs=[];cache={}
 def add(k,i,b,j):
  a=poses(k)[i];c=poses(b)[j]
  step=dif(a[:,:3,:3],c[:,:3,:3])
  pairs.append(dict(takes=[k,i,b,j],maxDeg=rnd(step.max()),bone=int(np.argmax(step)),anklesMm=rnd(1000*np.linalg.norm((a-c)[[14,18],:3,3],axis=1).max()),rootMm=rnd(1000*np.linalg.norm((a-c)[0,:3,3]))))
 for w in weapons:
  draw=w+'/Equip';idle=w+('/Ready' if w=='spear' else '/Idle')
  add(draw,-1,idle,0)
  add(idle,-1,idle,0)
  add(w+'/Walk',-1,w+'/Walk',0)
  for i in range(8):
   add(idle,0,w+'/Walk',i);add(w+'/Walk',i,idle,0)
  for x in weapons:add(draw,0,x+'/Equip',0)
  for route in (['Thrust','Low','Near','Throw'] if w=='spear' else ['High','Low'] if w in pistols else ['Raise','RaiseHigh']):
   attack=w+'/'+route
   add(idle,0,attack,0)
   if route.startswith('Raise'):
    shoot=attack.replace('Raise','Fire')
    add(attack,-1,shoot,0);add(shoot,-1,attack,-1);add(attack,0,idle,0)
   elif route=='Throw':add(attack,-1,draw,0)
   else:add(attack,-1,idle,0)
 for x,y in [('LadderIn','Climb'),('Climb','Climb'),('Climb','LadderOut'),('Forward','Prone'),('Back','Supine'),('Prone','RiseChest'),('Supine','RiseBack'),('Forward','Pool')]:
  add('body/'+x,-1,'body/'+y,0)
 return pairs
def gait(name,offsets):
 ppm=123 if name=='T51b' else 127.5
 m=json.load(open(O/(name+'-motion.json')))['spear/Walk']
 out={}
 for size in (96,148,214):
  scale=size*(1 if name=='T51b' else .94)/232.5
  drift=[];delta=[];uncorrected=[]
  for d,v in enumerate([[42,-40],[84,0],[42,40],[-42,40],[-84,0],[-42,-40]]):
   step=A(v)/(8 if size==96 else 4)
   for mid,foot in [(0,'bootB'),(4,'bootA')]:
    path=[];raw=[]
    for t in [-1,0,1]:
     i=(mid+t)%8
     p=A(m[i]['points'][foot]);offset=offsets[d][i]
     point=t*step+project[d]@p*ppm*scale
     adjust=A(offset[1:])*scale-offset[0]*step
     adjust*=min(1,scale*232.5*.043/max(.001,np.linalg.norm(adjust)))
     path.append(point+adjust);raw.append(point);delta.append(np.linalg.norm(adjust))
    drift.append(np.linalg.norm(np.ptp(path,axis=0)))
    uncorrected.append(np.linalg.norm(np.ptp(raw,axis=0)))
  out[size]={'driftPx':profile(drift),'withoutOffsets':profile(uncorrected),'offsetPx':profile(delta)}
 return out
def ground(name):
 # Compare planted palms, soles and phase changes directly in world space.
 q=Rig(name)
 keys=np.load(O/(name+'-keys.npz'));poses=json.load(open(O/(name+'-motion.json')))
 result={}
 for k,frames in [('body/RiseChest',range(2,8)),('body/RiseBack',range(2,11)),('spear/Thrust',[3,4]),('huntingRifle/Fire',range(8)),('smg10/Fire',range(9)),('spear/Walk',range(8)),('body/Climb',range(8))]:
  rows=[];raw=keys[k]
  for i in frames:
   sample=poses[k][i];q.p=raw[i,:,:3,3].copy()
   q.d=raw[i,:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
   v=q.skin()
   pressures=[]
   for j in (12,16):
    u=v[q.w[:,j+2:j+4].sum(1)>.65]
    floor=u[:,2].min();contact=u[u[:,2]<floor+.006]
    pressures.append({'minMm':rnd(floor*1000),'patch':contact.mean(0).round(5).tolist()})
   palms=[]
   for j,side,kind in zip((5,9),(1,-1),sample['hands']):
    a=hands.spec(q.name,side,kind)[2]+np.pi/2
    F=q.d[j+2]@rot(-np.rad2deg(a))
    palm=hands.geometry(q.name,side,kind)[0]@F.T+q.p[j+2]
    palms.append({'shape':kind,'minMm':rnd(1000*palm[:,2].min())})
   # Coarse segment mass proxy, intended only to diagnose transitions.
   center=.49*q.p[[0,1,2]].mean(0)+.08*q.p[3]+.11*q.p[[5,6,7,9,10,11]].mean(0)+.32*q.p[[12,13,14,16,17,18]].mean(0)
   rows.append(dict(key=i,soles=pressures,palms=palms,kneeMm=[rnd(v[q.w[:,j:j+2].sum(1)>.65,2].min()*1000) for j in (12,16)],massProxy=center.round(4).tolist()))
  result[k]=rows
 return result
def main():
 report={};plants=json.loads(Path('engine/frames.js').read_text().split('const humanPlants=')[1].split(';')[0])
 for name in skins:
  same=[k for k in json.load(open(O/'prev'/(name+'-motion.json'))) if k.split('/')[0] in weapons+['body']]
  full=list(json.load(open(O/(name+'-motion.json'))))
  report[name]={'R3':analyze(name,O/'prev',same),'R4Shared':analyze(name,O,same),'R4All':analyze(name,O,full),'joins':transitions(name),'stance':gait(name,plants[name]),'ground':ground(name)}
  a=report[name]['R4All']['summary']
  # The registered Metal walk carries up to 1.89e-5 rounding and scale
  # error in its toe basis. Preserve the measured source tolerance.
  inherited=report[name]['R3']['summary']['determinantError']['max']
  assert a['lengthErrorMm']['max']<.01 and a['determinantError']['max']<=max(.00001,inherited+.000001)
  print(name,'max wrist, local step, limb error',*[a[k]['max'] for k in ('wrist','localStep','lengthErrorMm')],flush=True)
 (F/'anatomy.json').write_text(json.dumps(report,indent=1))
if __name__=='__main__':main()
