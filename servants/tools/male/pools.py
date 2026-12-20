"""Recover visible stains, then complete the occluded parts on a fixed floor."""
from sources4 import *
from camera5 import basis
project=basis(28)[1]
from scipy import ndimage as nd
layout={'LavStill_On_Chest_Bloodpool':[0],'Chest_Burst':range(14,19),'Chunk_Death':range(16,22)}
def isolate(k,i,d):
 a=np.array(cell(k,i,d),float)
 r,g,b,h=a.transpose(2,0,1)
 m=(r>1.85*g)&(r>1.85*b)&(r<144)&(r>23)&(g<43)&(h>150)
 y,x=np.indices(m.shape)
 # Do not mistake the chest opening or the shoulder for the floor.
 if k=='Chest_Burst':m&=((x<55)&(y>=139))|((x>=56)&(y>=[180,171,170,163,153][i-14])&((x>81)|(y>=[180,172,172,166,161][i-14])))
 if k=='Chunk_Death':
  m&=(y>=[164,157,158,153,155,154][i-16])&((x<=[38,45,43,42,42,43][i-16])|((x>=54)&(i>=19)))
  if i>=19:m|=(r>2*g)&(r>2*b)&(r>23)&(r<105)&(h>150)&(x>56)&(y>143)&(y<168)
 labels,n=nd.label(m,np.ones((3,3)))
 m&=np.bincount(labels.ravel())[labels]>=max(5,round(scale[k]*.068))
 assert m.any(),(k,i,d)
 # Bridge fragments only below opaque parts of the supplied actor.
 opaque=(h>184)&~m
 a=nd.binary_closing(m,iterations=2)
 filled=a|(opaque & nd.binary_closing(a,iterations=int(.29*scale[k])))
 # One origin per facing of the still and a fixed world registration for
 # each terminal sequence. The last chest source cell has a 4 px trim.
 if k=='Chest_Burst':anchor=[53,157 if i!=18 else 153]
 elif k=='Chunk_Death':anchor=[41,174]
 else:anchor=[[178,110],[163,137],[168,111],[177,109],[177,140],[171,115]][d]
 return m,filled,A(anchor,float)
