"""Compare every supplied view at a fixed scale with one origin per view and take."""
from review import *
from scipy.ndimage import binary_erosion
prev=json.load(open(O/'prev/Vault-table.json'))
@lru_cache(2)
def oldpage(f):return Image.open(Path(os.environ['W5'])/'art/human'/f).convert('RGBA')
def center(a):
 # Blue fabric is a stable fiducial for the multi-view trunk trajectory.
 m=np.asarray(a).astype(float);r,g,b,h=m.transpose(2,0,1)
 y,x=np.where((h>200)&(b>r*1.29)&(b>g*1.11)&(b>47))
 if len(x)<100:y,x=np.where(h>200)
 return A([x.mean(),y.mean()])
def canvas(im,s,origin):
 bg=Image.new('RGBA',(672,602))
 place(bg,*origin,im,s)
 mask=np.asarray(bg)[:,:,3]>200
 assert not mask[[0,-1],:].any() and not mask[:,[0,-1]].any()
 return mask
def art(r,old):
 name,x,y,w,h,dx,dy,*_=r
 im=(oldpage if old else page)(name)
 return im.crop((x,y,x+w,y+h)),A([dx,dy])
def panel(a,b):
 u=np.zeros((*a.shape,3),'uint8')+[29,31,32]
 u[a]=[239,154,76];u[b]=[71,187,212];u[a&b]=[215,219,206]
 u[a&~binary_erosion(a)]=[244,142,63]
 return Image.fromarray(u.astype('uint8'))
def run():
 dest=F/'overlays';dest.mkdir(exist_ok=True)
 frozen=json.load(open(Path(os.environ['R5'])/'proof/silhouettes.json'))['origins']
 refcsv={};data=[];index=[];S=126
 for key,r in [(k,ref[k]) for k in marks]:
  sheet=Image.open(R/'source'/r['file']).convert('RGBA')
  n=r['framesPerDirection'];pairs={};reg={};z=S/scale[key];p=S/127.5
  for d in [single[key]] if key in single else range(6):
   offsets=[]
   for i in range(n):
    j=d if r['facingAxis']=='column' else i
    row=d if r['facingAxis']=='row' else 0
    source=sheet.crop((r['x'][j],r['y'][row],r['x'][j+1],r['y'][row+1]))
    a=art(prev[mapping[key]][i][d],True)
    b=art(table[mapping[key]][i][d],False)
    for im,o in (a,b):offsets.append(center(source)*z-(center(im)-o)*p)
    pairs[d,i]=source,a,b
   reg[d]=A(frozen[key][names[d]])*z
  refcsv[key]={names[d]:(v/z).round(3).tolist() for d,v in reg.items()}
  cols=3 if len(pairs)>3 else len(pairs)
  grid=Image.new('RGB',(cols*781,45+((len(pairs)+cols-1)//cols)*348),'#15191a')
  text(ImageDraw.Draw(grid),(8,9),key+'     •     supplied in orange     /     model in cyan     /     overlap in ivory     •     each pair R5 then R6',20)
  for j,((d,i),(source,a,b)) in enumerate(pairs.items()):
   origin=A([336,382])
   # Common board framing. Both versions share the same camera, scale and offset.
   if 'Thrust' in key:origin[0]-=44
   if mapping[key] in ('body/Pool','body/Supine'):origin[1]-=72
   refmask=canvas(source,z,origin-reg[d])
   row=dict(clip=key,key=i,direction=names[d])
   for t,(im,o) in enumerate((a,b)):
    m=canvas(im,p,origin-o*p)
    assert m.any() and refmask.any()
    val=float((refmask&m).sum()/(refmask|m).sum())
    label=['R5','R6'][t];row[label]=round(val,6)
    board=panel(refmask,m).resize((388,348),Image.Resampling.LANCZOS)
    text(ImageDraw.Draw(board),(7,6),f'{names[d]}   {i}    {label}     {val:.3f}',14)
    grid.paste(board,(j%cols*781+389*t,45+j//cols*348))
   data.append(row)
  grid.save(dest/(key+'.jpg'),quality=92)
  index.append(key)
 assert len(data)==771
 def compare(rows):
  return {l:dict(mean=round(float(np.mean([v[l] for v in rows])),5),median=round(float(np.median([v[l] for v in rows])),5),worst=min(rows,key=lambda v:v[l])) for l in ['R5','R6']}
 out=dict(all=compare(data),byClip={k:compare([r for r in data if r['clip']==k]) for k in index},origins=refcsv,rows=data)
 (F/'silhouettes.json').write_text(json.dumps(out,indent=1))
 print(out['all'])
if __name__=='__main__':run()
