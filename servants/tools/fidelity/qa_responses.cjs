'use strict';
// Play a real unarmed attack. Keep the separate, optional six-heading
// fixture confined to the test. Trace native calls and actual page draws.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out,routes='dogBack,ratDodge',dirs='-',rates='25']=process.argv.slice(2);
const capture=process.env.CAPTURE==='1',candidate=process.env.CANDIDATE==='1';
const report={capture,candidate,rows:[],errors:[],external:[]};
function setup(){
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn===frame?0:raf(fn);
 const native=combatPages.blit,sound=audio.play.bind(audio),hit=makeImpact;
 if(window.poseResponses){
  const sample=poseResponses.frame;
  poseResponses.frame=(name,t)=>{
   const v=sample(name,t);
   if(v&&t===window.trialResponse?.t)window.trialResponse.image=v;
   return v;
  };
 }
 if(window.fieldMotion?.den){
  const ground=fieldMotion.den;
  fieldMotion.den=(g,name,d,x,y,k,age)=>{
   const phase=ground(g,name,d,x,y,k,age),r=window.trialResponse;
   if(g===ctx&&r&&r.t.x===x&&r.t.y===y&&phase!=null){
    (r.o.ground??=[]).push([r.n,name,d,phase,age]);
   }
   return phase;
  };
 }
 combatPages.blit=(g,page,u,v,w,h,x,y,dw,dh)=>{
  const r=window.trialResponse;
  if(r&&g===ctx&&r.image?.page===page){
   const layer=r.image.layers.findIndex(cell=>cell[0]===u&&cell[1]===v);
   if(layer<0)throw Error('Unknown body pass');
   r.calls.push([layer,u,v,w,h,x,y,dw,dh,r.image.pose,r.image.key]);
  }
  return native(g,page,u,v,w,h,x,y,dw,dh);
 };
 audio.play=(key,...args)=>{
  const r=window.trialResponse;
  if(r)r.o.cues.push([r.n,key]);
  return sound(key,...args);
 };
 makeImpact=a=>{
  const r=window.trialResponse;
  // The real hurt cue is scheduled on a 15 ms wall-clock timer.
  // Execute each callback on the next due tick of the replay clock so
  // browser speed cannot move a sound into another encounter.
  const timeout=window.setTimeout;
  if(r)window.setTimeout=(fn,ms,...args)=>{
   const due=r.n+Math.ceil(ms*r.hz/1000);
   r.queue.push({due,fn,args,ms});
   r.o.delays.push([r.n,ms,due]);
   return -r.o.delays.length;
  };
  let result;
  try{result=hit(a)}finally{window.setTimeout=timeout}
  if(r&&a.target===r.t)r.o.impact=[r.n,a.t,a.wind,a.kind,a.result?.hit,a.result?.damage,a.result?.fumble,r.t.hp];
  return result;
 };
 window.beginResponse=({route,d,hz,capture,seed,clear})=>{
  window.trialResponse=null;
  restart();hide();setSize(148);state.clockMin=clear?810:1330;now=4;
  const dog=route.startsWith('dog'),crew=route.startsWith('worker');
  const held=route.startsWith('workerHeld'),rear=route.endsWith('Rear'),zone=dog||crew?'outerCourtyard':'stacksTenements';
  travelToZone(zone,dog?[789,530]:crew?[960,530]:[410,767],true);hide();renderScene16();
  const t=dog?state.dog:getNpcCombatant(crew?'caravanMira':'ragRat',zone),c=state.combat;
  if(ACTIVE_ZONE_ID!==zone||!t)throw Error('Missing resident');
  if(d!==null){
   const others=clear?[...getZoneHumanCombatants(),yardDog.here()].filter(u=>u&&u!==t):[];
   const here=activeGrid().filter(c=>c.near.length===6&&others.every(u=>dist(u.x-c.x,(u.y-c.y)*1.15)>200))
    .sort((a,b)=>dist(a.x-t.x,a.y-t.y)-dist(b.x-t.x,b.y-t.y))
    .find(c=>c.near.every(n=>!window.traceChannel(c,n,'interact')));
   if(!here)throw Error('No approach ring');
   const from=here.near.find(n=>toward(n.x-here.x,n.y-here.y)===(d+(rear?3:held?1:0))%6);
   Object.assign(t,{x:here.x,y:here.y,dir:d});
   if(!dog){Object.assign(t,{cell:here,moved:true});syncNpcVisual(t)}
   Object.assign(player,{x:from.x,y:from.y,cell:from});
   if(held){
    // Optional snapshot after a resident has reserved a clear escape
    // hex but before the queue advances. The second blow can come from
    // either side. No changes to the game's sector or action selection.
    const to=here.near.find(n=>toward(n.x-here.x,n.y-here.y)===d);
    if(to===from||!freeGround(to,t))throw Error('Blocked reservation');
    Object.assign(t,{escape:{from:{x:t.x,y:t.y},to,path:[],time:0},movingPose:1,hostile:true,watch:false});
   }
  }
  if(!isInMeleeReach(t))throw Error('Not adjacent '+[t.x,t.y,player.x,player.y]);
  if(rear){t.hostile=true;t.watch=false}
  unequip(state);state.active=0;
  if(route.endsWith('Back'))t.hp=1;
  renderSlot();Math.random=()=>seed;
  const o={route,zone,d,hz,seed,clear,x:t.x,y:t.y,dir:t.dir,px:player.x,py:player.y,
    impact:null,delays:[],cues:[],states:[],draws:[],samples:[]};
  window.trialResponse={t,c,n:0,hz,o,capture,dog,crew,queue:[],calls:[]};
  if(!startCombat(false,t)||c.turn!=='player')throw Error('No player turn');
  attackTarget(false,t);
  o.pending=c.action?.pending;
  renderScene16();
  const rect=ctx.canvas.getBoundingClientRect();
  previous=4000;
  return {x:Math.max(0,Math.min(896,Math.round(rect.x+(player.x+t.x)*.5*rect.width/ctx.canvas.width-320))),
   y:Math.max(0,Math.min(476,Math.round(rect.y+t.y*rect.height/ctx.canvas.height-266))),width:640,height:420};
 };
 window.stepResponse=()=>{
  const r=window.trialResponse,{t,c,n,hz,o,dog,crew}=r;
  r.queue.sort((a,b)=>a.ms-b.ms);
  for(const cb of r.queue)if(cb.due===n)cb.fn(...cb.args);
  r.queue=r.queue.filter(cb=>cb.due>n);
  r.calls=[];r.image=null;
  if(r.capture){
   if(n){
    previous=4000+(n-1)*1000/hz;
    frame(4000+n*1000/hz);
   }else renderScene16();
  }else{
   if(n){battleTick(1/hz);if(dog)yardDog.tick(1/hz)}
   if(dog){const list=[];yardDog.enqueue(list,t);list[0].draw()}
   else if(crew)drawHumanCombatant(t,t.x,t.y,armorSize*t.scale);
   else rats.draw(t,t.x,t.y,ctx);
  }
  const a=c.action,b=dog?yardDog.bounds(t):crew?[t.scale,t.skin,t.appearance,t.cell?.x,t.cell?.y]:rats.contains(t,t.x,t.y);
  o.draws.push(r.calls);
  o.samples.push(dog?yardDog.sample(t):crew?cityCast.sample(t):rats.sample(t));
  o.states.push([n,c.turn,c.ap,c.enemyAP,c.attacks,a?.kind,a?.t,a?.contact,a?.pending?.hit,
   t.hp,t.dead,t.hitT,t.fallT,t.x,t.y,t.dir,t.fleeSteps,t.step?.t,t.phase,t.clip,
   state.hp,player.x,player.y,player.dir,player.row,state.xp,t.hostile,t.assaulted,b,
   t.escape?[t.escape.to.x,t.escape.to.y,t.escape.time,toward(t.escape.to.x-t.x,t.escape.to.y-t.y)]:null,
   toward(player.x-t.x,player.y-t.y)]);
  r.n++;
 };
 window.finishResponse=()=>{
  const r=window.trialResponse,o=r.o;
  window.trialResponse=null;
  if(r.dog&&r.t.dead){
   const snap=JSON.stringify(r.t);
   const wrote=saveSlot21(2);
   if(wrote)r.t.dead=false;
   o.restore=!!wrote&&!!loadSlot21(2)&&state.dog.dead&&JSON.stringify(state.dog)===snap;
  }
  return o;
 };
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 try{
  const online=file.startsWith('http'),url=online?file:pathToFileURL(file).href,root=new URL(url);
  if(online&&!['localhost','127.0.0.1','[::1]'].includes(root.hostname))throw Error('Use loopback');
  const p=await browser.newPage({offline:!online,viewport:{width:1536,height:896}});
  p.on('pageerror',e=>report.errors.push(e.message.slice(0,180)));
  await p.route(/^https?:/,r=>{
   if(online&&new URL(r.request().url()).origin===root.origin)return r.continue();
   report.external.push(new URL(r.request().url()).origin);return r.abort();
  });
  await p.goto(url,{timeout:120000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  await p.evaluate(setup);
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  for(const route of routes.split(','))for(const ch of dirs)for(const hz of rates.split(',').map(Number)){
   const d=ch==='-'?null:Number(ch);
   const seed=Number(process.env.ROLL||(route.endsWith('Dodge')?.94:route.endsWith('Back')?.1:.3));
   const box=await p.evaluate(q=>beginResponse(q),{route,d,hz,capture,seed,clear:process.env.CLEAR==='1'});
   const n=Math.ceil(hz*1.68);
   if(capture){
    assert.equal(report.rows.length,0);
    for(let i=0;i<n;i++){
     await p.evaluate(()=>stepResponse());
     await p.screenshot({clip:box,path:path.join(out,'f'+String(i).padStart(3,'0')+'.png')});
    }
   }else await p.evaluate(n=>{for(let i=0;i<n;i++)stepResponse()},n);
   const r=await p.evaluate(()=>finishResponse());
   report.rows.push(r);
   const body=r.draws.flat().filter(z=>z[0]===0),keys=new Set(body.map(a=>a.slice(1,3).join()));
   console.log(route,d,hz,JSON.stringify(r.impact),JSON.stringify(r.pending),body.length,keys.size,r.restore);
   if(process.env.PROBE)continue;
   const [j,,,kind,hit,,,hp]=r.impact;
   assert.equal(kind,'punch');assert.equal(hit,!route.endsWith('Dodge'));
   assert.equal(hp===0,route.endsWith('Back'));
   if(d!==null){
    assert.equal(r.states[0][15],d);
    // A living courtyard dog selects its escape heading on this tick.
    if(route.startsWith('dog')&&hp>0)assert(r.states[j][16]>0);
    else if(route.startsWith('worker')&&r.states[j][29]){
     const turn=r.states[j][29];
     assert.equal(turn[2],0);assert.equal(r.states[j][15],turn[3]);
     assert.equal(r.states[j][13],r.x);assert.equal(r.states[j][14],r.y);
    }else if(route==='workerBack')assert.equal(r.states[j][15],r.states[j][30]);
    else assert.equal(r.states[j][15],d);
   }
   if(r.restore!==undefined)assert(r.restore);
   if(route.startsWith('workerHeld'))assert.equal(r.states[j][15],d);
   if(process.env.LAIR&&['dogBack','ratBack'].includes(route)){
    const dog=route==='dogBack';
    assert.deepEqual([...new Set(r.ground.map(x=>x[3]))],dog?[0]:[0,1,2,3,4]);
    for(const [tick,name,dir,,age] of r.ground){
     assert.equal(name,dog?'Dog':'Rat');
     assert.equal(dir,r.states[tick][15]);
     assert(r.states[tick][10]&&tick>=j&&(dog||age>.32));
    }
   }
   if(candidate&&route==='dogBack'){
    assert.equal(keys.size,1);assert(r.draws[j].length);
    assert(r.draws.slice(j).every(a=>a.length===2));
    assert(!r.draws.slice(0,j).flat().length);
   }else if(candidate&&route==='ratDodge'){
    assert.equal(keys.size,4);
    assert(r.draws[j].length&&r.draws.at(-1).length===0);
    assert(r.draws.every(a=>!a.length||a.length===2));
   }else if(candidate&&route.startsWith('worker')&&hp>0){
    const angle=Math.abs(r.states[j][15]-r.states[j][30]);
    const [clip,n]=!hit?['Dodge',8]:angle>=2&&angle<=4?['Hit2',6]:['Hit',5];
    assert(body.every(v=>v[9]===clip),JSON.stringify([...new Set(body.map(v=>v[9]))]));
    assert.deepEqual([...new Set(body.map(v=>v[10]))],Array.from({length:n},(_,i)=>i));
    assert(r.draws[j].length&&r.draws.at(-1).length===0);
    assert(r.draws.every(a=>!a.length||a.length===2));
   }else assert.equal(body.length,0);
  }
  assert.deepEqual(report.errors.concat(report.external),[]);
  report.complete=true;
 }finally{
  fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(report));
  await browser.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
