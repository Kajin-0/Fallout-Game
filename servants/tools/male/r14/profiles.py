"""Matched profile study. Keep reference landmarks distinct from animated pivots."""
from r14.audit import *
from flight import render_prop
from r14.reel import label
landmarks=json.load(open(R/'profile_targets.json'))['tracks']
data={}
tiles=[]
examples=[('Shot1',2,'pistol/High',2,171,[185,156],[245,134],65),
          ('Shot2',0,'pistol/Low',2,179,[176,149],[239,151],65),
          ('Rifle_Walk',0,'huntingRifle/Walk',0,170,None,None,188),
          ('Rifle_Shot1',2,'huntingRifle/Raise',2,183,None,None,188),
          ('Rifle_Burst',0,'huntingRifle/Fire',0,174,None,None,187),
          ('Rifle_Idle',6,'huntingRifle/Idle',6,107,None,None,None)]
for source,j,key,i,ppm,grip,muzzle,extent in examples:
 w=key.split('/')[0]
 a=ref(source,j,1)
 if grip is None:
  sourcepts=landmarks[source]['frames'][j]
  grip=sourcepts.get('grip');muzzle=sourcepts.get('muzzle')
  if grip is None or muzzle is None:continue
 pose=motion[key][i];g=np.array(grip);delta=np.array(muzzle)-g
 raw=get(base,before,key,i,1)
 predicted=project[1]@np.array(pose['points']['grip'])
 result={'ppm':ppm,'reference':delta.tolist(),'spanEstimate':extent}
 entries=[(a,g[0],g[1],ppm)]
 for root,t,tag,src in [(base,before,'R13',oldprops),(cur,table,'R14',props)]:
  im,u,v,r=get(root,t,key,i,1)
  entries.append((im,u+predicted[0]*r,v+predicted[1]*r,r))
  trans=np.array(pose['prop'][3:]).reshape(3,3)
  forward=project[1]@trans;axis=forward[:,1]/np.linalg.norm(forward[:,1])
  cross=axis[::-1]*[1,-1]
  vertices,faces=src[w+'0'],src[w+'1']
  vector=ppm*project[1]@A(pose['points']['muzzle'])-ppm*predicted
  stations={'under':.204,'front':.265} if w=='pistol' else {'butt':-.256,'wrist':-.075,'action':.138,'fore':.402,'barrel':.654}
  result[tag]=dict(gripToMuzzlePx=np.round(vector,2).tolist(),errorPx=np.round(vector-delta,2).tolist(),
     axialSpanPx=round(float(ppm*np.ptp(vertices@forward.T@axis)),2),
     depthPx={k:round(float(ppm*np.ptp(section(vertices,faces,y)@forward.T@cross)),2) for k,y in stations.items()})
 data[source]=result
 for j,e in enumerate(entries):
  density=645 if w=='pistol' else 347
  offset=(.145,-.075) if w=='pistol' else (.14 if source=='Rifle_Walk' else .22, -.10 if source!='Rifle_Walk' else .046)
  tile=place(e,480,228,density,*offset)
  label(tile,(10,8),source+'    '+['Supplied','R13','R14'][j],14,'#f8dd95')
  tiles.append(tile)
 print(source,delta.tolist(),result['R14'])
matte(tiles,3,'Profiles     /     visible grip, trigger, support and muzzle','E   •   same scale about the hand across each row     /     flash excluded from measurements     /     original sheet lighting',F/'profiles.jpg')
tiles=[]
for w in ('pistol','huntingRifle'):
 for j,src in enumerate([oldprops,props]):
  scale=1150 if w=='pistol' else 545
  model=[src[w+str(x)] for x in range(3)]
  im,x,y=list(render_prop(model,ppm=scale))[1]
  tile=place((im,x,y,scale),700,350,scale,.13 if w=='pistol' else .263,-.045)
  label(tile,(16,14),['R13','R14'][j],19,'#fdda97')
  tiles.append(tile)
matte(tiles,2,'Rigid meshes     /     same camera and light, hands removed','R13 left, R14 right     •     fixed magnification across each row',F/'unoccluded.jpg')
# Body sections at central lower waistband, high hip, inseam and thigh.
r=np.load(O/'before.npz')
for j,v in enumerate([r['v'],np.load(O/'Vault-skin.npz')['v']]):
 x,y,z=v.T*1000
 row={}
 for h in (1090,990,915,840,755,665,540):
  sel=(abs(x)<252)&(abs(z-h)<8)
  width=np.ptp(x[sel]);depth=np.ptp(y[sel])
  row[h]=np.round([width,depth,np.ptp(x[sel&(x>0)])],1).astype(float).round(1).tolist()
 row['riseRatio']=round(row[915][0]/row[1090][0],3)
 data['bind'+str(j)]=row
 print('bind',j,row)
for d in range(6):
 samples=[(ref('Idle',0,d),*anchors[str(d)],180),get(base,before,'pistol/Idle',0,d),get(cur,table,'pistol/Idle',0,d)]
 out=data[dirs[d]]=[]
 for e in samples:
  im=place(e,220,360,180,0,-.84)
  a=np.asarray(im)[:,:,3]>120
  y,x=np.nonzero(a)
  gaps=[int((~a[i,92:128]).sum()) for i in range(182,250)]
  out.append([int(np.ptp(y)+1),next((i+182 for i,c in enumerate(gaps) if c>=2),0),gaps[18],gaps[29],measure(im)])
(F/'measurements.json').write_text(json.dumps(data,indent=1))
