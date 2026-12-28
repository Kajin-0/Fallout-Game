'use strict';
// Use the live inventory, attack queue, damage, animation clock and save
// path. Only initial encounter conditions and the dice stream are fixed.
const {field}=require('../coverage/field.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
const actors=['Vault','Combat','Metal','Leather','Jacket','Peasant','Vault13Female','PrimitiveMale','LongHairJacket','PrimitiveFemale'];
const cases=[
 ['laserRifle',false,'Chopped'],['plasmaPistol',false,'Crispyfall'],
 ['flamer',true,'Burnout'],['pulsePistol',false,'ElectricFall'],
 ['pulseRifle',false,'ElectricAsh'],['plasmaRifle',true,'Meltdown'],
 ['pistol',true,'Chest']
];
function driver(){
 const sound=audio.play.bind(audio),render=drawHumanCombatant;
 const impact=makeImpact;
 makeImpact=function(a){
  if(!r?.spec.aimKO||a.target!==r.target||a.contact)return impact(a);
  const old=Math.random,rolls=r.rules.dice=[];
  Math.random=()=>{
   const roll=[.01,.01,.99,.37][rolls.length]??.18;
   rolls.push(roll);return roll;
  };
  try{return impact(a)}finally{Math.random=old}
 };
 const nativeRat=fieldMotion.ratEnding;
 if(nativeRat)fieldMotion.ratEnding=function(g,t){
  const result=nativeRat(...arguments);
  if(t===r?.target&&result&&g===ctx)r.pose=result;
  return result;
 };
 const endpoint=fieldMotion.dogRest;
 if(endpoint)fieldMotion.dogRest=function(t){
  const result=endpoint(t);
  if(result&&t===r?.target)r.pose={key:result.key,pose:result.pose,d:result.d,rects:result.layers};
  return result;
 };
 const paintDog=t=>{
  const list=[];
  yardDog.enqueue(list,t);
  if(list.length!==1)throw Error('Canine draw count');
  list[0].draw();
 };
 const originalCast=castFrame;
 const draw=ctx.drawImage,terminal=fieldMotion.terminal,city=fieldMotion.city;
 let r,painting=false,samples;
 audio.play=(id,...args)=>{
  if(r)r.rules.cues.push([r.n,id]);
  return sound(id,...args);
 };
 ctx.drawImage=function(...args){
  if(painting&&args.length===9)samples.push(args.slice(1));
  return draw.apply(this,args);
 };
 fieldMotion.terminal=function(g,t,...rest){
  if(t!==r?.target||g!==ctx)return terminal(...arguments);
  samples=[];painting=true;
  const used=terminal(...arguments);
  painting=false;
  if(used)r.pose={d:t.downDir??t.dir,rects:samples};
  return used;
 };
 fieldMotion.city=function(t){
  const used=city(...arguments);
  if(used&&t===r?.target){
   r.pose={d:t.downDir??t.dir,name:used.pose,key:used.key,rects:used.layers};
  }
  return used;
 };
 castFrame=function(g,skin,row,pose){
  if(r?.spec.prone&&r.target.dead&&g===ctx&&skin===r.spec.skin&&typeof pose==='string'&&pose.startsWith('body/'))
   r.pose={d:row,name:pose};
  return originalCast(...arguments);
 };
 window.startEnding=async spec=>{
  r=null;
  const {skin,id,d,hp=1,style='',mess,prone,roll=.2,cold}=spec;
  restart();hide();setSize(148);state.clockMin=810;now=4;
  const rat=skin==='Rat',dog=skin==='Dog',yard=skin==='Vault13Female'||rat||dog;
  const region=rat?'stacksTenements':'outerCourtyard';
  if(yard){travelToZone(region,[960,530],true);hide();renderScene16()}
  else Object.assign(crew.find(w=>w.id==='clerk'),{skin,appearance:style});
  const t=dog?yardDog.here():yard?getNpcCombatant(rat?'scrapRat':'caravanMira',region):getNpcCombatant('clerk','processingGate');
  if(t.skin!==skin||Appearance.clean(t.appearance)!==style)throw Error('wrong body');
  const others=getZoneHumanCombatants().filter(x=>x!==t);
  // Put the courtyard film on open paving, clear of the gate arch.
  const lane=dog&&spec.record;
  const near=p=>dist(p.x-(lane?1390:960),p.y-530);
  const cell=yard?[...activeGrid()].sort((a,b)=>near(a)-near(b))
     .find(p=>p.near.length===6&&others.every(v=>dist(v.x-p.x,v.y-p.y)>(lane?135:270))&&
                      p.near.every(n=>!window.traceChannel(p,n,'shot'))):
     cells.find(v=>v.y===player.y&&v.x===player.x+252);
  const move=(a,p)=>Object.assign(a,{x:p.x,y:p.y,cell:p});
  if(dog)Object.assign(t,{step:null,clip:'idle',phase:0,x:cell.x,y:cell.y});
  else move(t,cell);
  Object.assign(t,{dir:d,moved:true,hp,watch:false,hostile:true});
  if(spec.asleep)Object.assign(t,{ko:1,stun:true});
  if(prone)Object.assign(t,{prone:true,downDir:d,faceDown:spec.faceDown??true});
  if(!dog)syncNpcVisual(t);
  if(yard)move(player,cell.near[0]);
  const c=state.combat,w=goods[id].weapon;
  state.active=0;state.bag[id]=1;state.traits=mess?['bloodyMess']:[];
  state.profile.skills={...state.profile.skills,[w.skill]:120};
  Math.random=()=>roll;
  if(!equip(state,id,0))throw Error('Unable to equip '+id);
  const mag=weaponState(id);
  mag.gunMode=spec.mode??0;mag.rounds=w.capacity;
  await actorTakes.prepare(playerSkin(),id);
  if(!cold)await fieldMotion.readyCity(skin);
  renderSlot();
  let mark=t;
  if(spec.splash){
   if(yard)throw Error('Use the gate test lane for a second target');
   mark=c.foe;
   const lane=cell.near.find(p=>p.x>player.x&&!traceChannel(player,p,'shot')&&!traceChannel(p,t,'damage'));
   if(!lane)throw Error('No secondary lane');
   move(mark,lane);
   Object.assign(mark,{hp:220,engaged:true,moved:true,hostile:true});
  }
  const q={cues:[],moments:[],start:[state.hp,t.hp,t.x,t.y,t.dir,t.loot,c.ap,mag.rounds]};
  r={spec,n:0,rules:q,target:t,c,mag,keys:[],queue:[]};
  if(!startCombat(false,mark))throw Error('Failed to start encounter');
  attackTarget(!!spec.aimKO,mark);
  if(spec.aimKO){
   const choice=document.querySelector('[data-part="head"]');
   if(!choice||choice.disabled)throw Error('No head selection');
   choice.click();
  }
  if(c.action?.mode?.weapon!==id)throw Error('Missing attack '+id+' '+c.action?.kind);
  const a=c.action;
  q.action=[a.kind,a.wind,a.span,a.mode.energy,a.mode.aimed,a.mode.burst,c.ap];
  if(!cold)await fieldMotion.prime(mark,id);
  previous=4000;
 };
 window.advanceEnding=()=>{
  const {n,spec,c,mag,rules:q,target:t}=r;
  r.pose=null;
  const original=window.setTimeout;
  window.setTimeout=(fn,ms,...args)=>{
   if(ms===45000)return original(fn,ms,...args);
   return -r.queue.push({fn,args,at:n+Math.ceil(ms*spec.hz/1000)});
  };
  try{
   for(const job of r.queue)if(job.at===n)job.fn(...job.args);
   if(spec.record)paintAt(n,spec.hz);
   else{
    if(n)battleTick(1/spec.hz);
    if(t.isDog)paintDog(t);else render(t,t.x,t.y,148*(t.scale||.94));
   }
  }finally{window.setTimeout=original}
  const a=c.action;
  const facts=[a?.kind,a?.contact,c.turn,c.ap,mag.rounds,state.hp,t.hp,t.dead,t.x,t.y,
   state.bag[spec.id],state.xpEarned,t.loot,t.xpGiven,c.active];
  if(spec.aimKO)facts.push(t.ko,t.stun,t.prone);
  if(spec.splash)facts.push(c.foe.hp);
  const serial=JSON.stringify(facts);
  if(serial!==r.last){q.moments.push([n,...JSON.parse(serial)]);r.last=serial}
  if(a?.contact&&!q.hit)q.hit=structuredClone(a.result);
  if(t.dead&&r.pose){
   const id=JSON.stringify(r.pose);
   if(id!==r.frame){r.keys.push([n,r.pose]);r.frame=id}
  }
  r.n++;
  if(spec.record)return captureArea(t.x-85,t.y-69,768,432);
 };
 window.finishEnding=()=>{
  const {target:t,c,spec,rules:q,keys}=r;
  const facts=v=>[v.hp,v.dead,v.x,v.y,v.loot,v.xpGiven,v.dir];
  q.end=[...facts(t),c.ap];
  const out={spec,rules:q,keys,ending:t.terminalPose,downDir:t.downDir,front:t.faceDown};
  if(spec.aimKO)out.native=t.death;
  const tail=JSON.stringify(r.pose);
  if(t.dead&&!spec.record&&!inBattle()){
   const old=r;r=null;
   if(!saveSlot21(1,'Terminal')||!loadSlot21(1))throw Error('Save round trip');
   hide();
   const key=spec.skin==='Rat'?npcKey('stacksTenements','scrapRat'):spec.skin==='Vault13Female'?npcKey('outerCourtyard','caravanMira'):npcKey('processingGate','clerk');
   const v=t.isDog?yardDog.here():state.npcCombat[key];
   out.saved=[...facts(v),state.combat.ap];out.savedPose=v.terminalPose;
   if(spec.aimKO)out.reloaded=v.death;
   r={...old,target:v,pose:null};
   if(v.isDog)paintDog(v);else render(v,v.x,v.y,148*(v.scale||.94));
   out.sameRest=tail===JSON.stringify(r.pose);
  }
  r=null;
  return JSON.parse(JSON.stringify(out));
 };
}
async function run({page,save,still,args}){
 const [prior,skins=actors.join(','),list='012345']=args;
 const baseline=prior==='base',rows=[],shots=[];
 const previous=baseline?null:JSON.parse(fs.readFileSync(prior));
 const record=process.env.CAPTURE==='1';
 const hz=Number(process.env.HZ||25);
 await page.evaluate(driver);
 for(const skin of skins.split(','))for(const k of Array.from(list,Number)){
  const [id,mess,expected]=cases[k];
  for(const d of Array.from(process.env.DIRS??String((actors.indexOf(skin)+k)%6),Number))
   shots.push({skin,id,mess,d,expected,hz,record});
 }
 if(process.env.NEGATIVE==='1')shots.push(
  {skin:'Combat',id:'laserRifle',hp:195,d:0},{skin:'Metal',id:'pulsePistol',style:'B',d:4},
  {skin:'Jacket',id:'plasmaRifle',prone:true,d:2},{skin:'Combat',id:'pistol',d:1},
  {skin:'Vault',id:'laserRifle',roll:.99,d:3},{skin:'T51b',id:'pulseRifle',d:3}
 );
 for(const test of shots){
  const spec={hz,record,...test};
  const {skin,id,d,expected}=spec;
  await page.evaluate(s=>startEnding(s),spec);
  const count=Math.ceil(hz*3.32);
  if(record)for(let n=0;n<count;n++)still(skin+'-'+id+'-'+d,n,await page.evaluate(()=>advanceEnding()));
  else await page.evaluate(len=>{for(let n=0;n<len;n++)advanceEnding()},count);
  const result=await page.evaluate(()=>finishEnding());
  const {rules:q,ending,keys}=result;
  const i=rows.length;
  rows.push(result);save('traces.json',rows);
  console.log(i,skin,id,d,q.hit?.damage,ending,keys.length,result.sameRest);
  if(previous)assert.deepEqual(q,previous[i].rules,'Rule drift in '+skin+' '+id+' '+d);
  if(result.saved)assert.deepEqual(result.saved,q.end);
  assert.equal(ending,baseline?undefined:expected);
  if(expected){
   assert(q.hit.hit&&!q.hit.fumble&&q.hit.damage>=q.start[1]&&q.end[0]===0&&q.end[1]);
   assert(q.cues.some(s=>s[1]==='defeat'));
   if(!baseline){
    assert(keys.length>=10);
    assert(keys.every(([,x])=>x.d===d&&x.rects.length===2));
    if(result.saved){assert.equal(result.savedPose,expected);assert(result.sameRest)}
   }
  }
 }
 console.log(rows.length,'encounters at',hz,'Hz');
}
module.exports={driver,cases,actors,run};
if(require.main===module)field(run).catch(e=>{console.error(e);process.exitCode=1});