W,H=440,272
axis=A([W//2,H//2])
def map_to_floor(mask,k,src,d,origin):
 yy,xx=np.indices((H,W))
 transform=project[src,:,:2]@np.linalg.inv(project[d,:,:2])
 uv=np.stack((xx-axis[0],yy-axis[1]),-1)@transform.T*(scale[k]/127.5)+origin
 return nd.map_coordinates(mask.astype(float),uv[:,:,::-1].transpose(2,0,1),order=1)> .45
def registered(k,mask):
 # R5 used an independent origin for stains. Restore the frozen body
 # origin once per strip, in the projected 127.5 px/m floor grid.
 delta={'Chest_Burst':(4,-38),'Chunk_Death':(-6,-32)}.get(k,(0,0))
 return np.roll(mask,delta[::-1],axis=(0,1))
def actor(k,i,d):
 r=table[mapping[k]][i][d]
 plate=Image.new('RGBA',(W,H))
 plate.alpha_composite(tile(r),tuple(axis-r[5:7]))
 return A(plate)[:,:,3]>104
def deposit(k,src):
 # Work entirely on one ground plane. Enforce monotone deposition.
 # Early splatter, later lobes and the narrow forearm gaps need
 # independent boundaries. Additional area goes under the actor first.
 keys=layout[k]
 prior=np.zeros((H,W),bool)
 final,_,p0=isolate(k,keys[-1],src)
 footprint=registered(k,map_to_floor(final,k,src,src,p0))
 permanent=actor(k,keys[-1],src)

 for i in keys:
  m,full,p=isolate(k,i,src)
  cover=actor(k,i,src)
  desired=registered(k,map_to_floor(m,k,src,src,p))
  hidden=registered(k,map_to_floor(full,k,src,src,p))&cover
  # Continue the contour into occluded space. Avoid exposing the other
  # costume's outline in uncovered areas. Reconstruct a thin inner rim.
  depth=nd.distance_transform_edt(~desired)
  reach=7 if k in single else 9
  under=cover&((depth<=reach)|(hidden&(depth<20)))
  if k=='Chunk_Death':
   # The three last cuts have a small trim discrepancy. A deposit may
   # become hidden, but it cannot slide sideways to chase each contour.
   safe=nd.binary_dilation(footprint,iterations=1)|permanent
   under &= (footprint|permanent)
   if i<21:desired &= (footprint|permanent) if i>=19 else safe if i==18 else nd.binary_dilation(safe,iterations=2)
  layer=desired|under
  if k=='Chest_Burst' and i>=15:
   # The rolling cheek is closer to the ground than the drawn silhouette.
   # Thread the small lobe around the ear, keeping the wrist clear.
   y,x=np.indices(desired.shape)
   layer|=np.roll(desired&(x>axis[0]+10),6,axis=0)
  if k=='Chunk_Death' and i>=19:
   # The left and right lobes meet below the rib cage.
   layer|=nd.binary_closing(desired,iterations=24)&cover
  # Fill the hidden fraction around the nearest visible edge.
  # The narrow outward band grows with surface occlusion.
  remaining=int((.88 if k not in single else .94)*map_to_floor(m,k,src,src,p).sum())-int(((prior|layer)&~cover).sum())
  if remaining>0:
   near=nd.distance_transform_edt(~(desired&~cover))
   cost=depth+.58*near
   y,x=np.indices(layer.shape)
   # Recover the cheek lobe before adding volume to a remote edge.
   if k=='Chest_Burst':
    cost+=8*(x<axis[0]+9)
   if k.startswith('LavStill') and src==1:cost+=4*(x<axis[0]+32)
   valid=(~cover)&(~layer)&(~prior)&(depth<5.2)&(near<7.5)
   if k=='Chunk_Death' and i!=21:valid&=footprint
   if k=='Chest_Burst':valid=(~cover)&(~layer)&(~prior)&(depth<9)&(near<14)
   if valid.any():
    threshold=np.partition(cost[valid],min(remaining,valid.sum()-1))[min(remaining,valid.sum()-1)]
    layer|=valid&(cost<=threshold)
  if k=='Chunk_Death':
   if i in (16,17):layer&=~cover|permanent
   if i>=18:
    # Complete the channel in the shadow of the rolling torso.
    layer|=nd.binary_closing(layer,iterations=28)&cover&permanent
   if i>16:layer|=nd.binary_dilation(layer,iterations=3)&cover&permanent
   # Spend each growth step at the visible edge of the registered
   # deposit. Prior pixels are fixed even when the leg uncovers them.
   ref=registered(k,map_to_floor(m,k,src,src,p))
   visible=prior&~cover
   count=max(0,int(ref.sum())-int(visible.sum()))
   inside=nd.distance_transform_edt(ref)
   near=nd.distance_transform_edt(~(ref&~cover))
   limit=nd.binary_dilation(footprint|permanent,iterations=3)
   valid=(~prior)&(~cover)&(near<=13)&limit
   cost=nd.distance_transform_edt(~ref)+.32*near-inside
   cost+=(~(permanent|footprint))*(2.25 if i<21 else 0)
   # Extend below the shins, storing the unseen core before the release.
   layer &= cover&permanent
   slots=np.flatnonzero(valid)
   rank=slots[np.argsort(cost.ravel()[slots],kind='stable')]
   # Account for antialiasing on the landed contour. Count the same
   # visible alpha as the decoded-plate measurement, including prior ink.
   low,high=0,min(len(rank),count+32)
   best=(float('inf'),0)
   alpha=np.median(A(cell(k,i,src))[m],axis=0)[3]
   while low<=high:
    n=(low+high)//2
    test=layer|prior
    test.ravel()[rank[:n]]=True
    delta=int(((nd.gaussian_filter(test.astype(float),.61)*alpha>=105)&~cover).sum())-int(ref.sum())
    best=min(best,(abs(delta),n))
    if delta<0:low=n+1
    else:high=n-1
   layer.ravel()[rank[:best[1]]]=True
  prior|=layer
  yield prior.copy(),np.median(A(cell(k,i,src))[m],axis=0)
def turn(mask,src,d):
 if src==d:return mask
 y,x=np.indices((H,W))
 uv=np.stack((x-axis[0],y-axis[1]),-1)@(project[src,:,:2]@np.linalg.inv(project[d,:,:2])).T+axis
 return nd.map_coordinates(mask.astype(float),uv[:,:,::-1].transpose(2,0,1),order=1)>.45
def build():
 atlas=Image.new('RGBA',(6*W,13*H));rows={};samples=0
 yy,xx=np.indices((H,W))
 for k,keys in layout.items():
  data={d:list(deposit(k,d)) for d in ([single[k]] if k in single else range(6))}
  for j,i in enumerate(keys):
   top=len(rows)*H
   rect=rows[mapping[k]+':'+str(i)]=[]
   for d in range(6):
    src=single.get(k,d)
    layer,color=data[src][j];mask=turn(layer,src,d)
    assert not (mask[:2].any() or mask[-2:].any() or mask[:,:2].any() or mask[:,-2:].any()),(k,i,d)
    depth=nd.distance_transform_edt(mask)
    tint=np.clip(depth*.72+np.sin(xx*.23+yy*.11)*2-4,-6,13)
    r,g,b,alpha=color
    a=np.stack((r+tint,g+tint*.29,b+tint*.17,alpha*nd.gaussian_filter(mask.astype(float),.61)),2)
    plate=Image.fromarray(a.astype('uint8'))
    left=d*W;atlas.paste(plate,(left,top))
    x,y,r,b=plate.getchannel('A').getbbox()
    x-=2;y-=2;r+=2;b+=2
    rect.append([x+left,y+top,r-x,b-y,W//2-x,H//2-y])
    samples+=1
 # The plain face-up defeat uses a smaller irregular lobe below the
 # shoulder, separate from both the clean hold and the catastrophic stain.
 rect=rows['wound']=[]
 yy,xx=np.indices((H,W))
 for d in range(6):
  v=np.stack((xx-axis[0],yy-axis[1]),-1)@np.linalg.inv(project[d,:,:2]).T/127.5
  x,y=v[:,:,0]+.077,v[:,:,1]+.475
  a=np.arctan2(y,x)
  edge=1+.083*np.sin(a*5+.8)+.068*np.sin(a*9-.4)+.038*np.sin(a*17)
  depth=np.maximum(0,edge-np.hypot(x/.354,y/.314))
  alpha=nd.gaussian_filter((depth>0).astype(float),.62)
  art=Image.fromarray(A(np.stack((67+depth*21,6+depth*8,6+depth*6,229*alpha),2),'uint8'))
  atlas.paste(art,(d*W,12*H))
  x,y,r,b=art.getchannel('A').getbbox()
  rect.append([d*W+x,12*H+y,r-x,b-y,W//2-x,H//2-y])
 atlas.save('art/human/ground.webp',lossless=True,method=5)
 for dest in [O,F]:(dest/'ground.json').write_text(json.dumps(rows,separators=(',',':')))
 print(samples,'floor plates',atlas.size)
if __name__=='__main__':build()

def visible():
 out=[];board=Image.new('RGB',(6*294,12*188),'#22201f')
 for k,keys in layout.items():
  for i in keys:
   for d in range(6):
    r=table[mapping[k]][i][d]
    a=Image.new('RGBA',(W,H))
    stain(a,mapping[k],i,d,*axis,1)
    b=Image.new('RGBA',(W,H));b.alpha_composite(tile(r),tuple(axis-r[5:7]))
    # The flight above the stain can extend outside this inspection crop.
    y,x=np.indices((H,W));xx,yy=axis
    floor=np.asarray(a)[:,:,3]>104;mask=np.asarray(b)[:,:,3]>104
    vis=floor&~mask
    row=dict(clip=k,key=i,heading=names[d],ground=int(floor.sum()),visible=int(vis.sum()))
    if d==single.get(k,d):
     source,_,p=isolate(k,i,d)
     m=registered(k,map_to_floor(source,k,d,d,p))
     row['source']=int(m.sum())
     row['iou']=round(float((m&vis).sum()/(m|vis).sum()),4)
     def centroid(u):return [round(float(np.mean(x[u])-xx),2),round(float(np.mean(y[u])-yy),2)]
     row['sourceXY']=centroid(m)
     if vis.any():
      row['modelXY']=centroid(vis);row['errorPx']=round(float(np.linalg.norm(A(row['modelXY'])-row['sourceXY'])),2)
    base=Image.new('RGBA',(W,H),'#6b6358');base.alpha_composite(a);base.alpha_composite(b)
    g=ImageDraw.Draw(base)
    text(g,(15,9),f"{names[d]}   {mapping[k]} {i}   /   {row['visible']} px",16)
    board.paste(base.resize((292,181)),(d*294,len(out)//6*188))
    out.append(row)
 board.save(F/'pools.jpg',quality=95)
 (F/'pool-masks.json').write_text(json.dumps(out,indent=1))
 print([(r['heading'],r['key'],r['source'],r['visible'],r.get('errorPx')) for r in out if 'source' in r])
