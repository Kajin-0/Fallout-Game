"""Independent masks and the 41 observed terminal cells. Pixels in source units."""
from study5 import *
from overlays import art,prev,panel,oldpage
from mattes import mask
from anatomy import skins
from scipy import ndimage as nd
import csv
previous=Path(os.environ['R4'])/'proof'
methods={'R4':(O/'prev',prev,oldpage),'R5':(O,table,page)}
def measure(a,b):
 if not a.any() or not b.any():return dict(iou=0,contour=None,p90=None)
 return dict(zip(['iou','contour','p90'],np.round(errors(a,b),5)))
def merge(rows):
 return {tag:{field:round(float(np.mean([r[tag][field] for r in rows if r[tag][field]!=None])),5) for field in ('iou','contour','p90')} for tag in methods}
def foot():
 rows=[];groups={};fits={}
 for k in obs:
  fits[k]=triang(k,28)
  for d in range(6):
   r=dict(sheet=k,view=names[d],held=d in [2,5])
   for tag,(_,db,_) in methods.items():
    im,o=art(db[mapping[k]][0][d],tag=='R4')
    r[tag]=measure(*masks(k,d,im,*o))
   rows.append(r)
  groups[k]=merge(rows[-6:]);groups[k+' held']=merge(rows[-4::3])
 (F/'floor.json').write_text(json.dumps(dict(rows=rows,means=groups,triangulated=fits),indent=1))
 print('Floor',groups)
def spots():
 rows=[]
 floor={k:json.load(open(p/'ground.json')) for k,p in [('R4',previous),('R5',F)]}
 for k,keys in pools.layout.items():
  for i in keys:
   for d in [single[k]] if k in single else range(6):
    source,_,origin=pools.isolate(k,i,d)
    target=pools.map_to_floor(source,k,d,d,origin)
    r=dict(sheet=k,key=i,view=names[d],held=d==2 or k==chest and d==5 or k!=chest and i in [15,18,21])
    for tag,(_,db,img) in methods.items():
     ground=floor[tag][mapping[k]+':'+str(i)][d]
     x,y,w,h,dx,dy=ground
     a=Image.new('RGBA',(pools.W,pools.H));b=Image.new('RGBA',a.size)
     a.alpha_composite(img('ground.webp').crop((x,y,x+w,y+h)),tuple(pools.axis-[dx,dy]))
     im,o=art(db[mapping[k]][i][d],tag=='R4')
     b.alpha_composite(im,tuple(pools.axis-o))
     v=(A(a)[:,:,3]>104)&(A(b)[:,:,3]<=104)
     r[tag]=measure(target,v)
     for field in ['contour','p90']:
      if r[tag][field]!=None:r[tag][field]*=scale[k]/127.5
    rows.append(r)
 report('stains',rows)
def report(label,rows):
 groups={'mean':merge(rows),'held':merge([r for r in rows if r['held']])}
 for name in set(r['sheet'] for r in rows):groups[name]=merge([r for r in rows if r['sheet']==name])
 print(label,groups['held'])
 (F/(label+'.json')).write_text(json.dumps(dict(rows=rows,groups=groups),indent=1))
