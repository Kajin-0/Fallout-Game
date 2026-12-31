'use strict';
// Isolated combat fixture. Set the starting suit, cells, skill, inventory
// and random source. Let the game roll, push, damage and spend AP normally.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out,actors='Vault',dirs='14',rates='25']=process.argv.slice(2);
const clip=process.env.CAPTURE==='1',live=process.env.FALL==='1';
const look=process.env.LOOK||'',seed=Number(process.env.ROLL||.008);
const item=process.env.ITEM||'combatShotgun';
const response=process.env.RESPONSE||'',brawler=process.env.BRAWLER==='1';
assert(['','hit','dodge'].includes(response));
const report={response,brawler,item,seed,look,live,clip,errors:[],external:[],rows:[]};
fs.mkdirSync(out,{recursive:true});
function setup(){
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn===frame?0:raf(fn);
 const draw=drawCast,paint=drawHumanCombatant,raster=castFrame,sound=audio.play.bind(audio),hit=makeImpact;
 let inside=false;
 // A standing worker goes through drawCast. During the hit and
 // recovery the same worker goes through drawHumanCombatant.
 drawCast=(...args)=>{
  const r=window.npcProof,prior=inside;
  if(r&&args[7]===r.actor.id)inside=true;
  try{return draw(...args)}finally{inside=prior}
 };
 drawHumanCombatant=(target,...args)=>{
  inside=target===window.npcProof?.actor;
  try{return paint(target,...args)}finally{inside=false}
 };
 castFrame=(g,skin,row,pose,x,y,h,id)=>{
  if(inside&&g===ctx){
   // Some paths translate the canvas, others pass absolute coordinates.
   // Measure the projected ground pivot in both without fitting the pose.
   const m=g.getTransform(),u=m.e+m.a*x+m.c*y,v=m.f+m.b*x+m.d*y;
   window.npcProof.paint=[skin,row,pose,u,v,h,id||''];
  }
  return raster(g,skin,row,pose,x,y,h,id);
 };
 audio.play=(key,...args)=>{
  const r=window.npcProof;
  if(r)r.out.cues.push([r.n,key]);
  return sound(key,...args);
 };
 makeImpact=a=>{
  const r=window.npcProof,hp=r?.actor.hp;
  // The game uses short wall timers inside makeImpact for the second
  // sound. Run those callbacks on the same fixed clock as battleTick.
  // Leave unrelated browser timers, audio and hit evaluation alone.
  const timeout=window.setTimeout;
  if(r)window.setTimeout=(fn,ms,...args)=>{
   const due=r.n+Math.ceil(ms*r.hz/1000);
   r.out.delays.push([r.n,ms,due]);
   r.queue.push({due,fn,args,ms});
   return -r.out.delays.length;
  };
  let ok;
  try{ok=hit(a)}finally{window.setTimeout=timeout}
  if(r)r.out.impact.push([r.n,a.t,a.wind,hp,r.actor.hp,a.result?.critical||false,a.result?.hit||false]);
  return ok;
 };
 window.startNpcProof=({actor,d,hz,look,seed,item,clip,response,brawler})=>{
  window.npcProof=null;
  restart();hide();setSize(148);
  const worker=crew.find(w=>w.id==='clerk');
  // The project synchronizes the combat record from its visible worker.
  // Set the loadout once at that source and assert every resulting draw.
  if(!worker)throw Error('Missing gate worker');
  worker.skin=actor;worker.appearance=look;
  const t=getNpcCombatant('clerk','processingGate'),c=state.combat;
  const cell=cells.find(v=>v.y===player.y&&v.x===player.x+(unarmed(item)?84:252));
  if(!t||!cell)throw Error('Missing processing gate setup');
  Object.assign(t,{cell,x:cell.x,y:cell.y,dir:d,hostile:true,moved:true,hp:500});
  // Standing fighters keep their original facing. A civilian can
  // immediately choose a flight direction on the witness event.
  if(brawler)t.brawler=NPC_COMBAT_SPECS.pitPromoter.brawler;
  syncNpcVisual(t);
  state.profile.skills={...state.profile.skills,smallGuns:100};
  let mag;
  if(unarmed(item)){
   state.active=item==='punch'?0:1;
   unequip(state);
   mag={rounds:0};
  }else{
   state.bag[item]=1;state.active=0;
   if(!equip(state,item,0))throw Error('Inventory');
   mag=weaponState(item);
   mag.gunMode=0;mag.rounds=magazineCapacity18(goods[item].weapon);
  }
  renderSlot();Math.random=()=>seed;
  const out={actor,d,hz,motion:[],state:[],impact:[],cues:[],delays:[],start:[player.x,player.y,t.x,t.y,mag.rounds,t.hp]};
  const r=window.npcProof={actor:t,n:0,hz,c,mag,out,clip,response,queue:[],ended:false};
  if(!startCombat(false,t)||c.turn!=='player')throw Error('Start');
  attackTarget(false,t);
  const a=c.action;
  if(a?.kind!==(unarmed(item)?item:'pistol'))throw Error('Attack '+a?.kind);
  if(response){
   out.fixture={held:t.weapon,dir:t.dir,distance:localRange(player,t),mode:handAction(state),
    incoming:toward(player.x-t.x,player.y-t.y),kind:a.kind};
   out.samples=[];
  }
  out.action=[a.kind,a.wind,a.span,c.ap,a.mode?.weapon,a.mode?.range];
  renderScene16();
  const rect=ctx.canvas.getBoundingClientRect();
  // Pair the actual animation frames on an integral RAF origin. A fractional
  // performance.now() offset changes the last bits of later XY positions.
  previous=4000;
  return {x:Math.max(0,Math.min(1536-640,Math.round(rect.x+player.x*rect.width/ctx.canvas.width-134))),
          y:Math.max(0,Math.min(896-420,Math.round(rect.y+player.y*rect.height/ctx.canvas.height-274))),
          width:640,height:420};
 };
 window.stepNpcProof=()=>{
  const r=window.npcProof,{actor:t,c,hz,out}=r;
  r.queue.sort((a,b)=>a.ms-b.ms);
  for(const cb of r.queue)if(cb.due===r.n)cb.fn(...cb.args);
  r.queue=r.queue.filter(cb=>cb.due>r.n);
  if(!r.ended&&c.turn==='player'&&!c.action&&r.n>hz*.45){
   r.ended=true;out.endTurn=r.n;endTurn();
  }
  r.paint=null;
  if(r.clip){
   if(r.n){
    previous=4000+(r.n-1)*1000/hz;
    frame(4000+r.n*1000/hz);
   }else renderScene16();
  }else{
   if(r.n)battleTick(1/hz);
   drawHumanCombatant(t,t.x,t.y,148*.94);
  }
  if(!r.paint)throw Error('Missing NPC paint '+r.n);
  const a=c.action,pose=r.paint[2];
  if(r.response)out.samples.push([r.n,a?.kind,a?.t,a?.contact,t.hitT,t.hp,
   t.dir,!!t.prone,!!t.dead,a?.pending?.hit??null,...r.paint]);
  const mark=[a?.kind,c.turn,c.ap,c.enemyAP,t.hp,t.x,t.y,t.cell?.x,t.cell?.y,t.prone||false,
   t.faceDown??null,t.downDir??null,t.ko||0,t.stun||0,r.mag.rounds,t.dead||false];
  const label=JSON.stringify(mark);
  if(r.mark!==label){out.state.push([r.n,...mark]);r.mark=label}
  if(pose!==r.last){
   out.motion.push([r.n,a?.kind,a?.t,...r.paint]);
   r.last=pose;
  }
  if(a?.kind==='npcStand'&&a.attacker===t)r.rising=true;
  if(r.rising&&!t.prone)r.finished=true;
  if(r.response&&r.ended)r.finished=true;
  r.n++;
  return r.finished;
 };
 window.finishNpcProof=()=>{
  const r=window.npcProof,t=r.actor,c=r.c;
  r.out.final=[r.n,t.hp,t.x,t.y,t.prone||false,c.ap,c.enemyAP,r.mag.rounds,!!r.rising,!!r.finished];
  const row=r.out;window.npcProof=null;
  return row;
 };
}
async function main(){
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
  // Drain the initial compositor callback queued before setup stopped
  // the game loop. Do this before constructing the first encounter.
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  if(live){
   const guards=await p.evaluate(()=>{
    const down={isNpc:true,skin:'Vault',prone:true,faceDown:false};
    const a={wind:.3,span:.97,t:.3};
    const ordinary=maleMotion.falling(a,down);
    const excluded=[{dead:true},{ko:1},{isRat:true},{isDog:true},{prone:false},
      {skin:'Enclave'},{skin:'Vest'},{isNpc:false}].map(extra=>{
      const t={...down,...extra};
      maleMotion.beginFall(a,t);
      return maleMotion.falling(a,t);
    });
    const fits=['Vault','Combat','Metal','Leather','Jacket','Peasant','T51b'].map(skin=>{
      const t={...down,skin};
      maleMotion.beginFall(a,t);
      return maleMotion.falling(a,t);
    });
    const trial=(span,time,weapon)=>{
      const punch={kind:'punch',wind:.3,t:time,span,mode:{weapon}};
      maleMotion.beginFall(punch,down);
      return maleMotion.falling(punch,down);
    };
    const punch=[trial(10/15,.3),trial(.65,.3),trial(10/15,.32),trial(10/15,.3,'ripper')];
    const fast={...a,span:.6};
    maleMotion.beginFall(fast,down);
    const short=maleMotion.falling(fast,down);
    maleMotion.beginFall(a,down);
    const first=maleMotion.falling(a,down),other=maleMotion.falling(a,{...down});
    a.t=1;
    const held=maleMotion.falling(a,down);
    return {ordinary,excluded,fits,punch,short,first,other,held};
   });
   assert.deepEqual(guards,{ordinary:null,excluded:Array(8).fill(null),short:null,
    fits:Array(7).fill('body/Back:0'),punch:['body/Back:0',null,null,null],
    first:'body/Back:0',other:null,held:null});
   report.guards=guards;
  }
  for(const actor of actors.split(','))for(const d of [...dirs].map(Number))for(const hz of rates.split(',').map(Number)){
   const box=await p.evaluate(q=>startNpcProof(q),{actor,d,hz,seed,look,item,clip,response,brawler});
   if(clip){
    assert.equal(report.rows.length,0);
    for(let i=0;i<Math.ceil(hz*3.8);i++){
     await p.evaluate(()=>stepNpcProof());
     await p.screenshot({clip:box,path:path.join(out,'f'+String(i).padStart(3,'0')+'.png')});
    }
   }else await p.evaluate(n=>{for(let i=0;i<n;i++)if(stepNpcProof())break},hz*4);
   const r=await p.evaluate(()=>finishNpcProof());
   report.rows.push(r);
   assert(r.motion.length&&r.motion.every(x=>x[3]===actor&&x[9]===look),'Worker fit was replaced');
   assert.equal(r.motion[0][2],0,'First pose already advanced');
   if(!response||!clip)assert.equal(r.impact[0][0],Math.ceil(r.action[1]*hz-1e-7),'Wrong contact exposure');
   const poses=r.motion.map(x=>x[5]);
   console.log(actor,d,hz,JSON.stringify(r.impact),JSON.stringify(r.final),poses.length,poses.slice(0,4));
   if(response){
    if(process.env.PROBE)continue;
    const [,time,wind,hp,left,crit,hit]=r.impact[0];
    assert(!r.fixture.held&&r.fixture.mode===item);
    assert.equal(hit,response==='hit');
    assert(!crit&&left>0&&!r.state.some(t=>t[10]||t[16]));
    assert(response==='hit'?left<hp:left===hp);
    if(response==='hit')assert.equal(time,wind);
    const contact=r.samples.find(s=>s[0]===r.impact[0][0]);
    if(brawler)assert.equal(contact[6],d,'Fighter changed facing');
    const incoming=Math.abs(r.fixture.incoming-contact[6]),back=incoming>=2&&incoming<=4;
    const first=response==='dodge'?(actor==='Vault'?212:205):
      back?(actor==='Vault'?206:202):200;
    const wanted=response==='dodge'?8:actor==='Vault'?6:2;
    if(live){
     const keys=poses.filter(v=>Number.isInteger(v)&&v>=200);
     const order=Array.from({length:wanted},(_,i)=>i+first);
     if(wanted===2)order.push(first);
     assert.deepEqual(keys,order);
    }
    continue;
   }
   if(!process.env.PROBE){
    assert.equal(r.impact.length,1);
    const [,t,w,hp,after,crit,hit]=r.impact[0];
    assert(t===w&&crit&&hit&&after>0&&after<hp);
    assert(r.final.at(-1),'No recovery');
    for(const [ms,key] of [[15,'recoil'],[42,'critical']]){
     const due=r.impact[0][0]+Math.ceil(ms*hz/1000);
     assert(r.delays.some(d=>d[1]===ms&&d[2]===due),'Lost timer '+key);
     assert.deepEqual(r.cues.filter(c=>c[1]===key),[[due,key]]);
    }
    const front=r.state.find(x=>x[10])?.[11],k=front?'Forward':'Back',count=front?6:10;
    const sequence=(key,n)=>Array.from({length:n},(_,i)=>'body/'+key+':'+i);
    const falls=poses.filter(t=>String(t).startsWith('body/'+k+':'));
    assert.deepEqual(falls,live?sequence(k,count):[]);
    assert(poses.includes(front?'body/Prone:0':'body/Supine:0'));
    const rises=poses.filter(t=>String(t).startsWith('body/Rise'));
    assert.deepEqual(rises,sequence(front?'RiseChest':'RiseBack',front?11:17));
   }
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);
  report.complete=true;
 }finally{
  fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(report,null,1));
  await browser.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
