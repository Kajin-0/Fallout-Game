"""World-registered supplied, baseline and candidate proofs, using decoded plates."""
from rig import *
from model import board,draw,meshprep,cam
from PIL import Image,ImageDraw,ImageFont
from functools import lru_cache
import sys
F=Path(os.environ['F'])
base=Path(os.environ['W13'])/'servants/art'
cur=Path(os.environ['W'])/'servants/art'
before=json.load(open(O/'prev/Vault-table.json'))
anchors=json.load(open(F/'anchors.json'))
clips=json.load(open(R/'reference_map.json'))['clips']
pistol=json.load(open(F/'pistol-map.json'))
def ref(k,i,d):
 rec=clips[k] if k.startswith('Rifle') else pistol[k]
 x,y=rec['x'],rec['y']
 path=R/'source'/rec['file'] if 'file' in rec else R/'pistol'/(k+'.webp')
 a=page(path).crop((x[i],y[d],x[i+1],y[d+1]))
 return a
@lru_cache(6)
def page(p):return Image.open(p).convert('RGBA')
def get(root,table,k,i,d):
 name,x,y,w,h,l,t=table[k][i][d][:7]
 return page(root/'human'/name).crop((x,y,x+w,y+h)),l,t,191.25
def place(entry,w,h,ppm=180,x=0,y=0):
 im,u,v,z=entry
 b=Image.new('RGBA',(w,h))
 s=ppm/z
 b.alpha_composite(im.resize((round(im.width*s),round(im.height*s)),Image.Resampling.LANCZOS),(round(w*.5-(u/z+x)*ppm),round(h*.5-(v/z+y)*ppm)))
 return b
def matte(tiles,cols,title,sub,path):
 a=board(tiles,cols,(68,67,61))
 im=Image.new('RGB',(a.width,a.height+74),'#202523');im.paste(a,(0,74));g=ImageDraw.Draw(im)
 g.text((18,11),title,font=ImageFont.truetype('DejaVuSans-Bold.ttf',20),fill='#e9cd96')
 g.text((18,43),sub,font=ImageFont.truetype('DejaVuSans.ttf',16),fill='#dfdad2')
 im.save(path,quality=96)
dirs='NE E SE SW W NW'.split()
def clay(v,f):
 valid=np.all(abs(v[f,0])<.282,axis=1)
 f=f[valid]
 mesh=meshprep(v-[0,0,.82],f,np.zeros((len(f),3,2),'f'),np.full((1,1,4),255,'uint8'))
 return [Image.fromarray(draw(mesh,cam(d,5),738,462,494,style=1)[0]) for d in (0,38,90,146,180)]
def measure(im):
 a=np.asarray(im).astype(int)
 blue=(a[:,:,2]>a[:,:,0]*1.32)&(a[:,:,3]>119)&(a[:,:,2]>24)
 values=[]
 for y in [144,155,164,176,187,200,211,227,238]:
  p=blue[y-1:y+2].sum(0)>=2
  runs=np.flatnonzero(np.diff(np.r_[False,p,False])).reshape(-1,2)-110
  values.append([y,*[list(map(int,r)) for r in runs if r[1]-r[0]>=3]])
 return values
cases=[('Idle',0,'pistol/Idle',0),('Idle',4,'pistol/Idle',4),('Equip',3,'pistol/Equip',3),('Walk',0,'pistol/Walk',0),('Shot1',2,'pistol/High',2),('Shot2',0,'pistol/Low',2),('Rifle_Walk',0,'huntingRifle/Walk',0),('Rifle_Idle',6,'huntingRifle/Idle',6),('Rifle_Shot1',2,'huntingRifle/Raise',2),('Rifle_Burst',0,'huntingRifle/Fire',0)]
def renders(label):
 if label=='final':
  table=json.load(open(O/'Vault-table.json'))
  return lambda k,i,d:get(cur,table,k,i,d)
 if label=='base':return None
 from bake import Baker
 from arms import weapon
 q=Rig('Vault');b=Baker(q)
 out={}
 for _,_,k,i in cases:
  weapon(q,*k.split('/'),i)
  for d,(im,l,t,marks) in enumerate(b.render()[0]):out[k,i,d]=(im,l,t,b.ppm)
 return lambda k,i,d:out[k,i,d]
def register(a,den,old):
 def sole(im,ppm):
  px=np.asarray(im)
  y,x=np.where((px[:,:,3]>124)&(px[:,:,:3].max(2)>31))
  edge=x[y>=y.max()-.14*ppm]
  return (edge.min()+edge.max())/2,y.max()
 x0,y0=sole(a,den)
 u,v=sole(old[0],old[3])
 return a,x0-den*(u-old[1])/old[3],y0-den*(v-old[2])/old[3],den
def study(label):
 test=renders(label)
 cols=3 if test else 2
 tiles=[];counts={}
 for d in [0,1,2,3,4,5]:
  k='pistol/Idle'
  entries=[(ref('Idle',0,d),*anchors[str(d)],180),get(base,before,k,0,d)]
  if test:entries.append(test(k,0,d))
  for j,x in enumerate(entries):
   tile=place(x,220,360,180,0,-.84)
   counts[dirs[d]+str(j)]=measure(tile)
   g=ImageDraw.Draw(tile)
   g.text((5,5),dirs[d]+'  '+['Ref','R13','R14'][j],fill='#fdd795',font=ImageFont.truetype('DejaVuSans.ttf',14))
   tiles.append(tile)
 dest=F if label=='final' else O
 matte(tiles,3*cols,'Vault 13    /    Pistol ready    •    key 0','Registered ground plane     /     180 pixels per metre     /     identical crop',dest/('standing-'+label+'.jpg'))
 (O/(label+'-bands.json')).write_text(json.dumps(counts))
 crops=[x.crop((35,121,185,265)).resize((300,288),Image.Resampling.LANCZOS) for x in tiles]
 matte(crops,2*cols,'Lower body     /     matched crops','NE, E, SE, SW, W, NW     •     supplied    /    R13    /    candidate',dest/('suit-'+label+'.jpg'))
 q=Rig('Vault');old=np.load(O/'before.npz')
 claytiles=clay(old['v'],q.faces)+clay(q.v,q.faces)
 matte(claytiles,5,'Bind mesh    /    neutral clay     •     hands and arms sectioned outside hip width','R13 above    /    R14 below    •    fixed cameras, no albedo or relief',dest/('clay-'+label+'.jpg'))
 for d in [1,2]:
  tiles=[]
  for s,j,k,i in cases:
   a=ref(s,j,d);den={'Idle':180,'Equip':180,'Walk':177,'Shot1':171,'Shot2':179,'Rifle_Shot1':183,'Rifle_Burst':174,'Rifle_Idle':107,'Rifle_Walk':170}[s]
   old=get(base,before,k,i,d)
   entries=[register(a,den,old),old]
   if test:entries.append(test(k,i,d))
   for j,e in enumerate(entries):
    tile=place(e,440,376,180,(.21 if d==1 else 0),-.84)
    ImageDraw.Draw(tile).text((5,4),s,fill='#f7daa3')
    tiles.append(tile)
  matte(tiles,cols*2,'Handling     /     '+dirs[d],'Supplied    /    R13    /    R14     •    one scale per take',dest/('handling-'+str(d)+'-'+label+'.jpg'))
if __name__=='__main__':study(sys.argv[1])
