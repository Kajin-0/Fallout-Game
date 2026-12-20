"""Use the same endpoints from anatomy.json for both generations. Run from servants with the bake environment."""
from anatomy import *
from review import tile,text,place,Image,ImageDraw,names
published=json.load(open(F/'anatomy.json'))
def analyze_pair(name):
 old=np.load(B/'work'/(name+'-keys.npz'))
 oldpos=json.load(open(B/'work'/(name+'-motion.json')))
 unwrap={k:old[k].astype(float) for k in oldpos}
 joined=[]
 for r in published[name]['joins']:
  x,i,y,j=r['takes']
  if x not in unwrap or y not in unwrap:continue
  a=unwrap[x][i];b=unwrap[y][j]
  angles=dif(a[:,:3,:3],b[:,:3,:3])
  joined.append(dict(takes=r['takes'],R1=[rnd(angles.max()),rnd(1000*np.linalg.norm((a-b)[[14,18],:3,3],axis=1).max())],R2=[r['maxDeg'],r['anklesMm']]))
 gait={}
 for h in (96,148,214):
  delta=[]
  for d,m in enumerate([[42,-40],[84,0],[42,40],[-42,40],[-84,0],[-42,-40]]):
   for i,foot in ((0,'bootB'),(4,'bootA')):
    s=(123 if name=='T51b' else 127.5*.94)*h/232.5
    pos=[A(m)*t/4+project[d]@A(oldpos['spear/Walk'][(i+t)%8]['points'][foot])*s for t in [-1,0,1]]
    delta.append(np.linalg.norm(np.ptp(pos,axis=0)))
  gait[h]={'R1':profile(delta),'R2':published[name]['stance'][str(h)]['driftPx']}
 return dict(stance=gait,commonEndpoints=joined)
out={s:analyze_pair(s) for s in skins}
(F/'transitions.json').write_text(json.dumps(out,indent=1))
for h in (96,148,214):print('peak stance',h,[max(val['stance'][h][key]['max'] for val in out.values()) for key in ['R1','R2']])
for key in ['R1','R2']:
 js=[r for val in out.values() for r in val['commonEndpoints']]
 print(key,len(js),profile([r[key][0] for r in js]),'over 110',sum(r[key][0]>110 for r in js),max((r[key][0],r['takes']) for r in js),profile([r[key][1] for r in js]))
cases=[('T51b','smg10/Walk',0),('T51b','laserRifle/Idle',1),('T51b','laserRifle/Idle',13),('T51b','pistol223/High',6),('T51b','pistol/Walk',3),('Combat','laserRifle/Raise',4),('Metal','huntingRifle/Fire',0),('Vault','spear/Thrust',8)]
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
