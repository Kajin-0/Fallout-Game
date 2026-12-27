'use strict';
// Frontier performance sample. No clock or game state edits, no request
// routing (it would disable the HTTP cache). Import the same file in each
// session, switch hands twice, and measure the saved game's real view.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {chromium}=require('playwright');
const [base,save]=process.argv.slice(2);
const target=new URL('frontier.html',base);
assert.equal(target.hostname,'127.0.0.1');
const stamp=()=>Math.round(performance.now()*10)/10;
const output=name=>path.join(process.env.GATE_PROOF,name);
async function collect(){
 const data={version:1,sessions:[],errors:[],external:[]};
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:[
  '--enable-precise-memory-info','--disable-dev-shm-usage','--disable-background-networking',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 try{
  const page=await browser.newPage({viewport:{width:1536,height:960}});
  page.on('pageerror',e=>data.errors.push(e.message.slice(0,120)));
  page.on('console',m=>{if(m.type()==='error')data.errors.push(m.text().slice(0,120))});
  page.on('request',r=>{
   const u=new URL(r.url());
   if(/^https?:$/.test(u.protocol)&&u.origin!==target.origin)data.external.push(u.hostname);
  });
  page.on('response',r=>{if(r.status()>=400)data.errors.push([new URL(r.url()).pathname,r.status()])});
  page.on('dialog',d=>d.accept());
  await page.addInitScript(()=>{
   performance.setResourceTimingBufferSize(6000);
   const results=window.localPerformanceSample={decode:[],bitmap:[]};
   function record(host,key,out){
    const original=host[key];
    host[key]=function(...args){
     const started=performance.now();
     const promise=original.apply(this,args);
     promise.then(value=>{
      const im=value||this;
      out.push([performance.now()-started,im.naturalWidth||im.width,im.naturalHeight||im.height]);
     },()=>{});
     return promise;
    };
   }
   record(HTMLImageElement.prototype,'decode',results.decode);
   record(window,'createImageBitmap',results.bitmap);
  });
  for(const mode of ['cold','warm']){
   const start=stamp();
   await page.goto(target.href,{timeout:70000});
   await page.locator('#starting').waitFor({state:'hidden',timeout:65000});
   const menu=stamp();
   await page.keyboard.press('F7');
   await page.locator('#source').setInputFiles(save);
   await page.locator('#saves').waitFor({state:'hidden',timeout:30000});
   await page.locator('#starting').waitFor({state:'hidden',timeout:65000});
   await page.locator('iframe:visible').waitFor({timeout:65000});
   const stage=p=>p.frames().find(f=>f.url().includes('playtest.html'));
   if(!stage(page))await page.waitForEvent('framenavigated',{predicate:f=>f.url().includes('playtest.html'),timeout:60000});
   const f=stage(page);
   await f.waitForFunction(()=>window.mapperSession&&ready&&mapperSession.api.free()&&!mapperSession.busy,null,{timeout:70000});
   await page.locator('#starting').waitFor({state:'hidden',timeout:60000});
   const field=stamp();
   const record=await f.evaluate(()=>{
    const s=window.timing={intervals:[],paints:[],changes:[],switches:[],prev:0,active:true};
    const paint=renderScene16,draw=drawCast;
    renderScene16=function(...a){
     const at=performance.now();
     try{return paint(...a)}finally{if(s.active)s.paints.push([!!gate18,performance.now()-at])}
    };
    drawCast=function(...a){
     if(a[6]&&s.active&&s.changes.at(-1)?.[0]!==a[2])s.changes.push([a[2],performance.now()]);
     return draw(...a);
    };
    const tick=t=>{
     if(!s.active)return;
     if(s.prev)s.intervals.push([!!gate18,t-s.prev]);
     s.prev=t;requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    document.querySelector('#swap').addEventListener('click',()=>{
     const t=performance.now(),sample={click:t};s.switches.push(sample);
     requestAnimationFrame(function done(){
      if(gate18)return requestAnimationFrame(done);
      sample.firstPaint=s.changes.find(row=>row[1]>=t)?.[1]-t;
      sample.returned=performance.now()-t;
     });
    },true);
    window.travelStamp=()=>[mapperSession.visit.here,playerSkin(),state.appearance,state.hands,
      state.active,player.x,player.y,state.hp,state.rounds,state.caps,state.combat.ap,armorSize];
    return {before:travelStamp(),initialHeap:performance.memory.usedJSHeapSize,
     initialPages:combatPages.stats(),identity:Appearance.memory(),registered:!!window.actorTakes};
   });
   await f.waitForFunction(()=>timing.intervals.length>=36);
   for(const active of [1,0]){
    await f.locator('#swap').click();
    await f.waitForFunction(v=>state.active===v&&!gate18&&timing.switches.at(-1)?.returned>0,active,{timeout:15000});
   }
   await f.waitForFunction(()=>timing.intervals.length>=130,null,{timeout:18000});
   const samples=await f.evaluate(()=>{
    timing.active=false;
    const requests=performance.getEntriesByType('resource');
    const count=rs=>({n:rs.length,bytes:rs.reduce((sum,r)=>sum+r.transferSize,0),
      entriesWithoutTransfer:rs.filter(r=>!r.transferSize).length});
    return {after:travelStamp(),heap:performance.memory.usedJSHeapSize,
      pages:combatPages.stats(),memory:Appearance.memory(),zone:mapperSession.bitmaps?.stats(),errors:mapperSession.telemetry.errors,
      media:localPerformanceSample,metrics:timing,resources:count(requests),
      extra:count(requests.filter(r=>r.name.includes('art/takes/')))};
   });
   assert.deepEqual(samples.errors,[]);
   assert.deepEqual(samples.after,record.before);
   assert.equal(samples.metrics.switches.length,2);
   assert(samples.metrics.paints.length>=10);
   const run={mode,menu:menu-start,save:field-menu,total:field-start,...record,...samples};
   if(mode==='warm'&&process.argv.includes('--check-crops')){
    run.cells=await f.evaluate(()=>{
     // Compare actual source texels with the cache, including transparent
     // borders. Do this after timing and offscreen at the native density.
     const canvas=()=>document.createElement('canvas').getContext('2d',{willReadFrequently:true});
     const raw=canvas(),hot=canvas(),probe=canvas(),shelf=mapperSession.bitmaps;
     const blit=shelf.blit;
     let count=0,changed=0,pixels=0;
     shelf.blit=function(g,im,u,v,w,h,...args){
      if(g===probe){
       for(const ctx of [raw,hot]){
        ctx.canvas.width=w;ctx.canvas.height=h;
        ctx.imageSmoothingEnabled=false;
       }
       raw.drawImage(im,u,v,w,h,0,0,w,h);
       if(!blit(hot,im,u,v,w,h,0,0,w,h))throw Error('Cold cell in crop verification');
       const a=raw.getImageData(0,0,w,h).data,b=hot.getImageData(0,0,w,h).data;
       for(let i=0;i<a.length;i++)if(a[i]!==b[i])changed++;
       count++;pixels+=w*h;
      }
      return blit(g,im,u,v,w,h,...args);
     };
     try{
      for(let d=0;d<6;d++)for(let i=0;i<10;i++)for(let layer=0;layer<2;layer++){
       actorTakes.draw(probe,playerSkin(),d,'@pistol/Unequip:'+i,100,140,148*.94,layer);
      }
     }finally{shelf.blit=blit}
     return {count,pixels,changed};
    });
    assert.equal(run.cells.count,120);
    assert.equal(run.cells.changed,0);
    console.log('Verified unscaled source cells',run.cells);
   }
   data.sessions.push(run);
   console.log(mode,'menu, save, heap, paints, intervals',run.menu,run.save,run.heap,
    run.metrics.paints.length,run.metrics.intervals.length);
   if(mode==='cold')await page.goto('about:blank');
  }
  assert.deepEqual(data.errors,[]);assert.deepEqual(data.external,[]);
  data.complete=true;
 }finally{
  fs.writeFileSync(output('session.json'),JSON.stringify(data));
  await browser.close();
 }
}
collect().catch(e=>{console.error(e);process.exitCode=1});
