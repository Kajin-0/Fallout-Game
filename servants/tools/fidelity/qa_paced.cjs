'use strict';
// Compare two real, offline builds. Control the starting positions and roll,
// but leave the engine clock, frame delivery, loading and combat intact.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {performance}=require('node:perf_hooks');
const {chromium}=require('playwright');
const [before,after,out]=process.argv.slice(2);
assert(before&&after&&out&&!fs.existsSync(out));
function distribution(values){
 const a=[...values].sort((x,y)=>x-y);
 const ms=q=>+(a[Math.ceil(q*a.length)-1].toFixed(2));
 return {n:a.length,p50:ms(.5),p95:ms(.95),p99:ms(.99),max:ms(1)};
}
async function sample(file){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:[
  '--disable-dev-shm-usage','--disable-background-networking','--enable-precise-memory-info',
  '--autoplay-policy=no-user-gesture-required']});
 const errors=[],external=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1536,height:896}});
  page.on('pageerror',e=>errors.push(e.message.slice(0,128)));
  page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(new URL(r.url()).origin)});
  const start=performance.now();
  await page.goto(pathToFileURL(file).href,{timeout:150000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  const load=Math.round(performance.now()-start);
  await page.evaluate(()=>{
   if(window.GateMotionLab||maleMotion.demo)throw Error('Unexpected review mode');
   Math.random=()=>.12;
   restart();hide();Appearance.apply('');setSize(148);wear(state,null);
   const foe=state.combat.foe,cell=cells.find(t=>t.y===player.y&&t.x===player.x+84);
   Object.assign(foe,{cell,x:cell.x,y:cell.y,engaged:true,hp:1500});
   const record=window.paced={paints:[],intervals:[],sounds:[],impact:[],phase:'draw',
    heapBefore:performance.memory.usedJSHeapSize,initialPages:combatPages.stats()};
   const paint=renderScene16,draw=drawCast,hit=makeImpact,sound=audio.play.bind(audio);
   let pose,last;
   drawCast=function(...a){if(a[6])pose=a[2];return draw(...a)};
   renderScene16=function(...a){
    const t=performance.now(),v=paint(...a);
    record.paints.push([record.phase,performance.now()-t,pose]);
    return v;
   };
   makeImpact=function(a){
    const wall=performance.now()-record.start;
    const v=hit(a);
    record.impact.push([a.kind,a.t,a.wind,foe.hp]);
    record.contactWall=wall;
    return v;
   };
   audio.play=(key,...args)=>{record.sounds.push(key);return sound(key,...args)};
   requestAnimationFrame(function tick(t){
    if(last!==undefined)record.intervals.push([record.phase,t-last]);
    last=t;
    if(record.phase!=='done')requestAnimationFrame(tick);
   });
   const id='smg10';
   state.bag[id]=1;state.active=0;
   const pack=startPack18();
   if(!equip(state,id,0))throw Error('Equip failed');
   weaponState().rounds=goods[id].weapon.capacity;
   pack18=null;transition18(pack.ac,pack.armed,false);renderSlot();renderScene16();
  });
  await page.waitForFunction(()=>!gate18&&paced.intervals.length>=12);
  await page.evaluate(()=>{
   const c=state.combat;
   if(!startCombat(false,c.foe)||c.turn!=='player')throw Error('Turn failed');
   weaponState().gunMode=1;
   const snapshot=window.paced;
   snapshot.rounds=weaponState().rounds;
   snapshot.ap=c.ap;
   snapshot.phase='shot';snapshot.start=performance.now();
   attackTarget();
   document.querySelector('[data-part="tail"]').click();
   const a=c.action;
   snapshot.action=[a.kind,a.wind,a.span,a.part,a.mode.weapon];
  });
  await page.waitForFunction(()=>!state.combat.action);
  const trace=await page.evaluate(()=>{
   const r=window.paced;
   r.phase='done';r.wall=performance.now()-r.start;
   r.cost=[r.ap-state.combat.ap,r.rounds-weaponState().rounds];
   r.end=[player.x,player.y,state.combat.foe.hp];
   r.pages=combatPages.stats();
   r.heapAfter=performance.memory.usedJSHeapSize;
   return r;
  });
  const shot=a=>distribution(a.filter(row=>row[0]==='shot').map(row=>row[1]));
  const paints=shot(trace.paints),intervals=shot(trace.intervals);
  const keys=[...new Set(trace.paints.filter(r=>r[0]==='shot').map(r=>r[2]))];
  return {errors,external,load,paints,intervals,keys,trace};
 }finally{await browser.close()}
}
(async()=>{
 const base=await sample(before),candidate=await sample(after);
 fs.writeFileSync(out,JSON.stringify({base,candidate},null,1)+'\n',{flag:'wx'});
 for(const s of [base,candidate]){
  console.log(JSON.stringify({load:s.load,paints:s.paints,intervals:s.intervals,
   contactWall:s.trace.contactWall,wall:s.trace.wall,poses:s.keys}));
  assert.deepEqual(s.errors,[]);assert.deepEqual(s.external,[]);
  assert.equal(s.trace.impact.length,1);
  const [[,t,wind]]=s.trace.impact;
  assert.equal(t,wind);assert(Math.abs(wind-.408)<1e-8);
  assert.deepEqual(s.trace.action.slice(-2),['tail','smg10']);
  assert.equal(s.trace.cost[1],1);
  assert(s.paints.n>0&&s.intervals.n>0);
 }
 assert(candidate.keys.some(k=>String(k).startsWith('@smg10/SnapHigh:')),'No registered single shot visible');
 for(const k of ['action','impact','cost','end','sounds']){
  assert.deepEqual(candidate.trace[k],base.trace[k],k);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
