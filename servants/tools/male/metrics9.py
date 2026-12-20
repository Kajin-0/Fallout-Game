"""Measurements on decoded plates. One registration per sheet row, fixed scale.
Separate hand-traced equipment from the supplied alpha, use depth IDs on bakes.
"""
from fit9 import *
from bake import lib,ptr
from scipy import ndimage as nd
import csv
# Ear centre and nose tip picked independently at 2–6x on the registered
# decoded images. No picks for hidden features. Precision about 1-2 px.
profile={
 1:[(90,49,115,49),(95,48,118,49),(94,47,118,47)],
 2:[(81,50,103,60),(80,48,105,58),(82,47,106,56)],
 3:[(101,51,78,59),(100,47,76,60),(103,46,79,57)],
 4:[(88,51,63,50),(83,48,60,50),(84,47,61,49)]}
# Six traces on the 180 px/m comparison, foot zero at (90,320).
traces=[
 [(134,183),(149,183),(149,244),(144,248),(134,244),(132,210),(137,209),(140,199),(141,189)],
 [(60,206),(62,194),(81,196),(81,200),(103,199),(108,257),(94,258),(81,252),(79,214),(63,212)],
 [(36,181),(44,183),(51,192),(53,250),(43,248),(34,238),(32,197)],
 [(28,162),(37,151),(40,153),(40,165),(51,151),(52,160),(40,176),(40,222),(30,226)],
 [],[(126,164),(135,163),(142,170),(143,177),(156,173),(156,185),(143,190),(141,221),(133,222)]]
