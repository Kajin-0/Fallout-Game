"""Compare complete walk-to-ready joins, including either endpoint, from stored matrices."""
from anatomy import *
from review import tile,text,place,Image,ImageDraw,names
published=json.load(open(F/'anatomy.json'))
def measure(m):
 p=m[:,:,:3,3]
 world=m[:,:,:3,:3]
 local=world[:,parent].transpose(0,1,3,2)@world
 def step(d):return rnd(dif(d[1:],d[:-1]).max())
 def dist(joints):return rnd(1000*np.linalg.norm(np.diff(p[:,joints],axis=0),axis=-1).max())
 return dict(worldDeg=step(world),localDeg=step(local),ankleMm=dist([14,18]),wristMm=dist([7,11]),rootMm=dist([0]))
def analyze(name):
 old=np.load(O/'prev'/(name+'-keys.npz'))
 new=np.load(O/(name+'-keys.npz'))
 rows=[]
 for w in weapons:
  idle=w+('/Ready' if w=='spear' else '/Idle')
  for i in range(8):
   a,b=[db[w+'/Walk'][i] for db in (old,new)]
   m=np.stack([b,*new[w+'/Stop'+str(i)],new[idle][0]]).astype(float)
   j=14 if i in (2,3,4,5) else 18
   def drift(p):return rnd(1000*np.linalg.norm(np.ptp(p,axis=0)))
   rows.append(dict(item=w,phase=i,R5=measure(np.stack([a,*old[w+'/Stop'+str(i)],old[idle][0]]).astype(float)),R6=measure(m),
     firstSupportMm=drift(m[:3,j,:3,3]),secondSupportMm=drift(m[2:,32-j,:3,3]),
     horizontalMm=max(drift(m[:3,j,:2,3]),drift(m[2:,32-j,:2,3]))))
 return rows
rows={s:analyze(s) for s in skins}
allrows=[r for data in rows.values() for r in data]
summary={version:{f:profile([r[version][f] for r in allrows]) for f in allrows[0][version]} for version in ['R5','R6']}
for key in ['firstSupportMm','secondSupportMm','horizontalMm']:summary[key]=profile([r[key] for r in allrows])
for h in ['96','148','214']:
 summary[h]={}
 for version,src in [('R5',Path(os.environ['R5'])/'proof'),('R6',F)]:
  metrics=json.load(open(src/'anatomy.json'))
  summary[h][version]=max(data['stance'][h]['driftPx']['max'] for data in metrics.values())
(F/'transitions.json').write_text(json.dumps(dict(summary=summary,rows=rows),indent=1))
print(summary)
for skin in ['Vault','T51b']:
 atlas=json.load(open(O/(skin+'-table.json')))
 for w in ['huntingRifle','spear','smg10']:
  panel=Image.new('RGB',(6*308,8*263),'#262b2e')
  for i in range(8):
   keys=[('Walk',i),*[('Stop'+str(i),j) for j in range(4)],('Ready' if w=='spear' else 'Idle',0)]
   for t,(k,j) in enumerate(keys):
    r=atlas[w+'/'+k][j][1]
    box=Image.new('RGBA',(306,261),'#514d48')
    z=.834
    place(box,153-z*r[5],216-z*r[6],tile(r),z)
    text(ImageDraw.Draw(box),(5,238),skin+'   '+w+'    '+k+'   '+str(j),13)
    panel.paste(box,(t*308,i*263))
  panel.save(F/(skin+'-stops-'+w+'.jpg'),quality=94)
cases=[('T51b','smg10/Walk',0),('T51b','huntingRifle/Idle',1),('T51b','huntingRifle/Idle',13),('T51b','pistol223/High',6),('T51b','pistol/Stop2',0),('Combat','smg10/Raise',1),('Metal','huntingRifle/Fire',0),('Vault','spear/Thrust',3),('Vault','body/Forward',3),('T51b','spear/Throw',5)]
out=Image.new('RGB',(6*310,len(cases)*268),'#373029')
for row,(s,k,i) in enumerate(cases):
 entries=json.load(open(O/(s+'-table.json')))[k][i]
 for j,r in enumerate(entries):
  im=tile(r);z=min(304/im.width,239/im.height,1.21)
  box=Image.new('RGBA',(309,267),'#524e49')
  place(box,(309-im.width*z)/2,(240-im.height*z)/2,im,z)
  text(ImageDraw.Draw(box),(8,242),s+'  '+k+'  '+str(i)+'  '+names[j],14)
  out.paste(box,(310*j,row*268))
out.save(F/'residuals.jpg',quality=97)
