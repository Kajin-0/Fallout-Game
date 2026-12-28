"""Separate OS processes and fresh, offline profiles. Use already extracted pages."""
from base03 import *
import time,re,hashlib
from contextlib import contextmanager
@contextmanager
def isolated(browser,file,ready):
    # In file: contexts some Chromium builds expose the host link state.
    # Enforce blocked transport separately, before the first navigation.
    with browser.new_context(viewport={'width':1600,'height':900},offline=True,service_workers='block') as ctx:
        pg=ctx.new_page();calls=[];errors=[]
        pg.set_default_timeout(9000)
        pg.on('pageerror',lambda e:errors.append(str(e)[:260]))
        pg.on('console',lambda m:errors.append(m.text[:260]) if m.type in ('error','warning') else None)
        pg.on('request',lambda r:calls.append(r.url[:120]) if not r.url.startswith(('file:','data:','blob:')) else None)
        ctx.route(re.compile('^(?:https?|wss?)://'),lambda r:r.abort('internetdisconnected'))
        session=ctx.new_cdp_session(pg)
        session.send('Network.enable')
        session.send('Network.setBlockedURLs',{'urls':['http://*','https://*','ws://*','wss://*']})
        session.send('Network.emulateNetworkConditions',dict(offline=True,latency=0,downloadThroughput=0,uploadThroughput=0))
        start=time.perf_counter();pg.goto(file.resolve().as_uri(),timeout=80000);pg.wait_for_function(ready,timeout=80000)
        pg.evaluate('document.fonts.ready');pg.loadSeconds=time.perf_counter()-start
        yield pg
        assert not calls and not errors,(calls,errors)
def working_set(browser,pg):
    tab=pg.context.new_cdp_session(pg);session=browser.new_browser_cdp_session()
    info=session.send('SystemInfo.getProcessInfo')['processInfo']
    memory=[]
    for p in info:
        try:s=Path('/proc',str(p['id']),'status').read_text()
        except FileNotFoundError:continue
        if p['type']!='renderer':continue
        m={'role':p['type']}
        for k in ['VmRSS','VmHWM']:
            match=re.search('^'+k+r':\s+(\d+)',s,re.M)
            if match:m[k]=int(match[1])*1024
        memory.append(m)
    heap=tab.send('Runtime.getHeapUsage')
    session.detach();tab.detach()
    return dict(renderer=memory,heap=heap)
def check(file,i):
    compare=file.name=='comparison.html'
    ready="!!window.Desk03" if compare else 'typeof ready!=="undefined"&&ready'
    with chromium() as b,isolated(b,file,ready) as pg:
        if compare:pg.evaluate('Desk03.pause()')
        start=working_set(b,pg)
        v=pg.evaluate('''async()=>{
           const sizes=art.sheets.map(img=>[img.naturalWidth,img.naturalHeight]);
           const actual=[];
           for(const img of art.sheets){
            const raw=atob(img.src.split(',')[1]);
            const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
            const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
            actual.push(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join(''))
           }
           return {sizes,actual,distinct:new Set(art.sheets).size,location:location.protocol,online:navigator.onLine,
             names:PumpRig.sheets(),stats:PumpRig.stats,walker:!!art.scorpionWalk,assetReferences:Object.keys(walkImages),
             loader:document.querySelector('#loading').hidden}
        }''')
        assert v['actual']==[sha(ROOT/'dist/art'/f'courier-{d.lower()}.webp') for d in HEAD],v
        assert v['distinct']==6 and v['loader'] and v['walker'] and v['location']=='file:' and not v['assetReferences'],v
        assert not v['stats']['misses'] and v['stats']['cells']==(288 if compare else 48)
        checks={}
        if not compare:
            assert v['names']==['played'] and pg.locator('#exposure-desk').count()==0
            click(pg,873,471);pg.wait_for_function("player.moving && PumpRig.snapshot().name==='played'")
            checks['moving']=current(pg)
            pg.wait_for_function('!player.moving');checks['stop']=current(pg)
            assert checks['stop']['cell']==[873,471] and checks['stop']['lab']['name']=='v9'
            pg.locator('#pack').click();pg.wait_for_function("modal.open && modal.classList.contains('inventory')")
            checks['inventory']=current(pg);pg.locator('.inv-done').click()
            click(pg,789,631);pg.wait_for_function('inBattle()&&!player.moving')
            checks['interrupt']=current(pg)
            assert checks['interrupt']['cell']==[789,551] and checks['interrupt']['ap']==10
        else:
            assert v['names']==['played','source','raw','fit','rig','blue']
            pg.evaluate('Desk03.select("2",214);Desk03.seek(160)')
            checks['SE3']=pg.evaluate('Desk03.snapshot()')
            assert [r['id'] for r in checks['SE3']['reads']]==[n+'/SE/3' for n in ['source','played','v9','rig']]
            pg.locator('#look').select_option('blue');pg.keyboard.press('ArrowRight')
            checks['edit']=pg.evaluate('Desk03.snapshot()')
            assert checks['edit']['reads'][3]['id']=='blue/SE/4'
            for tag in ['raw','fit','played']:
                pg.locator('#placement').select_option(tag)
                assert pg.evaluate('Desk03.snapshot().reads[1].name')==tag
        assert pg.evaluate("PumpRig.stats.misses===0&&PumpRig.stats.failed.length===0")
        after=working_set(b,pg)
        rec=dict(file=file.name,bytes=file.stat().st_size,sha256=sha(file),passNo=i,loadSeconds=pg.loadSeconds,chromium=b.version,
          atReady=start,afterRoute=after,assets=v,transport='Playwright offline, CDP offline, block HTTP(S) and WS(S), service workers disabled',checks=checks,consoleErrors=0,externalRequests=0,
          v9RGBA=sum(w*h*4 for w,h in v['sizes']))
    print(file.name,i,round(rec['loadSeconds'],2),max(x['VmHWM'] for x in after['renderer']),flush=True)
    return rec
def main(folder,out):
    records=[]
    for i in [1,2]:
        for name in ['playable.html','comparison.html']:
            file=folder/name;assert sha(file)==sha(out/name)
            records.append(check(file,i))
    save(out/'checks/cold.json',records)
if __name__=='__main__':main(*map(Path,sys.argv[1:3]))