def guns():
 k='SMG_Burst';ppm=scale[k]
 q=Rig('Vault');key=mapping[k]
 origins=json.load(open(previous/'silhouettes.json'))['origins'][k]
 data={tag:(np.load(src/'Vault-keys.npz'),json.load(open(src/'Vault-motion.json'))[key]) for tag,(src,_,_) in methods.items()}
 # Each course is marked independently in the clean, unlit image. The
 # receiver and magazine are clipped against actual source alpha.
 traces={1:[(170,68,223,94,198,213,124),(153,82,204,104,175,191,139),(158,78,208,102,181,194,133),(157,79,207,103,181,193,133),(163,70,212,95,187,200,126),(166,68,215,93,190,204,124)],
         4:[(4,56,56,81,28,12,114),(24,44,75,70,47,31,101),(23,48,70,73,45,29,110),(24,48,74,73,45,30,108),(16,51,69,76,40,24,111),(16,50,66,77,37,22,112)]}
 rows=[];grid=Image.new('RGB',(6*262,4*246),'#2d2e2c')
 for d in [1,4]:
  for j,i in enumerate([0,2,4,6,7,8]):
   x,y,u,v,base,tip,bottom=traces[d][j]
   a=cell(k,i,d)
   refmask=Image.new('L',a.size);g=ImageDraw.Draw(refmask)
   g.rectangle([x,y,u,v],fill=255)
   g.rectangle([u-9 if d==1 else x,y-9,u if d==1 else x+9,y],fill=255)
   g.polygon([(base-7,v),(base+7,v),(tip+5,bottom),(tip-5,bottom)],fill=255)
   source=(A(refmask)>0)&(A(a)[:,:,3]>180)
   origin=A(origins[names[d]])
   r=dict(sheet=k,view=names[d],key=i,held=d==4,source=dict(height=v-y,width=u-x,magazineTip=[tip,bottom]))
   for l,(tag,(db,track)) in enumerate(data.items()):
    ids=mask(q,db,track[i],hands,key,i,d)
    pivot=A([256,366]);offset=pivot-origin*127.5/ppm
    yy,xx=np.indices(source.shape)
    m=nd.map_coordinates((ids==2).astype(float),[(yy-origin[1])*127.5/ppm+366,(xx-origin[0])*127.5/ppm+256],order=1)>.5
    r[tag]=measure(source,m)
    row=track[i];prop=A(row['prop'][3:]).reshape(3,3)
    def screen(pt):return origin+project[d]@A(pt)*ppm
    muzzle=screen(row['points']['muzzle']);grip=screen(row['points']['grip'])
    mag=screen(A(row['prop'][:3])+prop@A([0,.284 if tag=='R5' else .262,.137-(.314 if tag=='R5' else .265)]))
    axis=project[d]@prop[:,1];side=1 if d==1 else -1
    im,o=art(methods[tag][1][key][i][d],tag=='R4')
    a0=Image.new('RGBA',a.size);place(a0,*(origin-o*ppm/127.5),im,ppm/127.5)
    luma=(A(a0)[:,:,:3]@A([.299,.587,.114]))[m]
    r[tag].update(muzzle=muzzle.round(2).tolist(),reachPx=round(float(np.linalg.norm(muzzle-grip)),2),magazineTip=mag.round(2).tolist(),
     angleDeg=round(float(np.degrees(np.arctan2(-axis[1],axis[0]*side))),2),contrast=round(float(luma.std()),2),
     receiverHeightPx=round(float(np.linalg.norm(project[d]@prop[:,2])*ppm*(.158 if tag=='R5' else .11)),2),
     overhangPx=round(float(abs(axis[0])*ppm*(.004 if tag=='R5' else .092)),3))
    view=panel(source,m).crop((x-40,y-30,x+91,y+93)).resize((262,246))
    text(ImageDraw.Draw(view),(6,5),f'{tag}   {names[d]}{i}',15)
    grid.paste(view,(262*j,(l+2*(d==4))*246))
   rows.append(r)
 grid.save(F/'smg-contours.png');report('receiver',rows)
