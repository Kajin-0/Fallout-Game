"""Exact 50 fps screenshots and cue times from local Chromium."""
from base03 import *
from capture import center,PARAMS,SEED
import time
FPS=50;TOTAL=520
EVENTS=[(0,16,(873,471),'left'),(117,130,(1036,459),None),
        (154,175,'#pack','left'),(211,229,'.inv-done','left'),
        (241,260,(789,631),'left'),(301,317,'#enemy',None),
        (340,352,(747,591),'right'),(358,362,(747,591),'left'),
        (392,408,'#next','left'),(422,435,'park',None)]
def game(b,out,work):
    dst=directory(work/'yard')
    with page(b,out/'playable.html',init=(R2/'record_init.js').read_text(),timeout=80000) as pg:
        session=pg.context.new_cdp_session(pg)
        driver=(R2/'record.js').read_text().replace('const fps=60','const fps=50')
        pg.evaluate(driver,SEED)
        last=[560,610];pg.mouse.move(*last)
        for t in range(TOTAL):
            pg.evaluate('t=>recordYard.setup(t)',t)
            for a,z,tag,button in EVENTS:
                if t==a:dest=center(pg,tag)
                if a<=t<=z:
                    u=(t-a)/(z-a);s=u*u*(3-2*u)
                    pg.mouse.move(*[x+(y-x)*s for x,y in zip(last,dest)])
                    if t==z:
                        last=dest
                        if button:pg.mouse.down(button=button)
                if button and t==z+4:pg.mouse.up(button=button)
            r=pg.evaluate('recordYard.tick()');assert not r['miss']
            data=base64.b64decode(session.send('Page.captureScreenshot',PARAMS)['data'])
            (dst/f'{t:04}.jpg').write_bytes(data)
            if t%50==0:print(t,pg.evaluate('PumpRig.snapshot().id'),flush=True)
        log=pg.evaluate('recordYard.result()')
        log.update(fps=FPS,frames=TOTAL,seed=SEED,columns='frame x y phase moving strip fallback turn ap action modalOpen visualShift'.split())
        save(out/'checks/shoot.json',log)
        print([(x['frame'],x['id']) for x in log['events']],flush=True)
        assert not log['stats']['misses'] and not log['stats']['failed'] and log['audio']
        assert ''.join(e['action'] for e in log['events'] if e['id']=='step')=='RLRLRLRLR'
        assert log['story'][195][10] and not log['story'][244][10]
        assert [log['story'][i][8] for i in (331,390,519)]==[10,9,10]
        assert log['story'][-1][7]=='player'
def bench(b,out,work):
    dst=directory(work/'desk')
    with page(b,out/'comparison.html',ready='!!window.Desk03',timeout=85000) as pg:
        pg.evaluate('Desk03.pause()')
        shots=[]
        for j,d in enumerate(HEAD):
            pg.evaluate("j=>Desk03.select(String(j),214)",j)
            for t in range(32):
                rec=pg.evaluate('''t=>{
                  const s=Desk03.sample(20*t);
                  const dom=document.querySelector('#exposure-desk').shadowRoot;
                  const panels=Array.from(dom.querySelectorAll('canvas'));
                  return [s,panels.map(p=>p.toDataURL())]
                }''',t)
                s,panels=rec
                assert len(panels)==4 and s['dir']==d and s['pose']==1+t//4 and len(set(r['n'] for r in s['reads']))==1
                shots.append(s)
                for i,url in enumerate(panels):(dst/f'{d}-{t:02}-{i}.png').write_bytes(base64.b64decode(url.split(',')[1]))
            print(d,'32 frames x four',flush=True)
        save(out/'checks/loop-capture.json',shots)
if __name__=='__main__':
    out,work=map(Path,sys.argv[1:3])
    with chromium() as b:
        if 'game' in sys.argv:game(b,out,work)
        if 'bench' in sys.argv:bench(b,out,work)
