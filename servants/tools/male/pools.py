"""Recover visible stains, then complete the occluded parts on a fixed floor."""
from sources4 import *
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
 belt=A(marks[k]['frames'][d if k.startswith('Lav') else i]['belt'],float)
 # The supplied strips have uneven crops. Register the landed belt once.
 if k=='Chest_Burst':belt=A([58,144 if i!=18 else 140])
 if k=='Chunk_Death':belt=A([43,150])
 return m,filled,belt+[0,scale[k]*.182]
W,H=384,186
axis=A([W//2,H//2])
def map_to_floor(mask,k,src,d,origin):
 yy,xx=np.indices((H,W))
 transform=project[src,:,:2]@np.linalg.inv(project[d,:,:2])
 uv=np.stack((xx-axis[0],yy-axis[1]),-1)@transform.T*(scale[k]/127.5)+origin
 return nd.map_coordinates(mask.astype(float),uv[:,:,::-1].transpose(2,0,1),order=1)> .45
def build():
 atlas=Image.new('RGBA',(6*W,12*H));rows={};samples=0
 for k,keys in layout.items():
  cum=[np.zeros((H,W),bool) for _ in range(6)]
  for i in keys:
   top=len(rows)*H
   rect=rows[mapping[k]+':'+str(i)]=[]
   for d in range(6):
    src=single.get(k,d)
    m,full,p=isolate(k,i,src)
    # Fixed profile depth adjustment for the wider settled mesh. Expand
    # the first chest drop past the sleeve before the second lobe appears.
    if k.startswith('Lav') and d in (1,4):p=p-[0,9]
    if k=='Chest_Burst' and i==14:full=nd.binary_dilation(full,iterations=2);p=p+[3,-6]
    if k=='Chunk_Death' and i>=19:full=nd.binary_erosion(full,iterations=1)
    mask=map_to_floor(full,k,src,d,p)
    # A small grounded fragment precedes the larger stain by one key.
    mask=nd.binary_closing(mask,iterations=2)|cum[d]
    cum[d]=mask
    assert not (mask[:2].any() or mask[-2:].any() or mask[:,:2].any() or mask[:,-2:].any()),(k,i,d)
    depth=nd.distance_transform_edt(mask)
    yy,xx=np.indices(mask.shape)
    tint=np.clip(depth*.81+np.sin(xx*.23+yy*.11)*2,0,18)
    a=np.stack((61+tint,5+tint*.34,5+tint*.18,225*nd.gaussian_filter(mask.astype(float),.63)),2)
    if k=='Chunk_Death' and i==16:a[:,:,0]+=27
    plate=Image.fromarray(a.astype('uint8'))
    left=d*W;atlas.paste(plate,(left,top))
    x,y,r,b=plate.getchannel('A').getbbox()
    x-=2;y-=2;r+=2;b+=2
    rect.append([x+left,y+top,r-x,b-y,W//2-x,H//2-y])
    samples+=1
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
     m=map_to_floor(source,k,d,d,p)
     row['source']=int(m.sum())
     row['iou']=round(float((m&vis).sum()/(m|vis).sum()),4)
     def centroid(u):return [round(float(np.mean(x[u])-xx),2),round(float(np.mean(y[u])-yy),2)]
     row['sourceXY']=centroid(m)
     if vis.any():
      row['modelXY']=centroid(vis);row['errorPx']=round(float(np.linalg.norm(A(row['modelXY'])-row['sourceXY'])),2)
    base=Image.new('RGBA',(W,H),'#6b6358');base.alpha_composite(a);base.alpha_composite(b)
    g=ImageDraw.Draw(base)
    text(g,(15,9),f"{names[d]}   {mapping[k]} {i}   /   {row['visible']} px",16)
    board.paste(base.resize((292,164)),(d*294,len(out)//6*188))
    out.append(row)
 board.save(F/'pools.jpg',quality=95)
 (F/'pool-masks.json').write_text(json.dumps(out,indent=1))
 print([(r['heading'],r['key'],r['source'],r['visible'],r.get('errorPx')) for r in out if 'source' in r])
