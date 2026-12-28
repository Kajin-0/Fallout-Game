"""Each crop keeps projected world zero, including negative pivot coordinates."""
from bake import *
from arms import weapon,weapons,weapon_clips
from body import play,clips
from PIL import ImageFilter
import hashlib
dest=Path('art/human');dest.mkdir(exist_ok=True)
def pack(q,label,records):
 width=4096
 pages=[];cur=[];x=y=high=0
 # 4px gutters keep bilinear samples from the neighbouring plate out.
 for item in sorted(records,key=lambda i:-i[1].height):
  im=item[1];w=im.width+8;h=im.height+8
  if x+w>width:y+=high;x=high=0
  if y+h>4096:pages.append(cur);cur=[];x=y=high=0
  cur.append((x+4,y+4,item))
  high=max(high,h);x+=w
 if cur:pages.append(cur)
 for i,page in enumerate(pages):
  path=f'{q.name}-{label}-{i}.webp'
  sheet=Image.new('RGBA',(width,max(y+r[1].height for x,y,r in page)+4))
  for x,y,(row,im,left,top,uv) in page:
   sheet.paste(im,(x,y));row[:]=[path,x,y,*im.size,left,top]+uv
  if q.name=='Vault':sheet.save(dest/path,quality=96 if label=='pistol' else 93,method=4,alpha_quality=100)
  elif getattr(q,'fitted',False):sheet.save(dest/path,quality=94,method=4,alpha_quality=100)
  else:sheet.save(dest/path,quality=87,method=3,alpha_quality=96)
def bake(name):
 start=time.time();q=Rig(name);b=Baker(q)
 table={};motion={};raw={};metrics={'keys':0,'cells':0,'edges':0,'maxGrip':0,'minSole':1,'maxSole':-1};allparts={}
 from props import model
 # Optional selective refresh after fitting. Keep every other bank and
 # its sampled matrices untouched and recount the complete result.
 refresh=os.getenv('REFRESH','').split()
 if refresh:
  assert set(refresh)<=set(weapons+['body'])
  table=json.load(open(O/(name+'-table.json')))
  motion=json.load(open(O/(name+'-motion.json')))
  raw=dict(np.load(O/(name+'-keys.npz')))
 for w in refresh or (weapons+(['body'] if clips else [])):
  bank=clips if w=='body' else weapon_clips(w)
  records=[];dups={}
  for k,n in bank.items():
   key=w+'/'+k;rr=table[key]=[];poses=motion[key]=[]
   track=[]
   for i in range(n):
    if w=='body':play(q,k,i)
    else:weapon(q,w,k,i)
    views,marks,ground=b.render()
    # Save true bind-aware rig matrices, independent of atlas dimensions.
    pose=q.matrices();pose[:,2,3]-=ground;track.append(pose)
    props=None
    if q.prop:
     _,pos,F=q.prop
     props=[*np.round(pos-[0,0,ground],7),*np.round(F.flatten(),7)]
     allparts[w]=True
    coords={p:np.round(v-[0,0,ground],6).tolist() for p,v in marks.items()}
    poses.append(dict(elevation=elevation(q),points=coords,prop=props,ground=round(ground,6),hands=[q.shapes[5],q.shapes[9]]))
    if 'support' in marks:metrics['maxGrip']=max(metrics['maxGrip'],round(float(np.linalg.norm(marks['mount']-marks['support'])),8))
    if not q.climbing:
     metrics['minSole']=min(metrics['minSole'],round(ground,6));metrics['maxSole']=max(metrics['maxSole'],round(ground,6))
    metrics['keys']+=1
    row=[];rr.append(row)
    for d,(im,left,top,p) in enumerate(views):
     pix=np.asarray(im)[:,:,3]
     assert (pix>96).sum()>2450,(name,key,i,d)
     if (pix[[0,-1],:]>96).any() or (pix[:,[0,-1]]>96).any():metrics['edges']+=1
     marks2=p.get('muzzle',p.get('tip',[]))
     if 'tip' in p:marks2=marks2+p['butt']
     metrics['cells']+=1
     # World-space sockets keep their original unit. Only the crop and
     # pivot are measured at the Vault atlas sampling density.
     if name=='Vault':marks2=[round(u/1.5,3) for u in marks2]
     token=(left,top,tuple(marks2),hashlib.sha1(im.tobytes()).digest())
     if token in dups:row.append(dups[token]);continue
     rect=[];row.append(rect);dups[token]=rect
     # Fractional texel filter on the supersampled plate; preserve alpha.
     if name!='Vault':im=im.filter(ImageFilter.GaussianBlur(.39))
     records.append((rect,im,left,top,marks2))
   raw[key]=np.asarray(track,dtype='f')
  pack(q,w,records)
  print(name,w,len(records),round(time.time()-start,2),flush=True)
 for w in allparts:
  for j,m in enumerate(model(w,name)):raw[w+str(j)]=m
 for kind,part in b.variants.items():np.savez(O/(name+'-'+kind+'.npz'),**part)
 if refresh:
  allframes=[p for take in motion.values() for p in take]
  metrics['keys']=len(allframes);metrics['cells']=6*len(allframes)
  metrics['maxGrip']=round(float(max(np.linalg.norm(A(p['points']['mount'])-p['points']['support']) for p in allframes if 'support' in p['points'])),8)
  for k,op in [('minSole',min),('maxSole',max)]:metrics[k]=op(p['ground'] for p in allframes)
 original=np.load(O/(name+'.npz'))
 if name=='Vault' and clips:
  from bind9 import shapes
  shapes()
  np.save(O/'basis.npy',q.basis)
 np.savez(O/(name+'-skin.npz'),v=q.v,weights=q.w,faces=q.faces,uv=q.uv,bind=original['bind'],names=original['names'],zero=q.zero)
 np.savez(O/(name+'-keys.npz'),**raw)
 (O/(name+'-motion.json')).write_text(json.dumps(motion))
 (O/(name+'-table.json')).write_text(json.dumps(table,separators=(',',':')))
 (O/(name+'-metrics.json')).write_text(json.dumps(metrics))
 print(name,metrics,flush=True)
if __name__=='__main__':
 for k in sys.argv[1:]:bake(k)
