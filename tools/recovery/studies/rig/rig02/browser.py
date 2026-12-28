"""Exercise the two file:// applications with no network or server.
Native input, real browser clocks and post-decode bitmap counters.
"""
from common import *
from listen import stats
from PIL import Image
MEMORY=(HERE/'browser_memory.js').read_text()
READY='window.walkLab?.available()'
def screen(pg,out,name):
    if out:pg.screenshot(path=out/'evidence'/(name+'.jpg'),type='jpeg',quality=95)
def appearance(pg,name):
    pg.keyboard.press({'v9':'1','armor':'2','blue':'3'}[name])
    pg.wait_for_function("s=>PumpRig.snapshot().chosen===s&&PumpRig.snapshot().id.startsWith(s+'/')",arg=name,timeout=15000)
def actor_size(pg,h):
    pg.locator('#suit').click();pg.locator('.cr-style').click()
    pg.locator('#scale button').nth([96,148,214].index(h)).click()
    pg.locator('#window .choices button').last.click()
    pg.locator('.cr-footer [data-verb=Done]').click()
    pg.wait_for_function('h=>!modal.open&&armorSize===h',arg=h)
def timing(frames):
    if not frames:return None
    return dict(stats=stats(frames),over25=sum(t>25 for t in frames),over50=sum(t>50 for t in frames),n=len(frames))
def measure(pg,isLab=False):
    pg.wait_for_function('readMemory().pending===0',timeout=20000)
    reading=pg.evaluate('''lab=>{const v=lab?walkLab.snapshot():PumpRig.snapshot();return {bitmaps:readMemory(),cache:lab?v.stats:PumpRig.stats,
        referenceBytes:lab?v.historyBytes:0,entries:Object.keys(rigIndex).length,
        encodedLength:Object.values(rigArt).reduce((total,s)=>total+s.length,0)}}''',isLab)
    c=reading['cache'];b=reading['bitmaps']
    assert not c['failed'] and not c.get('missing'),reading
    assert not c['absent'] and not c['misses'] and c['peak']<=c['limit'],reading
    assert c['used']+reading['referenceBytes']==b['live'],reading
    assert c['evicted']==b['closed'] and b['peak']<=c['limit']+reading['referenceBytes'],reading
    return reading
def home(pg):
    pg.wait_for_function('''Boolean(art.scorpionWalk)&&new Set(art.sheets).size===6&&!!PumpRig.snapshot().id''',timeout=30000)
def player(pg,evidence,mode):
    home(pg)
    status=current(pg)
    assert status['lab']['id']=='armor/i148220@0' and not status['combatOnly']
    assert status.get('ctx') is None and pg.evaluate('!audio.enabled')
    res=dict(secondsReady=pg.loadSeconds,initial=status['lab'],atLaunch=measure(pg),gestures=[])
    if mode=='second':return res
    pg.locator('#menu').click()
    pg.locator('#window .choices button').nth(1).click()
    text=pg.locator('#window').inner_text()
    assert 'v9 armor' in text and 'Blue 13' in text
    screen(pg,evidence,'appearance')
    pg.locator('#window .choices button').first.click()
    pg.wait_for_function("PumpRig.snapshot().id?.startsWith('v9/')")
    res['gestures'].append(current(pg)['lab'])
    for suit in ['armor','blue','v9','armor']:
        appearance(pg,suit);res['gestures'].append(current(pg)['lab'])
    pg.wait_for_function("audio.trackReady&&audio.ctx.state==='running'")
    pg.keyboard.press('m')
    pg.wait_for_function("!audio.enabled&&audio.ctx.state==='suspended'")
    pg.locator('#sound').click()
    pg.wait_for_function("audio.enabled&&audio.ctx.state==='running'")
    res['muteAndResume']=True
    if mode!='pilot':
        for h in (96,148,214):
            actor_size(pg,h)
            res['gestures'].append(dict(size=h,look=current(pg)['lab']))
    pg.evaluate('''()=>{window.framesProbe=[];let last=0;function tick(t){
        if(player.moving)framesProbe.push([t,player.x,player.y,player.phase,PumpRig.snapshot().id,PumpRig.snapshot().missing||'']);
        if(!framesProbe.length||player.moving)requestAnimationFrame(tick)
    }requestAnimationFrame(tick)}''')
    click(pg,873,471)
    pg.wait_for_function('player.moving&&player.cell.x>=621')
    if mode!='pilot':
        appearance(pg,'blue')
        pg.wait_for_function('player.cell.x>=705')
        appearance(pg,'v9')
        pg.wait_for_function('player.cell.x>=747')
        appearance(pg,'armor')
    pg.wait_for_function("!player.moving&&player.cell.x===873&&PumpRig.current().mode==='i'")
    rows=pg.evaluate('framesProbe');assert len(rows)>=10 and all(e[4] and not e[5] for e in rows)
    seen=list(dict.fromkeys(r[4].split('/')[0] for r in rows))
    assert seen==(['armor'] if mode=='pilot' else ['armor','blue','v9']),seen
    res.update(keeper=current(pg)['lab'],frameIntervalMs=timing([b[0]-a[0] for a,b in zip(rows,rows[1:])]),
               liveSwitches=seen,playback=rows,final=measure(pg))
    assert res['keeper']['id']=='armor/i148110@0',res['keeper']
    return res

