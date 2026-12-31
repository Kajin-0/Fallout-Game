"""Differential run atlases and spatial metadata, no change to any R9 rectangle."""
from fit10 import *
import time,sys
out=Path('art/run')
out.mkdir(parents=True,exist_ok=True)
def pack(name,w,frames,records):
 # Allocate in height order and trim the last shelf to minimize memory.
 pages=[];x=y=height=0;page=[]
 for rec in sorted(records,key=lambda r:-r[0].height):
  im,row=rec;W=im.width+8;H=im.height+8
  if x+W>3072:y+=height;x=height=0
  if y+H>4096:pages.append(page);page=[];x=y=height=0
  page.append((x+4,y+4,im,row));x+=W;height=max(height,H)
 pages.append(page)
 for i,page in enumerate(pages):
  file=out/(name+'-'+w+'-'+str(i)+'.webp')
  sheet=Image.new('RGBA',(max(x+im.width+4 for x,y,im,_ in page),max(y+im.height+4 for x,y,im,_ in page)))
  for x,y,im,r in page:
   sheet.paste(im,(x,y));r[:0]=[str(file),x,y,im.width,im.height]
  sheet.save(file,quality=95 if name=='Vault' else 89,method=4,alpha_quality=100)
 return len(pages)
def bake(name,items):
 start=time.time()
 q=Rig(name);b=Baker(q);pose={};items=list(items)
 for w in items:
  if w!='free':raise ValueError(w)
  allFrames=[];records=[];mat=[];attrs=[];blocks=[];actual=[]
  for index in range(24):
   k=index/2
   if index<20:run(q,k,w)
   else:gather(q,1 if index<22 else -1,index%2)
   views,marks,ground=b.render()
   assert ground==0
   mat.append(q.matrices());pts={k:A(v).round(7).tolist() for k,v in marks.items()}
   tips=[pad(q,s) for s in [1,-1]]
   if q.prop:
    item,pos,T=q.prop
    attrs.append(np.r_[pos,T.ravel()])
    assert np.linalg.norm(q.sockets[5]-q.notes['grip'])<.00001
   else:attrs.append(np.zeros(12))
   blocks.append(dict(points=pts,hands=[q.shapes[j] for j in [5,9]],pads=np.round(tips,6).tolist()))
   if name=='Vault' and w=='free':actual.append(q.skin())
   rows=[]
   for d,(im,u,v,_) in enumerate(views):
    a=np.asarray(im)[:,:,3]
    assert max(a[:,0].max(),a[:,-1].max(),a[0].max(),a[-1].max())<90,(name,w,index,d)
    markers=['tip' if w=='spear' else 'muzzle','butt','grip'] if q.prop else []
    row=[int(u),int(v)]
    for marker in markers:row.extend(np.round((project[d]@marks[marker])*(123 if q.power else 127.5),3).tolist())
    rows.append(row);records.append((im,row))
   allFrames.append(rows)
  if actual:np.save(O/'reference-skin.npy',A(actual[:20],'f'))
  count=pack(name,w,allFrames,records)
  stem=O/(name+'-'+w+'-run')
  np.savez_compressed(str(stem)+'.npz',mat=A(mat),props=A(attrs))
  Path(str(stem)+'.json').write_text(json.dumps(dict(frames=allFrames,markers=blocks,pace=travel(q)),separators=(',',':')))
  print(name,w,len(records),count,round(time.time()-start,2),flush=True)
def join():
 files=[];table={};speeds={};n=0;stand={}
 for name in skins:
  table[name]={};poses={};markers={}
  for w in carries:
   stem=O/(name+'-'+w+'-run')
   b=json.loads(Path(str(stem)+'.json').read_text());frames=b['frames']
   assert len(frames)==(24)
   for phase in frames:
    assert len(phase)==6
    for row in phase:
     if row[0] not in files:files.append(row[0])
     row[0]=files.index(row[0]);n+=1
   speeds[name]=b['pace'];table[name][w]=frames
   markers[w]=b['markers']
   arrays=np.load(str(stem)+'.npz')
   for k in arrays.files:poses[w+'_'+k]=arrays[k]
  np.savez_compressed(F/(name+'-run.npz'),**poses)
  (F/(name+'-run.json')).write_text(json.dumps(markers,separators=(',',':')))
 assert n==24*6*len(skins) and set(files)==set(map(str,out.glob('*.webp')))
 path=Path('engine/frames.js')
 lines=path.read_text().split('// R10 run banks')[0].rstrip()+'\n// R10 run banks\n'
 for key,val in [('runSheets',files),('runCells',table),('runPace',speeds)]:
  lines+='const '+key+'='+json.dumps(val,separators=(',',':'))+';\n'
 path.write_text(lines)
 print('Ready',len(files),n,sum(Path(f).stat().st_size for f in files))
if __name__=='__main__':
 if sys.argv[1]=='join':join()
 else:bake(sys.argv[1],sys.argv[2:] or carries)
