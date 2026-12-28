"""Real-time, paired browser playback of the selected in-yard fix."""
from experience import *
from yardstudy import study
def run(file,output,base,tag):
    (output/'checks').mkdir(parents=True,exist_ok=True)
    (output/'evidence').mkdir(parents=True,exist_ok=True)
    opts=[(base,'v9','v9')]
    with chromium() as b:
        for choice,suffix in [('2','Armor'),('3','Blue')]:
            with page(b,file) as pg:
                if choice=='3':
                    pg.keyboard.press(choice);pg.wait_for_function("PumpRig.snapshot().chosen==='blue'")
                name=tag+suffix
                result=play(pg,output,name)
                stats=pg.evaluate('PumpRig.stats')
                save(output/'checks'/(name+'-cache.json'),stats)
                print(choice,stats,flush=True)
                opts.append((output,name,tag+' · '+suffix))
    study(output/'evidence'/(tag+'-yard.jpg'),opts)
if __name__=='__main__':run(*[Path(p) for p in sys.argv[1:4]],sys.argv[4])
