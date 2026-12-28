"""Shared paths and file-only browser harness. Nothing is hosted."""
import os,json,hashlib,sys,time,math,subprocess
from pathlib import Path
from contextlib import contextmanager
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
ONE=HERE.parent/'rig01'
ART=ROOT/'references/actors'
HEAD='NE E SE SW W NW'.split()
def read(p):
    return json.loads(Path(p).read_text())
def save(p,j,indent=1):
    Path(p).write_text(json.dumps(j,ensure_ascii=False,indent=indent,allow_nan=False)+'\n')
def sha(p):
    return hashlib.file_digest(open(p,'rb'),'sha256').hexdigest()
@contextmanager
def chromium():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        binary=os.environ.get('CHROME') or next(Path.home().glob('.cache/ms-playwright/chromium_headless_shell-1248/*/chrome-headless-shell'),None)
        with p.chromium.launch(executable_path=binary,headless=True,args=['--disable-gpu','--disable-background-networking','--renderer-process-limit=1','--num-raster-threads=2']) as browser:
            yield browser
@contextmanager
def page(browser,file,width=1600,height=900,init=None,ready='typeof ready !== "undefined" && ready',timeout=30000):
    with browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,offline=True,accept_downloads=False) as context:
        pg=context.new_page(); errors=[];requests=[]
        pg.set_default_timeout(7000)
        pg.on('pageerror',lambda e:errors.append(str(e)[:300]))
        pg.on('console',lambda m:errors.append(str(m.text)[:300]) if m.type=='error' else None)
        pg.on('request',lambda r:requests.append(r.url[:100]) if not r.url.startswith(('data:','file:','blob:')) else None)
        if init:pg.add_init_script(script=init)
        start=time.perf_counter()
        try:
            pg.goto(Path(file).resolve().as_uri(),timeout=timeout)
            pg.wait_for_function(ready,timeout=timeout)
            pg.evaluate('document.fonts.ready')
            pg.loadSeconds=time.perf_counter()-start
            yield pg
        finally:
            if errors or requests:print('Browser errors',errors,'External requests',requests,flush=True)
        assert not errors and not requests,(errors,requests)
def point(pg,x,y):
    return pg.evaluate('([x,y])=>{const r=world.getBoundingClientRect();return [r.x+x*sceneScale,r.y+y*sceneScale]}',[x,y])
def click(pg,x,y):
    pg.mouse.click(*point(pg,x,y))
def current(pg):
    return pg.evaluate('''()=>({x:player.x,y:player.y,cell:[player.cell.x,player.cell.y],d:heading(player.dir,player.row),size:armorSize,
      moving:player.moving,pose:poseFor(player,state.combat),phase:player.phase,route:route.map(p=>[p.x,p.y]),
      combat:inBattle(),ap:state.combat.ap,turn:state.combat.turn,action:state.combat.action?.kind,combatOnly:!$('#actionbar').hidden,
      log:$('#event').textContent,hint:$('#hint').hidden?'':$('#hint').textContent,ctx:audio.ctx?.state,music:!!audio.trackReady,
      modal:modal.open,verb:$('#verb').textContent,art:$('#slotart').hidden?'text':'image',time:performance.now(),
      lab:window.PumpRig?.snapshot?.()})''')
