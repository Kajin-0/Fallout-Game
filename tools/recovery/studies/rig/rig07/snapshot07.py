"""Save the candidate before further changes."""
from stage07 import *
import shutil
for name in sys.argv[1:]:
 d=T/name;out=data/'stages'/name;out.mkdir(exist_ok=True,parents=True)
 for f in ['history.json','human-fit.json','walk-fit.json','iterations.json']:
    if (d/f).exists():shutil.copyfile(d/f,out/f)
 for t in ('study','clay'):
    if not (d/t).exists():continue
    imgs={a:Image.open(d/t/(a+'.png')).resize((320,368)) for a in dirs}
    row([im.crop((68,10,252,366)) for im in imgs.values()]).save(out/(t+'.png'))
    if t=='clay':
        survey=standing(imgs,read(A/'data/standing/human06.json'))
        print(name,survey['mean'],[(a,q['model']['height'],q['art']['height']) for a,q in survey['views'].items()])
 if (d/'poses').exists():
    grid([row([src(k).crop((40,0,280,368)),Image.open(d/'poses'/(k+'.png')).crop((40,0,280,368))]) for k in ['NW6','SW4','NE4']]).save(out/'p.png')
