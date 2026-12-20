"""Check exact rig samples, ground registration and projected equipment endpoints."""
import review as rv
from review import *
from anatomy import skins
from body import play
import csv,sys
def audit(name):
 q=Rig(name)
 raw=np.load(O/(name+'-keys.npz'))
 track=json.load(open(O/(name+'-motion.json')))
 cells=json.load(open(O/(name+'-table.json')))
 samples=0;worst=0;uv=[];dots=0
 for clip,seq in track.items():
  w,k=clip.split('/')
  m=raw[clip]
  for i,f in enumerate(seq):
   if w=='body':play(q,k,i)
   else:weapon(q,w,k,i)
   q.settle()
   mat=q.matrices()
   mat[:,2,3]-=f['ground']
   assert f['hands']==[q.shapes[5],q.shapes[9]]
   error=np.max(np.abs(m[i]-mat))
   assert error<.000002,(name,clip,i,error)
   worst=max(worst,float(error));samples+=1
   if q.prop:
    _,p,d=q.prop
    assert np.max(abs(p-[0,0,f['ground']]-f['prop'][:3]))<.000002
    assert np.max(abs(d.ravel()-f['prop'][3:]))<.000002
   for d,cell in enumerate(cells[clip][i]):
    points=f['points']
    fields=['muzzle'] if 'muzzle' in points else ['tip','butt'] if 'tip' in points else []
    assert len(cell)==7+2*len(fields)
    for j,field in enumerate(fields):
     v=project[d]@A(points[field])*q.ppm*.75
     uv.append(float(np.linalg.norm(v-cell[7+2*j:9+2*j])))
     dots+=1
 assert samples==572 and max(uv)<.008
 return dict(matrices=samples,maxError=worst,endpoints=dots,maxPixelError=max(uv))
def labels():
 locked=json.load(open(F/'comparison.json'))['shipped']
 rows={}
 old=rv.motion
 for label,src in [('R1',Path(os.environ['B'])/'work'),('R2',O/'prev'),('R3',O)]:
  rv.motion=json.load(open(src/'Vault-motion.json'))
  for k in marks:
   record=[]
   for i,f in enumerate(marks[k]['frames']):
    col=ref[k]['facingAxis']=='column'
    d=single.get(k,i if col else 1)
    idx=0 if col else i
    reg=register(k,idx,d,f)
    for entry,err in reg['percentHeight'].items():
     key=(k,idx,names[d],entry,reg['anchor'])
     rows.setdefault(key,{})[label]=err;record.append(err)
   assert stats(record)==locked[label]['clips'][k]
 rv.motion=old
 assert len(rows)==564 and all(len(v)==3 for v in rows.values())
 with open(F/'distances.csv','w') as file:
  wr=csv.writer(file)
  wr.writerow(['sheet','key','direction','mark','anchor','R1','R2','R3'])
  for key,v in rows.items():wr.writerow([*key,*v.values()])
 with open(F/'worst.csv','w') as file:
  wr=csv.writer(file)
  wr.writerow(['sheet','key','direction','mark','anchor','R1','R2','R3'])
  for k in marks:
   key=max((t for t in rows if t[0]==k),key=lambda t:rows[t]['R3'])
   wr.writerow([*key,*rows[key].values()])
if __name__=='__main__':
 if len(sys.argv)>1:
  for s in sys.argv[1:]:
   report=audit(s);print(s,report,flush=True)
   (F/(s+'-audit.json')).write_text(json.dumps(report,indent=1))
 else:labels()
