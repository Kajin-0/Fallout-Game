"""Independent measurements on the original cells and final decoded plates."""
from validation5 import *
from anatomy import dif
from body import play
from collections import defaultdict
def dump(file,data):
 (F/(file+'.json')).write_text(json.dumps(data,indent=1))
def export(file,rows):
 with open(F/(file+'.csv'),'w') as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
def split(rows,*cols):
 groups=defaultdict(list)
 for r in rows:groups[tuple(r[c] for c in cols)].append(r)
 return groups.items()
def measured(rows):
 return {tag:stats(float(r[tag]) for r in rows) for tag in methods}
def frozen():
 rows=[];summary={}
 for file,size in [('distances',564),('dense',1002)]:
  a,b=[list(csv.DictReader(open(folder/(file+'.csv')))) for folder in (previous,F)]
  assert len(a)==len(b)==size
  cols=['sheet','direction','key','mark','R6']
  assert all(x[c]==y[c] for x,y in zip(a,b) for c in cols)
  worst=sorted(b,key=lambda r:float(r['R6'])-float(r['R7']))
  summary[file]=dict(**measured(b),identicalR6=len(a),regressions=worst[:12])
  for (k,d),group in split(b,'sheet','direction'):
   row=dict(dataset=file,sheet=k,heading=d,n=len(group))
   for tag,m in measured(group).items():
    for stat in ('median','p90','max'):row[tag+stat]=m[stat]
   w=max(group,key=lambda r:float(r['R7'])-float(r['R6']))
   row.update(worstDelta=round(float(w['R7'])-float(w['R6']),3),key=w['key'],mark=w['mark'])
   rows.append(row)
 export('by-heading',rows)
 dump('frozen',summary)
