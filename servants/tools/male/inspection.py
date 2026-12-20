"""Selected final decoded plates, floor composites and native gameplay crops."""
from sources4 import *
from anatomy import skins
def boards():
 for s in skins:
  db=json.load(open(O/(s+'-table.json')))
  bank=json.load(open(O/(s+'-layers.json')))
  sets=[('body/Chest',3),('body/Chest',7),('body/Chest',10),('body/Chest',18),('body/Chunk',1),('body/Chunk',13),('body/Chunk',16),('body/Chunk',21),('body/Pool',0),('body/Supine',0),
        ('huntingRifle/Idle',2),('huntingRifle/Idle',4),('huntingRifle/Idle',6),('huntingRifle/Idle',11),('huntingRifle/Raise',1),('huntingRifle/Fire',1),('smg10/Fire',3),('smg10/Fire',5),('pistol/High',3),('pistol/Low',2)]
  w,h=376,362
  board=Image.new('RGB',(6*w,len(sets)*h),'#282722')
  for j,(k,i) in enumerate(sets):
   for d,r in enumerate(db[k][i]):
    a=Image.new('RGBA',(w-3,h-3),'#665f56')
    v=.98 if s=='T51b' else 1.03
    stain(a,k,i,d,w/2,257,v*(1.09*164/170 if s=='T51b' else 1))
    for label in ['shadows','actor','lights']:
     if label=='actor':rect=r;t=v
     else:
      row=bank[label].get(k+':'+str(i))
      if not row:continue
      rect=row[d];t=v*rect[7]
     place(a,w/2-rect[5]*t,257-rect[6]*t,tile(rect),t)
    text(ImageDraw.Draw(a),(8,h-32),f'{s}   {names[d]}    {k}   {i}',16)
    board.paste(a,(w*d,j*h))
  board.save(F/(s+'-inspection.jpg'),quality=96)
def native():
 rows=json.load(open(F/'game.json'))
 events={'Chunk':'Critical claw  /  Chunk','Chest':'Critical sting  /  Chest','Forward':'Ordinary rear hit  /  Forward','Back':'Ordinary frontal hit  /  Back','Retry':'Retry  /  restored checkpoint','smg10':'SMG burst','combatShotgun':'Combat shotgun burst  /  shared rifle','pistol':'Pistol  /  low shot'}
 reader=ff.read_frames(str(F/'game.mp4'));size=next(reader)['size'];w,h=616,562
 board=Image.new('RGB',(6*w,7*h),'#1b1a17')
 cases=[*range(11,14),25,29,32,34,36,40,55,64,91,95,99,101,102,106,108,110,115,127,138,158,162,174,181,186,208,215,226,239,247,248,250,251,254,273,275,277,293,309,310]
 assert len(cases)==42
 film=ff.write_frames(str(F/'game-indexed.mp4'),(size[0],size[1]+48),fps=16,codec='libx264',output_params=['-threads','3','-crf','14','-movflags','+faststart'])
 film.send(None)
 for i,p in enumerate(reader):
  im=Image.frombytes('RGB',size,p)
  r=rows[i];event=r['event']
  label='SMG single  /  miss' if event=='smg10' and i>=304 else events[event]
  detail=str(r.get('light') or r['pose']) if isinstance(r.get('pose'),str) else 'Retry' if event=='Retry' else 'Yard'
  if r.get('stain'):detail+='    ·    pool'
  if r.get('modal'):detail+='    ·    defeat panel'
  output=Image.new('RGB',(size[0],size[1]+48),'#1b1a17');output.paste(im,(0,0))
  text(ImageDraw.Draw(output),(17,size[1]+9),f'n{i:03}     /     {label}     /     {detail}',21)
  film.send(output.tobytes())
  if i in cases:
   a=im.crop((462,261,770,527)).resize((616,532),Image.Resampling.LANCZOS)
   n=cases.index(i);x=n%6*w;y=n//6*h
   board.paste(a,(x,y));text(ImageDraw.Draw(board),(x+10,y+h-24),f'n{i}   /   {label}   /   {detail}',14)
 film.close()
 board.save(F/'game-detail.jpg',quality=96)
def stills():
 # Preserve the actual registration and framing of the indexed comparison.
 sets={'floor-detail':(list(range(425,473,4)),255),'landings-close':([391,392,394,396,398,414,416,417,418,419,421,424],145)}
 rd=ff.read_frames(str(F/'quarter.mp4'));size=next(rd)['size']
 w=size[0];boards={k:Image.new('RGB',(w,(564-y)*len(indices)),'#1b1a17') for k,(indices,y) in sets.items()}
 manifest=list(__import__('csv').DictReader(open(F/'frames.csv')))
 for n,data in enumerate(rd):
  for label,(indices,y) in sets.items():
   if n not in indices:continue
   base=boards[label];a=manifest[n];z=indices.index(n)*(564-y)
   base.paste(Image.frombytes('RGB',size,data).crop((0,y,w,530)),(0,z+32))
   for j,tag in enumerate(['Supplied','R6','R7']):
    text(ImageDraw.Draw(base),(w*j//3+12,z+4),f"n{n}    {tag}    /    {a['heading']}    {a['clip'][5:]} {a['key']}",16)
 for label,b in boards.items():b.save(F/(label+'.jpg'),quality=96)
if __name__=='__main__':boards();native();stills()
