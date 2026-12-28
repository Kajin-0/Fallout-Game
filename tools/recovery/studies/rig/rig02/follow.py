"""Check the actual heading on leaving a labeled legacy action.
Uses live DOM events after the same natural approach as the walkthrough.
"""
from common import *
from experience import begin,finish
def run(file,out,tag,suit,expect):
    with chromium() as b,page(b,file,timeout=80000) as pg:
        if suit=='blue':
            pg.keyboard.press('3')
            pg.wait_for_function("PumpRig.snapshot().chosen==='blue'")
        spots={}
        def snap(name):
            v=spots[name]=current(pg);v['badge']=pg.evaluate("()=>{const e=document.querySelector('#rig-fallback');return e.hidden?'':e.innerText}")
            print(name,v['d'],v['cell'],v['lab']['id'],v['badge'],v['ap'],flush=True)
            pg.screenshot(path=out/'evidence'/(tag+'-'+name+'.jpg'),type='jpeg',quality=94)
        begin(pg)
        click(pg,873,471)
        pg.wait_for_function('!player.moving && PumpRig.current().mode==="i" && player.cell.x===873')
        click(pg,789,631)
        pg.wait_for_function('inBattle()&&!player.moving')
        pg.mouse.click(*point(pg,747,591),button='right')
        pg.wait_for_function('!state.combat.attackMode')
        click(pg,747,591)
        pg.wait_for_function('!player.moving && PumpRig.current().mode==="i"')
        pg.locator('#next').click()
        pg.wait_for_function("state.combat.turn==='player'&&!state.combat.action && state.combat.round===2",timeout=12000)
        snap('arrival')
        pg.locator('#enemy').click()
        pg.wait_for_function('PumpRig.snapshot().fallback && state.combat.action?.t>.075')
        snap('action')
        pg.wait_for_function('!state.combat.action&&!PumpRig.snapshot().fallback&&poseFor(player,state.combat)===0')
        pg.wait_for_timeout(100)
        snap('rest')
        log=finish(pg,out/'checks',tag)
        log['spots']=spots;log['stats']=pg.evaluate('PumpRig.stats')
        q=spots['rest'];expected=suit+'/i148'+str(q['d'])*2+'0@0'
        log['expected']=expected;log['match']=q['lab']['id']==expected
        save(out/'checks'/(tag+'.json'),log)
        assert spots['action']['badge']=='v9 · armor action' and not q['badge']
        assert q['ap']==7 and log['stats']['misses']==0
        if expect:assert log['match'],(expected,q['lab']['id'])
if __name__=='__main__':
    file,out=map(Path,sys.argv[1:3])
    for sub in ('checks','evidence'):(out/sub).mkdir(exist_ok=True,parents=True)
    for suit in (['blue'] if '--trial' in sys.argv else ['armor','blue']):
        run(file,out,sys.argv[3]+'-'+suit,suit,'--trial' not in sys.argv)
