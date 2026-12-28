from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from binding import *
from model.paint import pigments,lamps,paints
from model.legs import legs
args=sys.argv[sys.argv.index('--')+1:]
out=Path(args[0]).resolve();out.mkdir(exist_ok=True,parents=True)
reset();pigments();lamps(sc)
add_action('C • Relaxed / six views',{1:read(ROOT/'data/neutral.json')})
for s,j in [('R',1),('L',-1)]:legs(s,j)
if '--legs' not in args:
    from model.core import core
    from model.arms import arms
    from model.head import head
    core()
    for s,j in [('R',1),('L',-1)]:arms(s,j)
    head()
configure();act('C');view('SE');labels()
export_mesh(out);store(out/'stance.blend')
if '--preview' in args:
    for d in (('SE','E','NE') if '--legs' in args else dirs):
        view(d);render(out/(d+'.png'),18)