def snap(pg,t=None):
    pg.wait_for_function(READY,timeout=20000)
    v=pg.evaluate('t=>t==null?walkLab.snapshot():walkLab.seek(t)',t)
    assert not v['busy'] and len(v['selection'])==3
    keys=[r['id'] for r in v['selection']]
    assert keys[0].startswith('v9/') and all(k.startswith(v['suit']+'/') for k in keys[1:]),keys
    assert not v['stats']['misses'] and not v['stats']['failed']
    return v
def observation(v):
    return {k:v[k] for k in ('suit','h','d','t','to','clip','soles','joints','grid','speed','zoom','playing','duration','focusTime')}|dict(
       selection=[r['id'] for r in v['selection']],errors=[r['err'] for r in v['selection']])
def lab(pg,evidence,mode):
    v=snap(pg)
    assert v['playing'] and not v['audio'] and v.get('audioState') is None
    result=dict(secondsReady=pg.loadSeconds,initial=observation(v),atLaunch=measure(pg,True))
    if mode=='second':return result
    pg.locator('#play').click();assert not snap(pg)['playing']
    keep=snap(pg,1600);screen(pg,evidence,'comparison')
    assert keep['selection'][2]['id']=='armor/w214011@0'
    pg.locator('#next').click();assert snap(pg)['t']==1610
    pg.locator('#back').click();assert snap(pg)['t']==1600
    pg.evaluate('document.activeElement.blur()')
    pg.keyboard.press('Shift+ArrowLeft');assert snap(pg)['t']==1520
    pg.keyboard.press('Shift+ArrowRight');assert snap(pg)['t']==1600
    pg.locator('#rewind').click();assert snap(pg)['t']==0
    pg.locator('#audio').click();assert snap(pg)['audio']
    pg.locator('#play').click()
    pg.wait_for_function("walkLab.snapshot().events.length>=6 && walkLab.snapshot().music",timeout=12000)
    pg.locator('#play').click();a=snap(pg)
    seq=a['events'][:6];assert [e['time'] for e in seq]==[160,480,800,1120,1440,1760]
    assert ''.join(e['side'] for e in seq)=='RLRLRL'
    assert all(0<=e['observed']-e['time']<=75.001 for e in seq)
    result.update(realTimeEvents=seq,frameIntervalMs=timing(a['timing']),trackDecoded=a['music'])
    pg.evaluate('document.activeElement.blur()');pg.keyboard.press('m')
    pg.wait_for_function("!walkLab.snapshot().audio&&walkLab.snapshot().audioState==='suspended'")
    pg.locator('#looks-blue').click();v=snap(pg,1630)
    assert v['suit']=='blue' and v['selection'][2]['id']=='blue/w214011@30'
    for k in ('soles','joints','grid'):pg.locator('#modes-'+k).click()
    pg.select_option('#zoom','1.5');pg.select_option('#rate','0.125')
    v=snap(pg);assert v['speed']==.125 and v['zoom']==1.5 and v['soles'] and v['joints'] and v['grid']
    screen(pg,evidence,'comparison-markers')
    result['diagnostics']=observation(v)
    for k in ('soles','joints','grid'):pg.locator('#modes-'+k).click()
    pg.select_option('#zoom','1')
    result['layouts']=[]
    for w,h in [(1600,900),(1366,768),(390,844),(1600,900)]:
        pg.set_viewport_size(dict(width=w,height=h));pg.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>r(1)))')
        sizes=pg.evaluate("""()=>({width:innerWidth,height:innerHeight,docW:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight,
             controls:document.querySelector('.times').getBoundingClientRect().bottom,
             panes:[...document.querySelectorAll('canvas')].map(c=>[c.width,c.height,c.clientWidth,c.clientHeight])})""")
        assert sizes['docW']<=w+1 and all(a and b and c and d for a,b,c,d in sizes['panes']),sizes
        result['layouts'].append(sizes)
    if mode!='pilot':
        choices=[]
        for name in ('old','flat','global','toe','start','left','right','reverse','zig','interrupt','neutral','line'):
            pg.select_option('#sequence',name);v=snap(pg)
            t=v['focusTime'];x=snap(pg,t);assert x['clip']==name
            if name=='old':
                assert x['selection'][2]['id']=='armor/w148121@0'
                pg.locator('#modes-soles').click()
                pg.select_option('#zoom','2');snap(pg,960);screen(pg,evidence,'comparison-seam')
            if name in ('flat','global','start','toe'):
                focus=pg.evaluate('id=>reference.focus[id]',name)
                assert x['soles'] and x['h']==focus['h'] and x['suit']==focus['suit']
                assert x['selection'][2]['id'].split('/')[1][4:6]==str(focus['a'])+str(focus['b'])
                if name=='toe':
                    pg.select_option('#zoom','3.5');snap(pg,t+140);screen(pg,evidence,'comparison-worst')
            choices.append(observation(x))
        pg.select_option('#zoom','1')
        if mode=='full':
            for suit in ('armor','blue'):
                pg.locator('#looks-'+suit).click();snap(pg)
                pg.select_option('#sequence','turn')
                for j,d in enumerate(HEAD):
                    pg.locator('#bearings-'+str(j)).click()
                    h=[96,148,214][j%3]
                    pg.select_option('#size',str(h));k=(j+3)%6
                    pg.select_option('#to',str(k));x=snap(pg,980)
                    assert x['selection'][2]['id']==f'{suit}/w{h:03}{j}{k}1@20'
                    choices.append(observation(x))
            # Stress real pending decodes through a burst of selector changes.
            pg.evaluate("""()=>{for(const d of [1,3,0,5,2,4,3,1])document.querySelector('#bearings-'+d).click()}""")
            x=snap(pg,980);assert x['d']==1
            choices.append(observation(x))
            pg.evaluate("""async()=>{
               await walkLab.change({suit:'armor',clip:'turn',h:148,d:3,to:4,t:960});
               const requests=[];
               for(const suit of ['blue','armor'])for(const to of [1,2,0,4,3,5])for(const d of [4,2]){
                  requests.push(walkLab.change({suit,d,to}))
               }
               await Promise.all(requests);
            }""")
            x=snap(pg,980);assert x['selection'][2]['id']=='armor/w148251@20'
            result['rapidSelections']=dict(count=24,final=observation(x),counter=x['stats'])
        result['selections']=choices
        pg.select_option('#sequence','keeper');snap(pg)
    result['final']=measure(pg,True)
    return result