# Centreline along the outer slide between the tang and muzzle. Skip
# west (fully hidden) and the NW view with a partially hidden slide.
barrel=[((148,184),(146,245)),((101,200),(105,255)),((45,185),(49,248)),((35,157),(34,222)),None,None]
def equipment_masks(prev):
 root=O/'prev' if prev else O
 data=json.load(open(root/'Vault-motion.json'))['pistol/Idle'][0]
 sample=np.load(root/'Vault-keys.npz')
 q=Rig('Vault')
 if prev:
  proof=np.load(O/'R8-evaluated.npz')
  q.v=proof['v'];q.w=proof['w']
 pose=sample['pistol/Idle'][0]
 q.p=pose[:,:3,3];q.d=pose[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
 for j,kind in zip([5,9],data['hands']):
  q.shapes[j]=kind
  q.frames[j]=q.d[j+2]@rot(-90-np.rad2deg(hands.spec('Vault',1 if j==5 else -1,kind)[2]))
 if prev:
  from importlib.util import spec_from_file_location,module_from_spec
  spec=spec_from_file_location('oldHands',Path(os.environ['W8'])/'tools/male/hands.py')
  oldHands=module_from_spec(spec);spec.loader.exec_module(oldHands)
  h,t,_=oldHands.combine(q)
 else:h,t,_=hands.combine(q)
 pos=A(data['prop'][:3]);turn=A(data['prop'][3:]).reshape(3,3)
 verts=np.vstack([q.skin(),h]);part=sample['pistol0']@turn.T+pos
 v=np.ascontiguousarray(np.vstack([verts,part])*180/127.5,'f')
 body=np.vstack([q.faces,t+len(q.v)])
 fs=np.ascontiguousarray(np.vstack([body,sample['pistol1']+len(verts)]),'i')
 rows=[]
 for d in range(6):
  mask=np.zeros((512,512),'B')
  lib.matte(ptr(v),len(v),ptr(fs),len(body),len(fs),ptr(cams),d,ptr(mask))
  rows.append((mask[46:401,166:346]==2,[project[d]@data['points'][j]*180+[90,320] for j in ('butt','muzzle')]))
 return rows
def source_mask(d):
 m=Image.new('L',(180,355))
 if traces[d]:ImageDraw.Draw(m).polygon(traces[d],fill=255)
 return A(m)>0,barrel[d]
def canvas(data):
 b=Image.new('RGBA',(180,355))
 paint(b,90,320,data,180)
 return b
def describe(data,gear,d,index):
 im=canvas(data);r,g,b,a=A(im,float).transpose(2,0,1)
 y,x=np.indices(a.shape)
 gun,line=gear
 mask=(a>=140)&~gun
 Y,X=np.where(mask)
 top=Y.min()
 def span(m):
  v=x[mask&m];return int(np.ptp(v)+1) if len(v) else None
 def center(m):
  x0=x[mask&m];y0=y[mask&m]
  return [round(float(np.median(x0)),1),round(float(np.median(y0)),1)] if len(x0) else None
 points={'crown':center(y<top+4)}
 if d in profile:
  earX,earY,noseX,noseY=profile[d][index]
  points.update(ear=[earX,earY],nose=[noseX,noseY])
 belt=mask&(y>126)&(y<170)&(r>1.31*b)&(g>.65*r)&(abs(x-90)<34)&(r>57)
 beltgroups,labels=nd.label(belt,np.ones((3,3)))
 belt=beltgroups==(1+np.argmax(np.bincount(beltgroups.ravel())[1:]))
 points['belt']=center(belt)
 skin=(r>b*1.33)&(r>88)&(g<r*.84)
 hair=mask&(y<top+32)&(r<84)&(r>b*.95)
 trim=mask&(y>49)&(y<168)&(abs(x-90)<34)&(r>75)&(g>r*.695)&(b<g*.79)
 suit=mask&(y>81)&(y<255)&(b>r*1.45)
 bins={'face':mask&skin&(y<top+52)&(y>top+11)&(abs(x-90)<28)&~trim,
       'suit':suit,'trim':trim,'hair':hair,'boot':mask&(y>285)&(r>b*1.03)}
 for part,zone in [('handLeftOfImage',x<(86 if d==1 else 75)),('handRightOfImage',x>(95 if d==4 else 106))]:
  if (d==1 and part=='handRightOfImage') or (d==4 and part=='handLeftOfImage'):continue
  where=mask&zone&skin&(y>143)&(y<227)&~belt
  groups,n=nd.label(where,np.ones((3,3)))
  if n:
   largest=groups==(1+np.argmax(np.bincount(groups.ravel())[1:]))
   if largest.sum()>=35:points[part]=center(largest)
 for side,m in [('left',x<90),('right',x>=90)]:
  boot=bins['boot']&m
  if d in [1,4]:
   points['nearBoot']=center(bins['boot']&(y>309))
  elif boot.sum()>54:points[side+'Boot']=center(boot)
 widths=dict(skull=span((y>top+6)&(y<top+22)),shoulder=span((y>=93)&(y<98)),
             elbows=span((y>=113)&(y<125)),belt=span(belt),legs=span((y>=261)&(y<267)))
 color={}
 for key,m in bins.items():
  if m.sum()<28:continue
  pix=A(im)[m,:3];l=pix@A([.2126,.7152,.0722])
  color[key]=dict(rgb=np.round(pix.mean(0),1).tolist(),lumaSD=round(float(l.std()),1),n=len(pix))
 if line is not None:
  u,v=A(line[1])-line[0]
  line=dict(degFromDown=round(float(np.degrees(np.arctan2(u,v))),2),length=round(float(np.hypot(u,v)),2))
 row=dict(height=int(np.ptp(Y)+1),widths=widths,points=points,colors=color,barrel=line)
 return row,mask
def iou(a,b):return round(float((a&b).sum()/(a|b).sum()),4)
def check():
 masks=[list(map(source_mask,range(6))),equipment_masks(True),equipment_masks(False)]
 results={}
 proof=Image.new('RGB',(6*180,3*355),'#565450')
 for col,d in enumerate(order):
  row=results[names[d]]={}
  for i,(key,data) in enumerate(zip(('sheet','R8','R9'),stages(d))):
   props,mask=describe(data,masks[i][d],d,i);row[key]=props
   if i==0:baseline=mask
   else:props['IoU']=iou(mask,baseline)
   m=np.zeros((355,180,3),'B');m[baseline]=[175,76,59];m[mask]=[46,154,145];m[baseline&mask]=[223,214,192]
   for x,y in props['points'].values():
    m[int(y)-2:int(y)+3,int(x)-2:int(x)+3]=[61,93,211]
   proof.paste(Image.fromarray(m),(col*180,i*355))
   text(ImageDraw.Draw(proof),(col*180+5,i*355+5),names[d]+' '+key,14)
  common=set.intersection(*(set(v['points']) for v in row.values()))
  for key in ['R8','R9']:
   props=row[key]
   props['percentHeight']={k:round(float(np.linalg.norm(A(props['points'][k])-row['sheet']['points'][k])/row['sheet']['height']*100),2) for k in sorted(common)}
   print(names[d],key,props['height'],props['IoU'],props['percentHeight'],props['barrel'])
 proof.save(F/'masks.png')
 (F/'neutral.json').write_text(json.dumps(results,indent=2))
 # A separate full-alpha comparison over the nine supplied exposures.
 # Use sole silhouettes only for translation. The inferred tail has no target.
 with (F/'idle.csv').open('w') as stream:
  w=csv.writer(stream);w.writerow(['heading','key','source','R8 IoU incl gun','R9 IoU incl gun','R9 atlas height'])
  for d in order:
   for i in range(11):
    def register(data):
     im,u,v,ppm=data
     b=Image.new('RGBA',(330,380))
     a=A(im)[:,:,3];y,x=np.where(a>140)
     edge=x[y>y.max()-.197*ppm]
     paint(b,165,356,(im,(edge.min()+edge.max())*.5,y.max(),ppm),180)
     return A(b)[:,:,3]>140,int(np.ptp(y)+1)
    oldm,_=register(frame(old['pistol/Idle'][i][d],True))
    newm,h=register(frame(table['pistol/Idle'][i][d]))
    scores=['','']
    if i<9:
     original,_=register(source('Idle',i,d))
     scores=[iou(m,original) for m in [oldm,newm]]
    w.writerow([names[d],i,'observed' if i<9 else 'inferred',*scores,h])
if __name__=='__main__':check()