def terminal():
 rows=[];tracks={}
 for line in Path(__file__).with_name('terminal5.txt').read_text().splitlines():
  if not line or line.startswith('#'):continue
  if ' ' not in line:k='Chest_Burst' if line=='Chest' else 'Chunk_Death';i=0;continue
  words=line.split()
  cols='sternum SR SL PR PL KR KL heelR heelL toeR toeL edge'.split()
  assert len(words)==len(cols)+1
  picks={name:list(map(int,s.split(','))) for name,s in zip(cols,words) if s!='-'}
  m=marks[k]['frames'][i];picks.update(m)
  if 'head' not in picks:picks['head']=[m['belt'][0]-10,m['belt'][1]-14]
  tracks[k,i]=picks,words[-1];i+=1
 q=Rig('Vault')
 dbs={tag:(np.load(root/'Vault-keys.npz'),json.load(open(root/'Vault-motion.json'))) for tag,(root,_,_) in methods.items()}
 locked=json.load(open(previous/'silhouettes.json'))['origins']
 board=Image.new('RGB',(6*246,7*316),'#2c2a28')
 def mainpart(m):
  components,n=nd.label(m,np.ones((3,3)))
  return components==(np.argmax(np.bincount(components.ravel())[1:])+1)
 for n,((k,i),(picks,support)) in enumerate(tracks.items()):
  d=5;key=mapping[k];ppm=scale[k];a=cell(k,i,d)
  pivot=A(locked[k]['NW'])
  alpha=A(a)[:,:,3];opaque=alpha>192
  shade=(alpha>101)&(alpha<166)
  if i in pools.layout[k]:opaque&=~pools.isolate(k,i,d)[0]
  main=mainpart(opaque)
  y,x=np.indices(main.shape);wound=main&(A(a)[:,:,0]>A(a)[:,:,2]*1.6)
  lift=[]
  for j in np.where(main.any(0)&shade.any(0))[0]:
   below=np.where(shade[:,j]&(y[:,j]>max(y[main[:,j],j])))[0]
   if len(below):lift.append(min(below)-max(y[main[:,j],j])-1)
  r=dict(sheet=k,key=i,support=support,held=i%4==2,origin=pivot.tolist(),marks=picks,headHidden='head' not in marks[k]['frames'][i],source=dict(shadowGapPx=round(float(np.median(lift)),2) if lift else None,detached=int((opaque&~main).sum()),redWarm=int(wound.sum())))
  for t,(tag,(db,data)) in enumerate(dbs.items()):
   row=data[key][i];mat=db[key][i].astype(float)
   q.p=mat[:,:3,3];q.d=mat[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
   pts=joints(q,row['points']);pts.update(belt=q.p[0],sternum=q.p[1]+q.d[1]@A([0,.013,.306]))
   proj=projection(row)[d]
   screen={field:(pivot+proj@pt*ppm).round(2).tolist() for field,pt in pts.items()}
   source=Image.new('L',(280,330));source.paste(Image.fromarray(main),(90,28))
   model=Image.new('RGBA',source.size)
   tile0,off=art(methods[tag][1][key][i][5],tag=='R4')
   place(model,*(A([90,28])+pivot-off*ppm/127.5),tile0,ppm/127.5)
   unit=mainpart(A(model)[:,:,3]>152)
   measured=measure(A(source)>0,unit)
   by={k0:round(float(np.linalg.norm(A(v)-screen[k0])*100/ppm/1.72),3) for k0,v in picks.items() if k0 in screen and not (k0=='head' and r['headHidden'])}
   measured.update(marks=stats(by.values()),error=by,projected=screen)
   r[tag]=measured
  view=Image.new('RGBA',a.size,'#655f59');view.alpha_composite(a)
  g=ImageDraw.Draw(view)
  for label,(x,y) in picks.items():
   g.ellipse((x-1,y-1,x+1,y+1),fill='#ffe1a4' if label!='edge' else '#ff6340')
  im=view.crop((0,28,115,218)).resize((182,290))
  xx=n%6*246;yy=n//6*316
  board.paste(im,(xx+28,yy));text(ImageDraw.Draw(board),(xx+13,yy+292),f'{key[5:]} {i}   ·   {support}',14)
  rows.append(r)
 assert len(rows)==41
 board.save(F/'terminal-tracks.jpg',quality=96);report('terminal',rows)
if __name__=='__main__':
 foot();spots();guns();terminal()
