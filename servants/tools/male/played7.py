"""Review the actual 1536 x 896 browser capture, after the stop."""
from review import *
rows=json.load(open(F/'standard/rifle-game.json'))
frames=ff.read_frames(str(F/'standard/rifle-game.mp4'))
info=next(frames)
assert info['fps']==16 and info['size']==(1536,896)
board=Image.new('RGB',(5*300,3*278),'#1b1a17')
seen=set()
for i,b in enumerate(frames):
 row=rows[i]
 if '/Idle:' not in row['pose']:continue
 j=int(row['pose'].split(':')[1])
 if j in seen:continue
 seen.add(j)
 x,y=j%5*300,j//5*278
 f=Image.frombytes('RGB',info['size'],b)
 board.paste(f.crop((674,272,823,397)).resize((298,250),Image.Resampling.LANCZOS),(x,y))
 text(ImageDraw.Draw(board),(x+6,y+252),f'Idle {j:02}    /    n{i:03}',15)
assert i==189 and len(seen)==15
board.save(F/'played-idle.jpg',quality=96)
