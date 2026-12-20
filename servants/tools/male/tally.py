"""Aggregate geometry flags, recording the actual worst cases and sample counts."""
from anatomy import *
def probes(records):
 counts=[a for _,a in records]
 size=sum(a['samples'] for a in counts)
 worst=max(records,key=lambda row:row[1]['actorSamplesOver10'])
 field=['actorMm','actorSamplesOver10','samples','key']
 return {'n':len(records),'probeVertices':size,'above10RatePct':rnd(100*sum(a['actorSamplesOver10'] for a in counts)/size),
         'mostFlags':[worst[0],{k:worst[1][k] for k in field}]}
def deployed():
 result={}
 for name in skins:
  records=json.load(open(F/(name+'-contacts.json')))
  old=json.load(open(Path(os.environ['R6'])/'proof'/(name+'-contacts.json')))
  cases=[(k,a) for k,l in records.items() for a in l]
  original=[(k,a) for k,l in old.items() if k in records for a in l]
  shared=[p for p in cases if p[0] in old]
  assert [(k,a['key']) for k,a in shared]==[(k,a['key']) for k,a in original]
  exposure={}
  for w in weapons:
   rows=[(k,a['key'],d,n) for k,a in cases if k.startswith(w+'/') for d,n in enumerate(a['coverage'])]
   ratio,k,i,d,samples=min((v[1]/v[0],k,i,d,v[1]) for k,i,d,v in rows)
   exposure[w]=dict(poses=len(rows),minVisiblePct=rnd(100*ratio),worst=[k,i,d,samples],minPixels=min(n[1] for _,_,_,n in rows))
  grip=[(max(a[s][1:]),k,a['key'],s) for k,a in cases for s in 'RL']
  full=[(max(a[s]),k,a['key'],s) for k,a in cases for s in 'RL']
  cylinder=[v for k,a in cases for s in 'RL' if s+'Cylinder' in a for v in a[s+'Cylinder'][1:]]
  result[name]=dict(before=probes(original),after=probes(shared),all=probes(cases),exposure=exposure,
   fingers=profile([x[0] for x in grip]),fingerMax=max(grip),handMax=max(full),cylinderMin=min(cylinder),nearestPerDigit=profile(cylinder),
   over10=sum(a[s+'Over10'] for _,a in cases for s in 'RL'))
  print(name,result[name]['before']['above10RatePct'],result[name]['after']['above10RatePct'],max(grip),min(v['minPixels'] for v in exposure.values()))
 (F/'contact-summary.json').write_text(json.dumps(result,indent=2))
if __name__=='__main__':deployed()
