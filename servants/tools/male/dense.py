"""Additional manually picked cells, independent of the frozen 564 distances."""
from sources4 import *
import csv
fields='head SR SL ER EL WR WL PR PL HR HL KR KL heelR heelL toeR toeL muzzle butt'.split()
def examples():
 for row in Path(__file__).with_name('landmarks4.txt').read_text().splitlines():
  if not row or row.startswith('#'):continue
  k,d,n,*marks=row.split()
  assert len(marks)==len(fields),row
  yield k,names.index(d),int(n),{key:A(value.split(','),float)*(192/pistolPPM[k] if k in shots else 1) for key,value in zip(fields,marks) if value!='-'}
def joints(q,points):
 pts={key:q.p[j] for key,j in zip('SR SL ER EL WR WL HR HL KR KL'.split(),[5,9,6,10,7,11,12,16,13,17])}
 pts.update({k:A(points[k]) for k in ['head','muzzle','butt'] if k in points})
 for j,side in [(14,'R'),(18,'L')]:
  pts['heel'+side]=q.p[j]+q.d[j]@A([0,-.047,-.073])
  pts['toe'+side]=q.p[j]+q.d[j]@A([0,.159,-.062])
  a=7 if j==14 else 11
  pts['P'+side]=q.p[a]-.073*q.d[a][:,2]
 return pts
def near_side(k,d,i):
 # Conservative visibility subset. Use only unobstructed arm segments,
 # excluding the missing side in Chunk and the hidden far shoulder.
 if k.startswith('LavStill'):return 'ER PR EL PL' if d in (1,4) else 'PR PL'
 if k in ('Chunk_Death','Chest_Burst'):return 'EL WL PL'
 if d==1:return 'SR ER WR PR'
 if d==4:return 'SL EL WL PL'
 if k.startswith('Rifle'):return 'ER WR PR PL'
 return 'ER WR PR EL WL PL'
def audit():
 q=Rig('Vault');pred={};centers={};rows=[];sets=list(examples())
 for tag,path in [('R4',O/'prev'),('R5',O)]:
  poses=np.load(path/'Vault-keys.npz')
  data=json.load(open(path/'Vault-motion.json'))
  for k,d,i,marks in sets:
   name,n=lookup(k,i);mat=poses[name][n].astype(float)
   q.p=mat[:,:3,3];q.d=mat[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
   p=joints(q,data[name][n]['points'])
   for mark,target in marks.items():
    xyz=projection(data[name][n])[d]@p[mark]*100
    pred[tag,k,d,i,mark]=xyz
    if mark in ('head','HR','HL','heelR','heelL','SR','SL'):
     centers.setdefault((k,d),[]).append(target-xyz)
 prior=json.load(open(Path(os.environ['R4'])/'proof/dense.json'))['origins']
 origin={(k,d):A(prior[k+' '+names[d]]) for k,d in centers}
 for k,d,i,marks in sets:
  for key,target in marks.items():
   r=dict(sheet=k,key=i,direction=names[d],mark=key,visibleArm=key in near_side(k,d,i).split(),x=target[0],y=target[1])
   for tag in ['R4','R5']:
    pos=pred[tag,k,d,i,key]+origin[k,d]
    r[tag]=round(float(np.linalg.norm(target-pos)/1.72),3)
    r[tag+'xy']=np.round(pos,2).tolist()
   rows.append(r)
 def summarize(rs):
  return {t:dict(**stats([r[t] for r in rs]),worst=max(rs,key=lambda r:r[t])) for t in ['R4','R5']}
 groups={'all':summarize(rows)}
 for k in dict.fromkeys(r['sheet'] for r in rows):groups[k]=summarize([r for r in rows if r['sheet']==k])
 for key,part in [('arms','SR SL WR WL PR PL ER EL'),('feet','heelR heelL toeR toeL KR KL'),('weapons','muzzle butt')]:
  groups[key]=summarize([r for r in rows if r['mark'] in part.split()])
 for k in ['all',*dict.fromkeys(r['sheet'] for r in rows)]:
  items=[r for r in rows if r['visibleArm'] and (k=='all' or k==r['sheet'])]
  if items:groups[k+' visible']=summarize(items)
 with open(F/'dense.csv','w') as f:
  w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
 (F/'dense.json').write_text(json.dumps(dict(groups=groups,origins={k+' '+names[d]:a.tolist() for (k,d),a in origin.items()},cells=len(sets)),indent=1))
 for k,g in groups.items():print(k,*[(v['n'],v['median'],v['p90']) for v in g.values()])
if __name__=='__main__':audit()
