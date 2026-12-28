"""Deterministic frame-by-frame capture of the actual local Pump 07 page.
The gameplay callback, controls, state, drawing, cues and route are unchanged.
"""
from common import *
import base64
FPS=60
FULL=990
SEED=161207
PARAMS=dict(format='jpeg',quality=96,fromSurface=True,optimizeForSpeed=True)
def text(name):return (HERE/name).read_text()
def actions():
    # Inclusive motion, down and up. A right-click cancels target mode.
    return [(28,62,(873,471),'left'),(184,209,(1036,459),None),
      (266,298,'#pack','left'),(381,416,'.inv-done','left'),
      (437,464,(789,631),'left'),(518,545,'#enemy',None),
      (601,623,(747,591),'right'),(648,652,(747,591),'left'),
      (708,745,'#next','left'),(786,822,'park',None)]
SHOTS={0:'entry',66:'go',137:'diagonal',165:'pivot',247:'keeper',344:'pack',429:'closed',
       473:'departure',572:'target',639:'move',689:'spent',763:'enemy',853:'close',966:'neutral'}
def center(pg,name):
    if name=='park':return [1567,878]
    if isinstance(name,tuple):return point(pg,*name)
    pos=pg.locator(name).bounding_box()
    assert pos,name
    return [pos['x']+pos['width']*.5,pos['y']+pos['height']*.5]
def capture(browser,file,work,look,emit=None,total=FULL,shots=True):
    work.mkdir(parents=True,exist_ok=True)
    stem=look+'-'
    timer=time.perf_counter()
    with page(browser,file,init=text('record_init.js'),timeout=80000) as pg:
        pg.wait_for_function("new Set(art.sheets).size===6&&!!art.scorpionWalk",timeout=30000)
        if look=='blue':
            pg.keyboard.press('3');pg.wait_for_function("PumpRig.snapshot().chosen==='blue'")
        session=pg.context.new_cdp_session(pg)
        pg.evaluate(text('record.js'),SEED)
        last=[456,654];pg.mouse.move(*last)
        logs={}
        plan=actions()
        for frame in range(total):
            pg.evaluate("f=>recordYard.setup(f)",frame)
            for a,b,at,button in plan:
                if frame==a:dest=center(pg,at)
                if a<=frame<=b:
                    u=(frame-a)/(b-a);s=u*u*(3-2*u)
                    pg.mouse.move(*[x+(y-x)*s for x,y in zip(last,dest)])
                    if frame==b:
                        last=dest
                        if button:pg.mouse.down(button=button)
                if button and frame==b+4:pg.mouse.up(button=button)
            result=pg.evaluate("recordYard.tick()")
            if result['miss']:raise RuntimeError((frame,pg.evaluate('PumpRig.snapshot()')))
            shot=SHOTS.get(frame)
            if emit or shots and shot:
                params=PARAMS
                data=base64.b64decode(session.send('Page.captureScreenshot',params)['data'])
                if emit:emit(data)
                if shot and shots:(work/(stem+shot+'.jpg')).write_bytes(data)
            if shot:
                logs[shot]=current(pg)
                print(look,frame,shot,*logs[shot]['cell'],logs[shot]['lab']['id'],logs[shot]['turn'],logs[shot]['ap'],logs[shot]['hint'],flush=True)
        rec=pg.evaluate('recordYard.result()')
        rec.update(states=logs,loadSeconds=pg.loadSeconds,secondsReal=time.perf_counter()-timer,frames=total,look=look,seed=SEED,
             columns='frame x y phase moving strip fallback turn ap action modalOpen visualShift'.split())
        save(work/(stem+'capture.json'),rec)
        assert rec['stats']['misses']==0 and not rec['stats']['absent'] and not rec['stats']['failed']
        if total>247:
            assert logs['keeper']['cell']==[873,471] and logs['keeper']['hint']=='Talk to Mrs. Mendia'
        if total>=FULL:
            assert logs['pack']['modal'] and not logs['closed']['modal']
            assert logs['target']['combat'] and logs['target']['art']=='text'
            assert logs['neutral']['turn']=='player' and logs['neutral']['pose']==0
            assert [logs[k]['ap'] for k in ('target','spent','neutral')]==[10,9,10]
            assert logs['target']['d']==logs['neutral']['d']==3
            assert logs['neutral']['cell']==[747,591]
            assert ''.join(e['action'] for e in rec['events'] if e['id']=='step')=='RLRLRLRLR'
        print('Playback',look,rec['secondsReal'],len(rec['events']),'sounds',flush=True)
        return rec
if __name__=='__main__':
    with chromium() as b:capture(b,Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3])