q=Rig('Vault')
def points(k,i,d,origin,unit):
 key=mapping[k]
 for tag,(path,_,_) in methods.items():
  mat=keys[tag][key][i].astype(float)
  q.p=mat[:,:3,3];q.d=mat[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
  row=tracks[tag][key][i]
  pts=joints(q,row['points']);pts['collar']=q.p[2]
  yield tag,{name:origin+projection(row)[d]@p*unit for name,p in pts.items()}
def idle():
 k='Rifle_Idle';key=mapping[k];ppm=scale[k]
 origins=json.load(open(previous/'silhouettes.json'))['origins'][k]
 marks6=defaultdict(dict)
 for line in Path(__file__).with_name('idle6.txt').read_text().splitlines():
  if line.startswith('#'):continue
  h,j,*marks0=line.split();assert len(marks0)==15
  for i,s in enumerate(marks0):
   if s!='-':marks6[h,i][j]=A(s.split(','),float)
 trace=[];rows=[];frames=[]
 for i in range(15):
  frame=Image.new('RGB',(1728,936),'#222321')
  for d,h in enumerate(names):
   origin=A(origins[h]);offset=A([36,18])
   src=Image.new('RGBA',(210,254));src.alpha_composite(cell(k,i,d),tuple(offset))
   cells=[src];a=A(src)[:,:,3]>192
   r=dict(heading=h,key=i)
   targets=marks6[h,i]
   projections=dict(points(k,i,d,origin,ppm))
   for field,t in targets.items():
    row=dict(heading=h,key=i,mark=field,target=t.tolist())
    for tag,p in projections.items():
     row[tag]=round(float(np.linalg.norm(t-p[field])*100/(ppm*1.72)),3)
     row[tag+'xy']=p[field].round(2).tolist()
    trace.append(row)
   for tag,(_,db,_) in methods.items():
    im,o=art(db[key][i][d],tag=='R6')
    dst=Image.new('RGBA',src.size)
    place(dst,*(origin+offset-o*ppm/127.5),im,ppm/127.5)
    cells.append(dst)
    b=A(dst)[:,:,3]>128
    r[tag]=measure(a,b)
   rows.append(r)
   x,y=d%2*864,d//2*312
   for j,(label,img) in enumerate(zip(['Sheet','R6','R7'],cells)):
    base=Image.new('RGBA',src.size,'#696460');base.alpha_composite(img)
    frame.paste(base.crop((18,5,190,169)).resize((286,272),Image.Resampling.LANCZOS),(x+288*j,y+34))
    text(ImageDraw.Draw(frame),(x+288*j+9,y+6),f'{h}    {i:02}     /     {label}',17)
  frames.append(frame)
 movie=ff.write_frames(str(F/'idle-six.mp4'),frames[0].size,fps=4,macro_block_size=1,codec='libx264',output_params=['-threads','2','-crf','14','-movflags','+faststart'])
 movie.send(None)
 for i in [0]*4+list(range(15))+[0]*5:movie.send(frames[i].tobytes())
 movie.close()
 for d,h in enumerate(names):
  board=Image.new('RGB',(864*3,312*5))
  x,y=d%2*864,d//2*312
  for i,frame in enumerate(frames):
   board.paste(frame.crop((x,y,x+864,y+312)),(i%3*864,i//3*312))
  board.save(F/('idle-'+h+'.jpg'),quality=95)
 export('idle-marks',trace)
 data=dict(rows=rows,means=merge(rows),allMarks=measured(trace))
 for field in ('ER','EL','PR','PL'):data[field]=measured([r for r in trace if r['mark']==field])
 data['views']={h:dict(masks=merge([r for r in rows if r['heading']==h]),marks=measured(g)) for (h,),g in split(trace,'heading')}
 dump('idle',data)
def sockets():
 # The moving hand and trigger are no longer coincident. Also score a
 # rigid trigger for both versions with exactly the inherited head anchor.
 k='Rifle_Idle';key=mapping[k]
 rows=[];summary={}
 for i,f in enumerate(marks[k]['frames']):
  row=dict(key=i)
  for tag in methods:
   r=tracks[tag][key][i];p=r['points']
   row[tag+'trigger']=round(float(np.linalg.norm(A(f['grip'])-f['head']-projection(r)[1]@(A(r['prop'][:3])-p['head'])*scale[k])*100/(scale[k]*1.72)),3)
   row[tag+'supportMm']=round(float(np.linalg.norm(A(p['support'])-p['mount'])*1000),4)
  rows.append(row)
 export('trigger',rows)
 for tag in methods:
  frozenRows=list(csv.DictReader(open(F/'distances.csv')))
  for r in frozenRows:
   if r['sheet']==k and r['mark']=='grip':r[tag]=rows[int(r['key'])][tag+'trigger']
  summary[tag]=dict(triggerOnly=stats(r[tag+'trigger'] for r in rows),
   idle=stats(float(r[tag]) for r in frozenRows if r['sheet']==k),full=stats(float(r[tag]) for r in frozenRows))
 dump('rigid-trigger',summary)
def floor():
 # Visible base of neck on original strips in native pixels. The paired
 # ankle-to-toe measurements use the same anatomical endpoints in both bakes.
 neck={back:[[102,149],[49,102],[115,41],[247,34],[292,116],[218,145]],
       chest:[[225,51],[246,113],[209,118],[132,110],[92,112],[128,61]]}
 rows=[];errors0=[];spans=[]
 def add(k,i,h,src,models,unit):
  for side in ('R','L'):
   for start,end in [('H','K'),('K','heel'),('heel','toe')]:
    a=start+side;b=end+side
    if a not in src or b not in src:continue
    def segment(p):
     x,y=A(p[b])-p[a]
     return round(float(np.degrees(np.arctan2(y,x))),2),round(float(np.hypot(x,y)*100/unit),2)
    deg,length=segment(src)
    if length<4:continue
    r=dict(sheet=k,heading=h,key=i,segment=a+'-'+b,refDeg=deg,refLengthCm=length)
    for tag,p in models.items():
     t,l=segment(p)
     r[tag+'deg']=t;r[tag+'lengthCm']=l
     r[tag]=round(abs((t-deg+180)%360-180),2)
    rows.append(r)
 for k in (back,chest):
  for d,h in enumerate(names):
   src={**picks[k,d],'collar':A(neck[k][d])/1.75}
   models=dict(points(k,0,d,fixed(k,d),100))
   add(k,0,h,src,models,100)
   for field,t in src.items():
    r=dict(sheet=k,heading=h,mark=field,target=np.round(t,2).tolist())
    for tag,p in models.items():
     r[tag]=round(float(np.linalg.norm(t-p[field])/1.72),3)
     r[tag+'xy']=p[field].round(2).tolist()
    errors0.append(r)
   for field in ('heelR','heelL','head','heelSpacing','kneeSpacing'):
    r=dict(sheet=k,heading=h,mark=field)
    for tag,p in dict(ref=src,**models).items():
     if field.endswith('Spacing'):
      j='heel' if field=='heelSpacing' else 'K';v=p[j+'L']-p[j+'R']
     else:v=p[field]-(p['HR']+p['HL'])/2
     r[tag]=round(float(np.linalg.norm(v)),2)
    spans.append(r)
 for r in json.load(open(F/'terminal.json'))['rows']:
  add(r['sheet'],r['key'],'NW',r['marks'],{tag:r[tag]['projected'] for tag in methods},scale[r['sheet']])
 export('leg-angles',rows);export('floor-marks',errors0);export('floor-spans-cm',spans)
 data={k:dict(angleDegrees=measured(g),bySegment={s:measured(j) for (s,),j in split(g,'segment')},byHeading={h:measured(j) for (h,),j in split(g,'heading')}) for (k,),g in split(rows,'sheet')}
 for (k,),g in split(errors0,'sheet'):data[k]['markPct']=measured(g)
 dump('floor-detail',data)
def stains():
 layers={t:json.load(open(f/'ground.json')) for t,f in [('R6',previous),('R7',F)]}
 rows=[];seen={};board=Image.new('RGB',(3*440,17*272),'#292722')
 def region(m,color):
  if not m.any():return dict(area=0,centroid=None,bounds=None,islands=0,rgba=None)
  y,x=np.where(m);x-=pools.axis[0];y-=pools.axis[1]
  ids,n=nd.label(m,np.ones((3,3)))
  return dict(area=int(m.sum()),centroid=np.round([x.mean(),y.mean()],2).tolist(),
   bounds=A([x.min(),y.min(),x.max(),y.max()]).tolist(),
   islands=int((np.bincount(ids.ravel())[1:]>=5).sum()),rgba=color.tolist())
 for k,indices in pools.layout.items():
  for i in indices:
   for d,h in enumerate(names):
    matched=single.get(k,d)==d
    row=dict(sheet=k,key=i,heading=h,matched=matched)
    if matched:
     source,_,origin=pools.isolate(k,i,d)
     raw=pools.map_to_floor(source,k,d,d,origin)
     reg=pools.registered(k,raw)
     row['source']=region(reg,np.median(A(cell(k,i,d))[source],axis=0))
     n=sum(r['matched'] for r in rows)
     board.paste(panel(reg,np.zeros_like(reg)),(0,n*272))
     text(ImageDraw.Draw(board),(8,n*272+5),f'{h}    {k}    {i}    {reg.sum()} px',16)
    for j,(tag,(_,db,img)) in enumerate(methods.items()):
     x,y,w,b,dx,dy=layers[tag][mapping[k]+':'+str(i)][d]
     plate=Image.new('RGBA',(pools.W,pools.H));body=Image.new('RGBA',plate.size)
     plate.alpha_composite(img('ground.webp').crop((x,y,x+w,y+b)),tuple(pools.axis-[dx,dy]))
     im,o=art(db[mapping[k]][i][d],tag=='R6')
     body.alpha_composite(im,tuple(pools.axis-o))
     ground=A(plate)[:,:,3]>104
     if tag=='R7':
      if (k,d) in seen:assert not (seen[k,d]&~ground).any(),(k,i,d)
      seen[k,d]=ground
     vis=ground&(A(body)[:,:,3]<=104)
     r=row[tag]=region(vis,np.median(A(plate)[vis],axis=0) if vis.any() else None)
     r['deposited']=int(ground.sum())
     if matched:
      r['historic']=measure(raw,vis);r['registered']=measure(reg,vis)
      board.paste(panel(reg,vis),((j+1)*440,n*272))
      text(ImageDraw.Draw(board),((j+1)*440+8,n*272+5),f'{tag}    {vis.sum()} px    IoU {r["registered"]["iou"]:.3f}',16)
    rows.append(row)
 board.save(F/'stain-edges.png')
 summary=defaultdict(dict)
 for (k,h),g in split(rows,'sheet','heading'):
  summary[k][h]={t:next((r['key'] for r in g if r.get(t,{}).get('area')),None) for t in ('source','R6','R7')}
 means={}
 for (k,),g in split([r for r in rows if r['matched']],'sheet'):
  means[k]={mode:{t:round(float(np.mean([r[t][mode]['iou'] for r in g])),5) for t in methods} for mode in ['historic','registered']}
 dump('deposits',dict(firstVisible=summary,meanIoU=means,rows=rows))
def surfaces():
 import damage
 from camera5 import flight
 contact=[];clearance={}
 for s in skins:
  actor=Rig(s);pieces={}
  for clip,ids in dict(Back=range(4,10),Forward=range(3,6),Supine=[0],Prone=[0],Pool=[0],RiseChest=range(7),RiseBack=range(7),Chest=range(9,19),Chunk=range(11,22)).items():
   for i in ids:
    play(actor,clip,i);actor.settle()
    if actor.blood:
     kind=actor.blood[0]
     if kind not in pieces:pieces[kind]=damage.make(actor,kind)
     part=pieces[kind];v=damage.apply(actor,part);weights=part['w']
    else:v=actor.deform();weights=actor.w
    j=np.argmax(weights,axis=1)
    gloves={side:hands.posed(actor,index)[0] for side,index in [('R',5),('L',9)] if clip!='Chunk' or side=='L'}
    z=min([v[:,2].min()]+[u[:,2].min() for u in gloves.values()])-flight(actor)
    def height(a):return round(float((a[:,2].min()-z)*1000),2) if len(a) else None
    r=dict(skin=s,clip=clip,key=i)
    for label,bones in dict(head=[3],back=[1],hips=[0]).items():r[label]=height(v[np.isin(j,bones)])
    for side,leg,arm in [('R',12,5),('L',16,9)]:
     r['shoulder'+side]=height(v[(j==arm-1)|((j==arm)&(np.linalg.norm(v-actor.p[arm],axis=1)<.135))])
     r['palm'+side]=height(gloves[side]) if side in gloves else None
     r['knee'+side]=height(v[np.isin(j,[leg,leg+1])&(np.linalg.norm(v-actor.p[leg+1],axis=1)<.16)])
     r['shin'+side]=height(v[j==leg+1])
     r['boot'+side]=height(v[np.isin(j,[leg+2,leg+3])])
    contact.append(r)
  data=json.load(open(F/(s+'-contacts.json')))['huntingRifle/Idle']
  def peaks(group):
   return dict(body=max(r['actorMm'] for r in group),right=max(max(r['R']) for r in group),left=max(max(r['L']) for r in group))
  out=clearance[s]=dict(idle=peaks(data[1:14]),seam=peaks([data[0],data[-1]]))
  for tag,(folder,_,_) in methods.items():
   arr=np.load(folder/(s+'-keys.npz'))
   mats=arr['body/Chest'][:,[7,11],:3,:3].astype(float)
   out[tag+'wrist9to10Deg']=dif(mats[9],mats[10]).round(2).tolist()
   if tag=='R7':
    idle=arr['huntingRifle/Idle']
    assert np.array_equal(idle[0],idle[14]) and np.array_equal(idle[0],arr['huntingRifle/Equip'][-1])
 export('support-mm',contact);dump('clearance',clearance)
if __name__=='__main__':
 keys={t:np.load(folder/'Vault-keys.npz') for t,(folder,_,_) in methods.items()}
 tracks={t:json.load(open(folder/'Vault-motion.json')) for t,(folder,_,_) in methods.items()}
 import sys
 for test in sys.argv[1:] or ['frozen','floor','idle','sockets','stains','surfaces']:
  globals()[test]();print(test,'passed',flush=True)
