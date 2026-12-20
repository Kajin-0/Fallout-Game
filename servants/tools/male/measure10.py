"""Independent reference point checks and contact/closure audits."""
from view10 import *
from itertools import combinations
def extremes(points):
 return max(float(np.linalg.norm(a-b)) for a,b in combinations(points,2))
def joints():
 q=Rig('Vault')
 height=float(np.ptp(q.v@project[1,1])*ppm)
 pts={};dots=Image.new('RGB',(2480,1548),'#4c4942')
 for line in (F/'landmarks.txt').read_text().splitlines():
  if not line.strip():continue
  if line in names:
   d=names.index(line);i=0
   continue
  leg,kx,ky,hx,hy,tx,ty,arm,wx,wy=line.split()
  side=1 if leg=='R' else -1;j=14 if leg=='R' else 18
  run(q,i)
  v=q.skin()
  local=q.v-q.home[j]
  foot=(q.v[:,0]*side>0)&(q.v[:,2]<.18)
  heel=foot&(local[:,1]<-.052)&(local[:,2]<-.066)
  toe=foot&(local[:,1]>.19)
  raw=A([kx,ky,hx,hy,tx,ty,wx,wy],float).reshape(4,2)
  xyz=A([q.p[j-1],v[heel].mean(0),v[toe].mean(0),q.p[7 if arm=='R' else 11]])
  modeled=origin+xyz@project[d].T*ppm
  e=np.linalg.norm(modeled-raw,axis=1)
  b=Image.new('RGBA',(248,258),'#474a49' if (i+d)%2 else '#55524c')
  b.alpha_composite(canvas(None,d,i,H[i],True))
  text(b,(4,2),names[d]+str(i)+'    '+leg+' boot   '+arm+' wrist',13)
  g=ImageDraw.Draw(b)
  for l,r in zip(raw,modeled):
   g.line((*l,*r),fill='#feecac')
   x,y=l;g.ellipse((x-3,y-3,x+3,y+3),outline='#ffd53a',width=2)
   x,y=r;g.ellipse((x-2,y-2,x+2,y+2),fill='#56fbec')
  dots.paste(b,(i*248,d*258))
  pts[names[d]+str(i)]=dict(leg=leg,arm=arm,source=raw.tolist(),projected=modeled.round(3).tolist(),error=e.round(3).tolist())
  i+=1
 dots.save(F/'points.jpg',quality=96,subsampling=0)
 e=A([r['error'] for r in pts.values()])
 print('height',height,'mean',e.mean(0),'max',e.max(0))
 for k in range(4):print([(list(pts)[i],round(e[i,k],1)) for i in e[:,k].argsort()[-5:]])
 return dict(height=height,order=['knee','heel','toe','wrist'],keys=pts)
def stretch(q):
 # Compare actual edge lengths to the authored rest mesh. Very short UV
 # edges are too sensitive for a ratio, retain edges >= 12 mm.
 e=np.unique(np.sort(np.vstack([q.faces[:,[i,i-1]] for i in range(3)]),axis=1),axis=0)
 def lengths(v):return np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1)
 e=e[lengths(q.v)>.012];orig=lengths(q.v)
 rows=[]
 for i in range(20):
  run(q,i/2)
  v=q.skin()
  a=lengths(v)/orig;j=a.argmax()
  rows.append([round(float(np.percentile(a,99)),4),round(float(a[j]),4),q.v[e[j,0]].round(4).tolist(),int(np.sum(a>2.5))])
 return rows
def audit(name):
 q=Rig(name);unit=travel(q);table=data(name)
 arcs=[];pads3=[]
 for side,k in [(1,0),(-1,5)]:
  a=[]
  for z in range(-1,3):
   i=(k+z)%10;joint_pose(q,i,'free',values(i));a.append(pad(q,side)[1])
  arcs.append([np.round(a,5).tolist(),round(float(-np.polyfit(np.arange(4),a,1)[0]),6)])
 floor=[];pose=[];knees=[];lift=[];ankles=[]
 for i in range(40):
  run(q,i/4);v=q.skin()
  floor.append(round(float(v[:,2].min()*1000),4))
  pose.append(q.matrices())
  knees.append(1000*(q.p[13,0]-q.p[17,0]))
  ankles.append(1000*(q.p[14,0]-q.p[18,0]))
  lift.append(q.p[0,2])
 for side,k in [(1,0),(-1,5)]:
  patch=[];sole=[];projection=[];shoe=[]
  # Cross-check the analytic contact with actual nearby material points.
  jnt=14 if side==1 else 18
  near=np.linalg.norm(q.v-q.home[jnt]-pivot(q,side),axis=1).argsort()[:12]
  for j in range(-4,9):
   z=j/4
   run(q,k+z)
   point=pad(q,side)+A([0,unit*z,0]);patch.append(point)
   sole.append(point[2]*1000)
   if j%2==0:
    projection.append(project@point*ppm)
    shoe.append(q.skin()[near].mean(0)+A([0,unit*z,0]))
  coords=A(projection)
  pads3.append(dict(surfaceHorizontalMm=round(1000*extremes(A(shoe)[:,:2]),3),surfaceWorldPx=round(max(extremes(A(shoe)@proj.T*ppm) for proj in project),3),travelMm=round(1000*extremes(A(patch)[:,:2]),6),projectionPx=round(max(extremes(d) for d in coords.transpose(1,0,2)),4),heightMm=np.round(sole,3).tolist()))
 pose=A(pose)
 def delta(ps):
  return np.linalg.norm(ps[:,:,:3,3]-np.roll(ps,1,axis=0)[:,:,:3,3],axis=2).max(1)*1000
 def turns(p):
  a=p[:,:,:3,:3];b=a@np.roll(a,1,axis=0).transpose(0,1,3,2)
  return np.rad2deg(np.arccos(np.clip((np.trace(b,axis1=2,axis2=3)-1)/2,-1,1))).max(1)
 errors=[]
 bank=dict(np.load(F/(name+'-run.npz')))
 for w in carries:
  ps=bank[w+'_mat'][:20]
  for j in (5,6,9,10,12,13,14,16,17,18):
   errors.append(abs(np.linalg.norm(ps[:,j,:3,3]-ps[:,j+1,:3,3],axis=1)-q.L[j]).max())
  assert np.allclose(ps[:,12:],bank['free_mat'][:20,12:])
  assert np.max(np.abs(A([r['pads'] for r in table[w][:20]])-A([r['pads'] for r in table['free'][:20]])))<.00001
 assert max(errors)<.00001 and min(knees)>0 and min(ankles)>0 and min(floor)>-.01
 d=delta(pose[::2]);u=turns(pose[::2])
 print(name,'closure',np.round(d[[0,10]]),round(max(d)),'turn',round(max(u)), 'pad',pads3[0]['travelMm'],flush=True)
 return dict(intervalM=unit,rawArc=arcs,patch=pads3,floorMm=floor,pelvisM=np.round(lift,5).tolist(),minKneeLaneMm=min(knees),minAnkleLaneMm=min(ankles),lengthErrorM=max(errors),fullKeyMm=delta(pose[::4]).round(3).tolist(),deltaMm=d.round(3).tolist(),deltaDegrees=u.round(3).tolist(),quarterDegrees=turns(pose).round(3).tolist(),carryDegrees={w:round(float(max(turns(bank[w+'_mat'][:20]))),2) for w in carries},stretch=stretch(q))
if __name__=='__main__':
 (F/'points.json').write_text(json.dumps(joints(),indent=1))
 (F/'geometry.json').write_text(json.dumps({skin:audit(skin) for skin in skins},indent=1))
