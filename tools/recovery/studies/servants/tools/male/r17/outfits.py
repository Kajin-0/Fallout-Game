"""Regenerate one clothing bank and its exact visible material ownership."""
from wardrobe import *
from classic8 import q,pose,schedule
from atlas import weapon,weapon_clips,play,clips,pack
from run10 import run,gather
import layers5,bake10,pickle,hashlib
subset={'0','1','5','11','16','free/Run:1','free/Run:5','huntingRifle/Run:3',
 '112','115','124','127','204','400','404','pistol/Idle:5','pistol/High:3',
 'huntingRifle/Fire:1','huntingRifle/FireHigh:1','spear/Thrust:3','body/Forward:3',
 'body/Back:3','body/Prone:0','body/Supine:0','body/Chunk:14','body/RiseChest:5'}
def inspect_mesh(b,k,m):
 v,f,first,cam,shift=b.geometry
 p=b.pattern
 m['landmarks']=np.round(q.p+shift,6).tolist()
 m['rotation']=np.round(q.d[3],7).tolist()
 m['pads']=[np.round(b.gear[p.pivot[j]].mean(0)+shift,5).tolist() for j in [25,29] if j in p.pivot]
 m['ground']=round(float(-shift[2]),6)
 m['gearMin']=round(float(b.gear[:,2].min()+shift[2]),5)
 m['feetMin']=round(float(b.human[:,2].min()+shift[2]),5)
 m['gripDelta']=max([0.]+[float(np.linalg.norm(q.sockets[j]-q.notes[h])) for j,h in [(5,'grip'),(9,'support')] if j in q.sockets and h in q.notes])
 if q.prop:
  m['prop']=np.round(np.r_[q.prop[1]+shift,q.prop[2].ravel()],7).tolist()
 if q.blood:return
 # Cross-check for plate penetration into the underlying body, or from
 # outside the body into a weapon. Three agreement rays, median depth.
 def probe(v,f,a):
  a=np.ascontiguousarray(a,'f');r=np.zeros((len(a),3),'f')
  lib.inside(ptr(v),len(v),ptr(f),len(f),ptr(a),len(a),ptr(r))
  d=np.median(r,axis=1)
  return [int((d>.005).sum()),int((d>.012).sum()),round(float(max(d,default=0))*1000,2),len(a)]
 if k in subset or k.startswith(('huntingRifle/','pistol/','free/','body/')) or k.isdigit():
  x=np.where(np.isin(p.groups,[25,29]))[0][::5]
  a=b.gear[x]+shift
  m['shoulder']=probe(v,q.faces,a)
  if first<len(f):
   m['propCross']=probe(v,f[first:],b.gear[::3]+shift)
  m['padsExposed']=int(len(a))
 if k in subset or 'Run' in k:
  edges=p.tri[::3,:2].T
  lengths=lambda v:np.linalg.norm(v[edges[0]]-v[edges[1]],axis=1)
  m['stretch']=float(abs(lengths(b.gear)-lengths(p.v)).max())
def fixed(w):
 seq=schedule[w][-1]
 if w=='punch':seq=seq[1:9]
 if w=='react':seq=[seq[j] for j in [1,3,7,9,20,*range(12,20)]]
 if w=='gun':seq=seq[:7]+seq[17:25]+seq[26:]
 return seq
def bank(b,label):
 name=b.name
 ts=time.time();records=[];poses={};spans={};metrics={};samples=[];seen={}
 fixedbank=label in schedule
 running=label.startswith('run-')
 w=label.split('-')[-1]
 if fixedbank:
  seq=fixed(w)
  W,H,oy,scale={'punch':(320,260,218.75,106.25),'kick':(384,320,246.25,106.25),'react':(320,300,236.25,106.25),'gun':(300,294,261,127.5)}.get(w,schedule[w][:4])
  initial=dict(shift=0,punch=110,kick=119,react=200,interact=400,gun=300)[w]
  board=Image.new('RGBA',(W*len(seq),H*6))
  tasks={'fixed':len(seq)}
 elif running:tasks={'Run':24 if w=='free' else 20}
 else:tasks=clips if w=='body' else weapon_clips(w)
 for take,count in tasks.items():
  path=w+'/'+take
  rows=poses[path]=[]
  for j in range(count):
   k=str(initial+j) if fixedbank else path+':'+str(j)
   b.ppm=127.5
   if fixedbank:
    mode,i=seq[j]
    if w=='gun':weapon(q,'pistol',mode,i)
    else:pose(mode,i)
    b.ppm=179 if w=='shift' and j else scale
    origin=196.875 if w=='react' and j==4 else oy
   elif running:
    if j<20:run(q,j/2,w)
    else:gather(q,1 if j<22 else -1,j%2)
   elif w=='body':play(q,take,j)
   else:weapon(q,w,take,j)
   frames,marks,z=b.render()
   row=[];rows.append(row);data=spans[k]=[];m=metrics[k]=dict(protected=0)
   inspect_mesh(b,k,m)
   for d,(im,x,y,points) in enumerate(frames):
    if fixedbank:
     tile=Image.new('RGBA',(W,H));tile.alpha_composite(im,(round(W/2-x),round(origin-y)))
     board.paste(tile,(j*W,d*H));im=tile;x=W/2;y=origin
    else:
     if running:
      markers=['tip' if w=='spear' else 'muzzle','butt','grip'] if q.prop else []
      uv=[u for marker in markers for u in points[marker]]
     else:uv=points.get('muzzle',points.get('tip',[]))+points.get('butt',[]) if 'tip' in points else points.get('muzzle',[])
     token=x,y,tuple(uv),hashlib.sha1(im.tobytes()).digest()
     if token not in seen:
      item=seen[token]=[x,y,*uv] if running else []
      records.append((im,item) if running else (item,im,x,y,uv))
     row.append(seen[token])
    a=np.asarray(im)[:,:,3]
    if max(a[:,0].max(),a[:,-1].max(),a[0].max(),a[-1].max())>96:m.setdefault('edge',[]).append(d)
    if w=='gun':continue
    data.append(b.spans(d,im,x,y))
    m['protected']+=int(b.lower.sum())
    if name=='Metal' and k in subset:
     seqs=np.flatnonzero(np.diff(np.r_[False,b.lower.ravel(),False])).tolist()
     samples.append([int(k) if k.isdigit() else k,d,*im.size,seqs])
 if fixedbank:board.save('art/'+w+'-'+name+'.webp',quality=95,method=4)
 elif running:bake10.pack(name,w,poses,records)
 else:pack(b,w,records)
 (O/(name+'-'+label+'.fit')).write_bytes(pickle.dumps((poses,spans,metrics,samples)))
 print(name,label,len(metrics),round(time.time()-ts,1),[(k,m['edge']) for k,m in metrics.items() if 'edge'in m][:8],flush=True)
if __name__=='__main__':
 b=Dressed(q,sys.argv[1]);b.fitted=True
 for item in sys.argv[2:]:
  if item=='layers':layers5.bake_layers(b.name,b)
  else:bank(b,item)