def inspect(dest,work,mode):
    work.mkdir(exist_ok=True,parents=True)
    out=dest if mode=='full' else None
    checks=dict(method='Playwright. Chromium file URLs. Fresh offline context on each load. Event timing is observed on real animation frames. The first and second loads use separate contexts in the same process, with ordinary OS file caches. ImageBitmap byte counts use 4 bytes per pixel and track actual close calls. HTML image and canvas backing estimates, compressed bytes and JS heap are separate. Decoder internals and GPU copies are not measured.',mode=mode)
    with chromium() as b:
        checks['browser']=b.version
        for name,fn in [('comparison',lab),('playable',player)]:
            file=dest/(name+'.html')
            observations=[]
            for which in [mode,'second']:
                with page(b,file,ready=READY if name=='comparison' else 'typeof ready!=="undefined"&&ready',init=MEMORY,timeout=95000) as pg:
                    sample=fn(pg,out,which)
                    print(name,which,'load',round(sample['secondsReady'],3),'s','cache',sample.get('final',sample['atLaunch'])['cache'],flush=True)
                observations.append(sample)
            checks[name]=dict(sha256=sha(file),bytes=file.stat().st_size,opens=observations,errors=0,externalRequests=0)
            save(work/'browser.json',checks)
if __name__=='__main__':inspect(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3] if len(sys.argv)>3 else 'full')
