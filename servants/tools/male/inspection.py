"""Selected final decoded plates, floor composites and native gameplay crops."""
from sources4 import *
from anatomy import skins
def boards():
 for s in skins:
  db=json.load(open(O/(s+'-table.json')))
  sets=[('body/Chest',3),('body/Chest',7),('body/Chest',10),('body/Chest',18),('body/Chunk',1),('body/Chunk',13),('body/Chunk',16),('body/Chunk',21),('body/Pool',0),('body/Supine',0),
        ('huntingRifle/Raise',1),('huntingRifle/Fire',1),('smg10/Fire',3),('smg10/Fire',5),('pistol/High',3),('pistol/Low',2)]
  w,h=376,362
  board=Image.new('RGB',(6*w,len(sets)*h),'#282722')
  for j,(k,i) in enumerate(sets):
   for d,r in enumerate(db[k][i]):
    a=Image.new('RGBA',(w-3,h-3),'#665f56')
    v=.98 if s=='T51b' else 1.03
    stain(a,k,i,d,w/2,257,v*(1.09*164/170 if s=='T51b' else 1))
    place(a,w/2-r[5]*v,257-r[6]*v,tile(r),v)
    text(ImageDraw.Draw(a),(8,h-32),f'{s}   {names[d]}    {k}   {i}',16)
    board.paste(a,(w*d,j*h))
  board.save(F/(s+'-inspection.jpg'),quality=96)
def native():
 cases=list(range(114,121))+list(range(132,139))+list(range(150,157))+list(range(166,180))+list(range(193,200))+list(range(380,387))
 src=ff.read_frames(str(F/'game.mp4'));size=next(src)['size'];w,h=616,562
 board=Image.new('RGB',(7*w,7*h),'#1b1a17')
 for i,p in enumerate(src):
  if i not in cases:continue
  im=Image.frombytes('RGB',size,p)
  a=im.crop((461,258,769,524)).resize((616,532),Image.Resampling.LANCZOS)
  n=cases.index(i);x=n%7*w;y=n//7*h
  board.paste(a,(x,y));text(ImageDraw.Draw(board),(x+10,y+h-24),f'game   n{i}    /    2×',16)
 board.save(F/'game-detail.jpg',quality=96)
if __name__=='__main__':boards();native()
