"""Fixed measurements from a reopened file. No writing in base or previous studies."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import *
def detail(name,n,cam,angles):
    configure(custom=cam)
    for d in angles:
        view(d);render(dest/(name+'-'+str(d)+'.png'),n)
if __name__=='__main__':
    dest,look,mode,*extra=sys.argv[sys.argv.index('--')+1:]
    dest=Path(dest);dest.mkdir(exist_ok=True,parents=True)
    if look=='04':act('C')
    elif look=='liner':show('human');act('02')
    else:
        show(look);act('01' if look=='human' else '02')
    if '--clay' in extra:
        lamps(sc);sc.view_layers[0].material_override=clay()
    if mode=='pose':
        configure('human' if look=='human' and '--shared' not in extra else 'turnaround',float(extra[0]))
        for d in extra[2:]:
            if d.startswith('--'):continue
            view(d if d in dirs else float(d));render(dest/(d+'.png'),int(extra[1]))
    if mode=='face':
        detail('face',20,dict(width=480,height=504,ppm=1320,floor=(240,2330)),[30,90,155])
    if mode=='stance':
        configure('human' if look=='human' else 'turnaround')
        for d in dirs:view(d);render(dest/(d+'.png'),int(extra[0]))
