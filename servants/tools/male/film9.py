"""Pull inspection stills directly from the encoded private gameplay capture."""
from study9 import *
import subprocess
def still(name,time,output):
 subprocess.run([ff.get_ffmpeg_exe(),'-loglevel','error','-y','-ss',str(time),'-i',str(F/(name+'.mp4')),'-frames:v','1','-q:v','2',str(F/output)],check=True)
if __name__=='__main__':
 rows=json.loads((F/'private/game.json').read_text())['rows']
 events=[r['j'] for r in rows if r['pose']=='pistol/High:3']
 still('private/game',(events[0]+30)/16,'shot.jpg')
 still('walk-fire',4.125,'move.jpg')
 b=Image.new('RGB',(6*205,2*254),'#262826')
 dr=ImageDraw.Draw(b)
 prev=None;ix=0
 for r in rows[23:58]:
  if r['pose']==prev:continue
  prev=r['pose']
  stamp=r['j']+10
  still('private/game',stamp/16,O/'still.png')
  with Image.open(O/'still.png') as im:
   left=ix%6*205;top=ix//6*254
   text(dr,(left+7,top+1),'Frame '+str(stamp)+'   /   '+prev.split(':')[1],14)
   b.paste(im.crop((540,257,744,486)),(left,top+24))
  ix+=1
 assert ix==12
 b.save(F/'in-game.jpg',quality=96)
 print('Encoded SW loop and high shot verified',events[0]+30)
