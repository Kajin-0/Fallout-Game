"""Recover R1 mesh poses with the archived R1 skinner and compare probe rates."""
from contacts import *
from importlib import util
from functools import lru_cache
B=Path(os.environ['B'])
spec=util.spec_from_file_location('legacy',O/'r1/rig.py')
legacy=util.module_from_spec(spec)
spec.loader.exec_module(legacy)
for name in sys.argv[1:]:
 q=legacy.Rig(name);root=B/'work'
 m=json.load(open(root/(name+'-motion.json')))
 keys=np.load(root/(name+'-keys.npz'))
 out={}
 @lru_cache(None)
 def geo(w):return keys[w+'0'],keys[w+'1']
 for key,rows in m.items():
  w,k=key.split('/')
  if w=='body':continue
  seq=out[key]=[];poses=keys[key]
  for i,frame in enumerate(rows):
   if frame['prop'] is None:continue
   q.rest();q.p=poses[i,:,:3,3].copy()
   q.d=poses[i,:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
   p=frame['points'];T=A(frame['prop']);pivot=T[:3];turn=T[3:].reshape(3,3)
   q.prop=(w,pivot,turn);q.sockets={5:A(p['grip'])};q.notes=p
   if 'support' in p:q.sockets[9]=A(p['support'])
   body=q.deform()
   mesh,tri=geo(w);a=mesh@turn.T+pivot
   fingers=q.w[:,7]+q.w[:,11]>.5
   # R1 hand faces share the costume topology. Exclude the old fingers
   # when comparing stock and sleeve intersections.
   samples=np.vstack([a[::5],a[tri[::6]].mean(1)])
   probe=depth(body,q.faces[~fingers[q.faces].any(1)],samples)
   hand=depth(a,tri,body[fingers])
   seen=visible(body,q.faces,np.empty((0,3),'f'),np.empty((0,3),'i'),a,tri)
   seq.append(dict(key=i,actorMm=round(float(probe.max()),2),actorSamplesOver10=int(sum(probe>10)),samples=len(probe),oldHandMax=round(float(hand.max()),2),coverage=seen))
 (R/'proof'/(name+'-legacy.json')).write_text(json.dumps(out))
 print(name,len(out),sum(map(len,out.values())),flush=True)
