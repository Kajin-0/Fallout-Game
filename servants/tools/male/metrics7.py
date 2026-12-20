"""Validated surface picks and boot/glove trajectories. Old rows stay in evidence6."""
from evidence6 import *
from boots7 import boots,cloud,boot_mask,direction,wrap,axis_weight,support
from contacts import depth,model
import damage
from scipy.spatial import ConvexHull,cKDTree
data={t:(np.load(path/'Vault-keys.npz'),json.load(open(path/'Vault-motion.json')),json.load(open(path/'Vault-layers.json'))) for t,(path,_,_) in methods.items()}
def load_actor(t,k,i):
 db,takes,layers=data[t];key=mapping[k];mat=db[key][i].astype(float)
 q.p=mat[:,:3,3];q.d=mat[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
 return takes[key][i]
def pair(a):return np.round(a,2).tolist()
def distance(x):return round(float(np.linalg.norm(x)),3)
def bootfit():
 board=Image.new('RGB',(3*386,12*272),'#645e59')
 rows=[];legs=[];floor=[];trajectories=[]
 def segment(k,i,h,s,j,a,b,u,v,valid,weight=1):
  if np.linalg.norm(b-a)<1:return
  r=dict(sheet=k,key=i,view=h,side=s,segment=j,valid=int(valid),weight=round(weight,3),source=round(direction(b-a),2))
  for tag in methods:
   deg=direction(v[tag]-u[tag])
   r[tag+'deg']=round(deg,2)
   r[tag]=round(abs(wrap(deg-r['source'])),2)
  legs.append(r)
 def pose(tag,k,i,d,origin):
  row=load_actor(tag,k,i);scale0=scale[k];B=projection(row)[d];cam=basis(row['elevation'])[0][d]
  skin=q.skin()
  pts=joints(q,row['points'])
  def px(x):return origin+x@B.T*scale0
  out={name:px(x) for name,x in pts.items()}
  for side,j in zip('RL',(14,18)):
   ids,groups=cloud(q,j)
   for name,g in zip(('pad','box','shaft'),groups):out[name+side]=px(skin[g].mean(0))
   out['ankle'+side]=px(q.p[j])
   out['outline'+side]=px(skin[ids])
   out['low'+side]=px(skin[ids][skin[ids,2].argmin()])
   out['depth'+side]=float(skin[groups[0]].mean(0)@cam*100)
   out['normal'+side]=-B@q.d[j,:,2]
   out['face'+side]=-float(cam@q.d[j,:,2])
   # Projected outsole patch as a fraction of the shoe hull. This is
   # a visibility proxy. It excludes the far side but ignores cuff overlap.
   base=px(skin[ids[q.v[ids,2]<q.home[j,2]-.067]])
   out['fraction'+side]=ConvexHull(base).volume/ConvexHull(out['outline'+side]).volume if out['face'+side]>0 else 0.
  return out
 def sub(p,j):return {t:r[j] for t,r in p.items()}
 for n,k in enumerate((back,chest)):
  for d,h in enumerate(names):
   origin=fixed(k,d)*1.75
   model={t:pose(t,k,0,d,origin) for t in methods}
   src={key:A(v)*1.75 for key,v in picks[k,d].items()}
   cells=[cell(k,0,d)]
   for t,(_,db,_) in methods.items():
    im,o=art(db[mapping[k]][0][d],t=='R6');dst=Image.new('RGBA',cells[0].size)
    place(dst,*(origin-o*175/127.5),im,175/127.5);cells.append(dst)
   for m,s in enumerate('RL'):
    rule=boots[k][d][m];weight=axis_weight(rule)
    pad,box,shaft=A(rule[:6]).reshape(3,2)
    for j,x in zip(('pad','box','shaft'),(pad,box,shaft)):src[j+s]=x
    reliable=not(k==chest and d in [2,3])
    segment(k,0,h,s,'hip-knee',src['H'+s],src['K'+s],sub(model,'H'+s),sub(model,'K'+s),True)
    segment(k,0,h,s,'knee-pad',src['K'+s],pad,sub(model,'K'+s),sub(model,'pad'+s),np.linalg.norm(src['K'+s]-pad)>=26)
    segment(k,0,h,s,'pad-box',pad,box,sub(model,'pad'+s),sub(model,'box'+s),reliable,weight)
    r=dict(sheet=k,view=h,side=s,refPad=pad.tolist(),refBox=box.tolist(),refShaft=shaft.tolist(),refExposure=rule[-1],confidence=round(weight,3))
    mask=boot_mask(k,d,m)
    shape=support(np.argwhere(mask)[:,::-1])
    for t,p in model.items():
     for label in ('pad','box','shaft','ankle','low','normal'):r[t+label]=pair(p[label+s])
     for label in ('pad','box','shaft'):r[t+label+'Px']=distance(src[label+s]-p[label+s])
     for label in ('face','fraction','depth'):r[t+label]=round(p[label+s],3)
     r[t+'contourPx']=round(float(abs(shape-support(p['outline'+s])).mean()),2)
    rows.append(r)
   r=dict(sheet=k,view=h)
   for t,p in dict(ref=src,**model).items():
    centers=[(p['K'+s]+p['pad'+s])*.5 for s in 'RL']
    r[t+'calfGapPx']=round(max(0.,distance(centers[1]-centers[0])-21),2)
    r[t+'padDyPx']=round(float(p['padL'][1]-p['padR'][1]),2)
    if t!='ref':r[t+'depthDeltaCm']=round(p['depthL']-p['depthR'],2)
   floor.append(r)
   for j,(t,p) in enumerate(dict(ref=src,**model).items()):
    x,y=386*j,272*(n*6+d)
    board.paste(cells[j],(x+12,y+23),cells[j]);g=ImageDraw.Draw(board)
    text(g,(x+6,y+3),t+'   '+h+'   '+('Prone' if n else 'Supine'),14)
    for side,c in zip('RL',('#ffcd65','#68efef')):
     def spot(field):return tuple(np.rint(p[field+side]+[x+12,y+23]).astype(int))
     g.line([spot(j) for j in ['H','K','pad','box']],fill=c,width=1)
     for j in ['H','K','pad','box','shaft']+(['ankle','low'] if t!='ref' else []):
      u,v=spot(j);g.ellipse((u-2,v-2,u+2,v+2),outline='#fff' if j in ('shaft','ankle','low') else c)
     u,v=spot('pad');text(g,(u+3,v),side,10)
 board.save(F/'boot-picks.png')
 variants={kind:dict(np.load(O/('Vault-'+kind+'.npz'))) for kind in ['Entry','Chest','Chunk']}
 for row in json.load(open(F/'terminal.json'))['rows']:
  k,i=row['sheet'],row['key'];p=row['marks'];origin=A(row['origin'])
  model={t:pose(t,k,i,5,origin) for t in methods}
  for t,m in model.items():
   m['belt']=origin+projection(data[t][1][mapping[k]][i])[5]@data[t][0][mapping[k]][i,0,:3,3]*scale[k]
   # The injury rim shares its bind weights with the skin. Project
   # this exact region, excluding airborne pieces and warm facial tones.
   img=methods[t][2]
   take=load_actor(t,k,i)
   kind=('Chunk' if i else None) if k=='Chunk_Death' else ('Chest' if i>=7 else 'Entry' if i>=3 else None)
   rim=None
   if kind:
    part=variants[kind]
    ids=np.unique(part['f'][-len(part['c']):][np.isin(part['c'][:,0],[184,124])])
    points=damage.apply(q,part)[ids]
    rim=origin+points@projection(take)[5].T*scale[k]
   shade=data[t][2]['shadows'].get(mapping[k]+':'+str(i));center=None
   if shade:
    file,x,y,w,h,dx,dy,f=shade[5]
    alpha=A(img(file).crop((x,y,x+w,y+h)))[:,:,3]
    center=pair(origin+(A(nd.center_of_mass(alpha))[::-1]-[dx,dy])*f*scale[k]/127.5)
   r=dict(version=t,sheet=k,key=i,shadowXY=center,rimCenter=pair(np.median(rim,axis=0)) if rim is not None else None,rimBounds=pair([rim.min(0),rim.max(0)]) if rim is not None else None,referenceEdge=p.get('edge'))
   for field in ['belt','head']+[j+s for j in ['H','K','ankle','pad','box','shaft','S','E','W','P'] for s in 'RL']:
    r[field]=None if k=='Chunk_Death' and i and field in ['ER','WR','PR'] else pair(m[field])
   trajectories.append(r)
  for s in 'RL':
   if 'heel'+s not in p:continue
   heel=A(p['heel'+s]);knee=A(p['K'+s])
   # Do not invent toe tips behind the shin. Both early NW strips
   # have few visible pixels between the cuff and the back of the heel.
   active=i>=(10 if k=='Chest_Burst' else 12)
   segment(k,i,'NW',s,'knee-pad',knee,heel,sub(model,'K'+s),sub(model,'pad'+s),distance(knee-heel)>scale[k]*.16)
   if 'toe'+s in p:
    toe=A(p['toe'+s]);fraction=distance(toe-heel)/scale[k]
    segment(k,i,'NW',s,'pad-box',heel,toe,sub(model,'pad'+s),sub(model,'box'+s),active and fraction>=.13,min(1.,(fraction/.22)**2) if active else 0)
 export('boot-surface',rows);export('leg-space',floor);export('leg-signed',legs);export('terminal-surface',trajectories)
 groups={}
 for sheet,items in [('all',legs)]+[(k[0],v) for k,v in split(legs,'sheet')]:
  reliable=[r for r in items if r['valid']]
  groups[sheet]=dict(valid=measured(reliable),bySegment={j:measured(g) for (j,),g in split(reliable,'segment')},
     weightedMean={t:round(float(np.average([r[t] for r in reliable],weights=[r['weight'] for r in reliable])),3) for t in methods},
     worst={t:sorted(reliable,key=lambda r:-r[t])[:4] for t in methods})
 dump('validated-legs',groups)
 print({k:v['valid'] for k,v in groups.items()})
def fingers():
 k='Rifle_Idle';origins=json.load(open(previous/'silhouettes.json'))['origins'][k]
 targets=list(csv.DictReader(open(F/'idle-marks.csv')))
 v,t,_=model('huntingRifle')
 # Distance to dense samples of each prop triangle, in addition to
 # inside depths along three axes. The latter use the actual triangles.
 points=[]
 for a in v[t]:
  n=max(3,int(np.ceil(np.ptp(a,axis=0).max()*740)))
  x,y=np.triu_indices(n+1)
  points.append(a[0]+((y-x)[:,None]*(a[1]-a[0])+x[:,None]*(a[2]-a[0]))/n)
 tree=cKDTree(np.vstack(points))
 marks0=[];sweep=[];digit=[];summary={}
 for i in range(15):
  for tag in methods:
   row=load_actor(tag,k,i);prop=A(row['prop']);kind=row['hands'][0]
   shape,tri,_,g=hands.geometry('Vault',1,kind)
   turn=rot(90+np.rad2deg(hands.spec('Vault',1,kind)[2]))
   world=shape@turn@q.d[7].T+q.p[7]
   xyz=(world-prop[:3])@prop[3:].reshape(3,3)
   r=dict(version=tag,key=i,shape=kind)
   for j,name in enumerate(['palm','index','middle','ring','little','thumb']):
    a=xyz[g==j]
    r[name+'ClosestMm']=round(float(tree.query(a)[0].min()*1000),3)
    r[name+'DepthMm']=round(float(max(depth(v,t,a))),3)
    r[name+'LocalMm']=pair(1000*(a[-(10 if j==5 else 9):] if j else a[48:80]).mean(0))
    if j in range(1,5):r[name+'KnuckleMm']=pair(1000*a[:9].mean(0))
   digit.append(r)
   # Centres of the two distal palm rings at 48 and 74 mm from
   # the wrist. Keep the legacy 73 mm wrist ray in its own table.
   palm=world[g==0][48:80].mean(0)
   for obs0 in targets:
    if obs0['mark']!='PR' or int(obs0['key'])!=i:continue
    d=names.index(obs0['heading']);point=A(origins[names[d]])+projection(row)[d]@palm*scale[k]
    marks0.append(dict(version=tag,key=i,view=names[d],source=obs0['target'],skin=pair(point),error=round(float(np.linalg.norm(point-json.loads(obs0['target']))*100/(scale[k]*1.72)),3)))
 for s in skins:
  values=np.load(O/(s+'-finger.npy'))
  assert len(values)==57
  mesh=hands.geometry(s,1,'rest')[1]
  for i,pts in enumerate(values):
   delta=depth(v,t,np.vstack([pts,pts[mesh].mean(1)]))
   sweep.append(dict(skin=s,key=i/4,vertexDepthMm=round(float(max(delta[:len(pts)])),3),
     centroidDepthMm=round(float(max(delta[len(pts):])),3),nearestMm=round(float(tree.query(pts)[0].min()*1000),3)))
  f=[r for r in sweep if r['skin']==s]
  summary[s]=dict(vertex=max(r['vertexDepthMm'] for r in f),face=max(r['centroidDepthMm'] for r in f),worst=max(f,key=lambda r:max(r['centroidDepthMm'],r['vertexDepthMm'])))
 export('skin-palm',marks0);export('finger-local',digit);export('idle-interkeys',sweep)
 result=dict(skinPalm={t:stats(r['error'] for r in marks0 if r['version']==t) for t in methods},clearance=summary)
 assert len(marks0)==120
 dump('hands',result);print(result)
if __name__=='__main__':
 bootfit()
 fingers()
