'use strict';
// Restore an isolated district at the encounter. The native enemy queue
// chooses each attack, wind, contact, guard, damage and recovery.
// The optional grid fixture changes the opening cell and outfit only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out,route='pit',dirs='-',rates='25',actors='-']=process.argv.slice(2);
const capture=process.env.CAPTURE==='1',candidate=process.env.CANDIDATE==='1';
const seed=Number(process.env.ROLL||({claw:.46,evade:.94,kill:.1,bruise:.3}[route]??.18));
const report={route,seed,capture,candidate,rows:[],errors:[],external:[]};
function setup(){
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn===frame?0:raf(fn);
 const paint=drawHumanCombatant,raster=castFrame,sound=audio.play.bind(audio);
 const hit=makeImpact,blit=combatPages.blit;
 let inside=false;
 const cells=new Map();
 for(const [name,rows] of Object.entries(adultFrames31))rows.forEach((r,j)=>{
  r.forEach(([x,y],i)=>cells.set(x+','+y,[name,j,i]));
 });
 drawHumanCombatant=(t,...args)=>{
  inside=t===window.district?.t;
  try{return paint(t,...args)}finally{inside=false}
 };
 castFrame=(g,skin,row,pose,x,y,h,id)=>{
  const r=window.district;
  if(r&&g===ctx&&skin===r.t.skin&&(inside||x===r.t.x&&y===r.t.y)){
   const m=g.getTransform();
   r.paint=[pose,row,m.e+m.a*x+m.c*y,m.f+m.b*x+m.d*y,h,id||''];
  }
  return raster(g,skin,row,pose,x,y,h,id);
 };
 combatPages.blit=(g,img,u,v,...args)=>{
  if(inside&&g===ctx&&img===art.rad){
   const [name,row,i]=cells.get(u+','+v)||[],m=g.getTransform();
   if(!name)throw Error('Unregistered creature frame');
   window.district.paint=[name+'/'+i,row,m.e,m.f,m.a,m.d];
  }
  return blit(g,img,u,v,...args);
 };
 audio.play=(key,...args)=>{
  const r=window.district;
  if(r)r.out.cues.push([r.n,key]);
  return sound(key,...args);
 };
 makeImpact=a=>{
  const r=window.district,timeout=window.setTimeout;
  if(r)window.setTimeout=(fn,ms,...args)=>{
   const due=r.n+Math.ceil(ms*r.hz/1000);
   r.out.delays.push([r.n,ms,due]);
   r.queue.push({due,fn,args,ms});
   return -r.out.delays.length;
  };
  let ok;
  try{ok=hit(a)}finally{window.setTimeout=timeout}
  if(r)r.out.impacts.push([r.n,a.kind,a.t,a.wind,a.attacker?.id,a.radSting,a.result?.hit,
    a.result?.damage,a.result?.critical,state.hp,r.t.hp]);
  return ok;
 };
 window.startDistrict=({route,seed,d,hz,actor,capture})=>{
  window.district=null;
  restart();hide();setSize(148);state.clockMin=1330;
  const pit=route==='pit',zone=pit?'vcSpittoon':'vcOverflowCistern';
  const id=pit?'pitPromoter':'cisternScorp1',start=pit?[1060,737]:[650,495];
  travelToZone(zone,start,true);hide();renderScene16();
  if(ACTIVE_ZONE_ID!==zone)throw Error('District not loaded');
  const t=getNpcCombatant(id,zone),c=state.combat;
  if(actor!=='-'){
   t.skin=actor;
   SERVANTS_ZONES[zone].zoneActors.find(a=>a.id===id).skin=actor;
  }
  if(d!==null){
   const here=activeGrid().filter(c=>c.near.length===6)
    .sort((a,b)=>dist(a.x-t.x,a.y-t.y)-dist(b.x-t.x,b.y-t.y))
    .find(c=>c.near.every(n=>!window.traceChannel(c,n,'interact')));
   if(!here)throw Error('No open combat ring');
   const from=here.near.find(n=>toward(n.x-here.x,n.y-here.y)===d);
   if(!from)throw Error('No adjacent cell '+d);
   Object.assign(t,{moved:true,x:here.x,y:here.y,cell:here,dir:d});
   syncNpcVisual(t);
   Object.assign(player,{x:from.x,y:from.y,cell:from});
  }
  if(!isInMeleeReach(t)||t.weapon)throw Error('Wrong starting pair');
  const outgoing=['bruise','evade','kill'].includes(route);
  if(outgoing){
   unequip(state);state.active=0;
   if(route==='kill')t.hp=1;
   renderSlot();
  }
  t.hostile=true;t.watch=false;Math.random=()=>seed;
  const out={zone,id,d,hz,skin:t.skin,x:t.x,y:t.y,px:player.x,py:player.y,
    impacts:[],cues:[],delays:[],states:[],motion:[],poses:[]};
  window.district={t,c,n:0,hz,out,capture,queue:[]};
  if(!startCombat(false,t)||c.turn!=='player')throw Error('No player turn');
  if(outgoing)attackTarget(false,t);
  else endTurn();
  renderScene16();
  const rect=ctx.canvas.getBoundingClientRect();
  previous=4000;
  const mid=(player.x+t.x)/2;
  return {x:Math.max(0,Math.min(896,Math.round(rect.x+mid*rect.width/ctx.canvas.width-320))),
   y:Math.max(0,Math.min(476,Math.round(rect.y+t.y*rect.height/ctx.canvas.height-266))),width:640,height:420};
 };
 window.stepDistrict=()=>{
  const r=window.district,{t,c,n,hz,out}=r;
  r.queue.sort((a,b)=>a.ms-b.ms);
  for(const cb of r.queue)if(cb.due===n)cb.fn(...cb.args);
  r.queue=r.queue.filter(cb=>cb.due>n);
  r.paint=null;
  if(r.capture){
   if(n){
    previous=4000+(n-1)*1000/hz;
    frame(4000+n*1000/hz);
   }else renderScene16();
  }else{
   if(n)battleTick(1/hz);
   drawHumanCombatant(t,t.x,t.y,armorSize*t.scale);
  }
  const a=c.action;
  if(!r.paint)throw Error('Missing district actor at '+n+' '+a?.kind);
  out.poses.push(r.paint);
  if(r.paint[0]!==r.last){
   out.motion.push([n,...r.paint.slice(0,2)]);
   r.last=r.paint[0];
  }
  out.states.push([n,c.turn,c.ap,c.enemyAP,c.attacks,a?.kind,a?.t,a?.contact,a?.radSting,
   a?.pending?.hit,t.hp,t.dead,t.hitT,t.fallT,t.x,t.y,t.dir,t.attackPose,state.hp,state.poison,
   player.x,player.y,player.row,player.dir,a?.reaction,c.guard,state.xp,state.bag?.caps]);
  r.n++;
 };
 window.finishDistrict=()=>{
  const o=window.district.out;
  window.district=null;
  return o;
 };
}
async function main(){
 assert(['pit','claw','sting','evade','bruise','kill'].includes(route));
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
  for(const actor of actors.split(','))for(const ch of dirs)for(const hz of rates.split(',').map(Number)){
   const d=ch==='-'?null:Number(ch);
   const box=await p.evaluate(q=>startDistrict(q),{route,seed,d,hz,actor,capture});
   const n=Math.ceil(hz*(['pit','claw','sting'].includes(route)?2.8:1.6));
   if(capture){
    assert.equal(report.rows.length,0);
    for(let i=0;i<n;i++){
     await p.evaluate(()=>stepDistrict());
     await p.screenshot({clip:box,path:path.join(out,'f'+String(i).padStart(3,'0')+'.png')});
    }
   }else await p.evaluate(n=>{for(let i=0;i<n;i++)stepDistrict()},n);
   const r=await p.evaluate(()=>finishDistrict());
   report.rows.push(r);
   console.log(r.skin,d,hz,JSON.stringify(r.impacts),r.motion.map(x=>x[1]).join(' '));
   if(process.env.PROBE)continue;
   if(['pit','claw','sting'].includes(route)){
    assert.equal(r.impacts.length,2);
    for(const [j,kind,t,wind,id,sting] of r.impacts){
     assert.equal(kind,'npcPunch');assert.equal(id,r.id);assert.equal(sting,route==='sting');
     assert(t>=wind&&t-wind<1/hz+1e-6&&wind===.26);
     if(d!==null)assert.equal(r.states[j][16],d);
     const cell=route==='pit'?113:route==='claw'&&candidate?'dodge/4':'strike/3';
     assert.equal(r.poses[j][0],cell);
    }
   }else{
    assert.equal(r.impacts.length,1);
    const [,kind,,,,,hit,,,,hp]=r.impacts[0];
    assert.equal(kind,'punch');assert.equal(hit,route!=='evade');
    if(d!==null)assert.equal(r.states[r.impacts[0][0]][16],d);
    assert.equal(hp===0,route==='kill');
   }
  }
  assert.deepEqual(report.errors.concat(report.external),[]);
  report.complete=true;
 }finally{
  fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(report));
  await browser.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
