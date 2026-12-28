"""Local file:// tests and deterministic capture. Reject any external requests."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from contextlib import contextmanager
import os,json,sys
@contextmanager
def browser(file,width=1540,height=900):
    with sync_playwright() as p:
        loc=os.environ.get('CHROME') or next(Path.home().glob('.cache/ms-playwright/chromium_headless_shell-1248/*/chrome-headless-shell'),None)
        with p.chromium.launch(executable_path=loc,headless=True,args=['--disable-gpu','--disable-background-networking','--renderer-process-limit=1','--num-raster-threads=2']) as b:
            pg=b.new_page(viewport={'width':width,'height':height},device_scale_factor=1,offline=True)
            errors=[]
            pg.on('pageerror',lambda e:errors.append(str(e)))
            pg.on('request',lambda r:errors.append(r.url[:100]) if not r.url.startswith(('data:','file:','blob:')) else None)
            pg.goto(file.resolve().as_uri())
            pg.wait_for_function('window.loaded===true',timeout=12000)
            pg.evaluate('document.fonts.ready')
            pg.evaluate('review.change({playing:false,t:180})')
            yield pg
            assert not errors,errors

def test(out,base=False):
    file=out/('checks/playback.html' if base else 'comparison.html')
    result=[]
    with browser(file) as pg:
        def click(k):pg.locator('#'+k).click()
        def state():return pg.evaluate('review.state()')
        assert not any(n.startswith('blue') for n in state()['decoded'])
        click('next');assert state()['t']==240
        click('back');assert state()['t']==160
        click('speeds-0\\.25');assert state()['speed']==.25
        click('play');pg.wait_for_timeout(200);click('play');assert state()['t']>160
        click('speeds-1');click('overlays-contacts')
        if not base:click('looks-both')
        pg.evaluate('review.change({d:1,mode:"route",t:404,playing:false})')
        pg.screenshot(path=str(out/('checks/phase1.png' if base else 'evidence/overview.png')))
        for i in range(6):
            click('directions-'+str(i));pg.evaluate('review.change({playing:false,t:0})')
            for mode in ['route','idle','cycle','interrupt']:
                pg.evaluate('(mode)=>review.change({mode,t:0})',mode)
                for h in [96,148,214]:
                    pg.evaluate('h=>review.change({h})',h)
                    pg.evaluate('()=>{for(let i=0;i<duration();i+=80)review.seek(i)}')
                    result.append([i,mode,h,state()['lanes']])
        for option in ['camera','method']:
            for v in pg.locator('#'+option+' option').evaluate_all('ops=>ops.map(o=>o.value)'):
                pg.select_option('#'+option,v)
                assert state()[option]==v
        for k in ['outline','joints','grid']:click('overlays-'+k)
        if not base:
            click('looks-blue');pg.evaluate('review.change({t:0,mode:"route"})')
            assert state()['lanes']==3
        for w,h in [(1440,900),(1100,730),(390,850)]:
            pg.set_viewport_size({'width':w,'height':h})
            assert pg.evaluate('document.body.scrollWidth<=innerWidth')
        print('Offline browser checks',len(result),state())
        (out/'checks'/('browser-base.json' if base else 'browser.json')).write_text(json.dumps({'cases':result,'state':state(),'version':pg.context.browser.version},indent=2))
if __name__=='__main__':test(Path(sys.argv[1]),'--baseline' in sys.argv)
