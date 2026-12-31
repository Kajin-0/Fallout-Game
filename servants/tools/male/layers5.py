"""Pose-indexed transparent overlay atlas. Shadows cast from evaluated meshes."""
from atlas import *
from camera5 import elevation
def bake_layers(name):
 q=Rig(name);b=Baker(q)
 # Shadows keep the ground plate scale. Emission follows the high-density crop.
 records=[];rows={};shadows={}
 def draw(q,v,fs,first,view,shift):
  lit=q.prop is not None
  N=(2136 if q.name=='Vault' else 1424) if lit else 336
  dest=np.zeros((6,N,N,4),'uint8')
  stride=2 if lit else .58
  emit=None;length=0
  if lit:
   head=q.landmarks()['head']
   pos=q.notes['muzzle']
   axis=q.prop[2][:,1]
   if q.prop[0] in ('pistol','pistol223'):
    from shared_pistol import emitter,selected
    center,direction=emitter(selected())
    pos=q.prop[1]+q.prop[2]@center
    axis=q.prop[2]@direction
   data=np.ascontiguousarray(A([pos,axis,q.notes['grip'],head+axis*.064,q.p[6]])+[shift,[0,0,0],shift,shift,shift],'f')
   emit=ptr(data);length=reach
  lib.layer(ptr(v),len(v),ptr(fs),len(fs),first,ptr(view),C.c_float((b.ppm if lit else q.ppm*.75)*stride),N,ptr(dest),emit,C.c_float(length))
  cells=[]
  for d,a in enumerate(dest):
   im=Image.fromarray(a)
   x,y,r,t=im.getchannel('A').getbbox()
   assert min(x,y,N-r,N-t)>2,(name,pose,d,x,y,r,t)
   if lit:
    x,y=x//2*2-2,y//2*2-2;r,t=r//2*2+4,t//2*2+4
    im=im.crop((x,y,r,t)).resize(((r-x)//2,(t-y)//2),Image.Resampling.LANCZOS)
   else:
    x-=2;y-=2;r+=2;t+=2
    im=im.crop((x,y,r,t)).filter(ImageFilter.GaussianBlur(.83))
   rect=[];cells.append(rect)
   factor=2 if lit else 1
   records.append((rect,im,(N//2-x)//factor,(N//2-y)//factor,[(2/3 if q.name=="Vault" else 1) if lit else round(1/stride,6)]))
  return cells
 for k in ('Prone','Supine','Pool','Forward','Back','RiseChest','RiseBack','Chest','Chunk'):
  for i in range(clips[k]):
   pose='body/'+k+':'+str(i)
   play(q,k,i)
   shadows[pose]=b.render(draw)
 for w,groups in [('smg10',[(k,{1:.27,3:.264,5:.239}) for k in ('Fire','FireHigh')]),('huntingRifle',[(k,{0:.32,2:.293,4:.317}) for k in ('Fire','FireHigh')]),('pistol',[('High',{3:.186}),('Low',{2:.164})]),('pistol223',[('High',{3:.201}),('Low',{2:.182})])]:
  for k,frames in groups:
   for i,reach in frames.items():
    pose=w+'/'+k+':'+str(i)
    weapon(q,w,k,i)
    rows[pose]=b.render(draw)
 pack(q,'layers',records)
 (O/(name+'-layers.json')).write_text(json.dumps(dict(lights=rows,shadows=shadows),separators=(',',':')))
 print(name,len(rows),len(shadows),set(row[0] for row,*_ in records),flush=True)
if __name__=='__main__':
 for s in sys.argv[1:]:bake_layers(s)
