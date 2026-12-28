'use strict';
// Import a pre-existing real Frontier save, then stage one encounter on
// its own field. Initial wound, legal placement, equipment and dice are
// controlled. Leave the attack, witnesses, AP, F6 save and F7 import live.
const {north,entry}=require('../../mapper/north_driver.cjs');
const {boot}=require('../../mapper/checks.cjs');
const fs=require('node:fs');
async function restore(p,n,path){
 await p.locator('#starting').waitFor({state:'hidden',timeout:65000});
 await n.key('F7');
 await p.locator('#source').setInputFiles(path);
 await p.locator('#saves').waitFor({state:'hidden',timeout:30000});
 await p.locator('#starting').waitFor({state:'hidden',timeout:65000});
 const io=await n.field();await io.idle();return io.f;
}
async function stage(mode){
 const t=getNpcCombatant('dw-trace'),m=mapperSession.zone.mapper;
 if(!t||t.dead||t.skin!=='LongHairJacket'||t.weapon||t.appearance||t.zoneId!==ACTIVE_ZONE_ID)
  throw Error('Missing the live Dry Wells cast');
 const c=state.combat;
 const id=mode==='kill'?'laserRifle':null;
 // A staged hand bypasses the pack gate. Request the same regional shelf first.
 await window.mapperBanks?.ensure({...state,hands:[id,null]},mapperSession.map.actors,true,true);
 if(id)await actorTakes.prepare(playerSkin(),id);
 const others=getZoneHumanCombatants().filter(x=>x!==t);
 // Do all asynchronous preparation before hostility or placement.
 // Otherwise an ambient frame can initiate combat during sheet I/O.
 await fieldMotion.readyCity(t.skin);
 await window.castMotion?.resident(t);
 await fieldMotion.prime(t,id||'punch');
 if(inBattle())throw Error('Unexpected encounter before placement');
 const close=mode!=='kill',step=close?1:3;
 const cells=activeGrid().filter(p=>p.near.length===6&&!m.hidden(p)&&freeGround(p,t)&&
   others.every(v=>localRange(p,v)>8));
 let lane;
 for(const p of cells.sort((a,b)=>dist(a.x-t.x,a.y-t.y)-dist(b.x-t.x,b.y-t.y))){
  for(const d of mode==='front'?[4,3,5]:[1,4,2,5,0,3]){
   let v=p;
   for(let i=0;i<step&&v;i++)v=v.near.find(n=>toward(n.x-v.x,n.y-v.y)===d&&
       freeGround(n,t)&&!traceChannel(v,n,'move'));
   if(v&&!m.hidden(v)&&!traceChannel(p,v,'shot')&&!traceChannel(p,v,'interact')&&
      others.every(x=>localRange(x,v)>7)){lane=[p,v,d];break}
  }
  if(lane)break;
 }
 if(!lane)throw Error('No isolated open cells from '+cells.length);
 const [from,to,d]=lane;
 const place=(who,v)=>Object.assign(who,{cell:v,x:v.x,y:v.y});
 place(t,from);place(player,to);
 const enemy=mode==='enemy';
 Object.assign(t,{dir:mode==='rear'?(d+3)%6:d,hostile:true,moved:true,watch:false});
 syncNpcVisual(t);
 state.active=0;unequip(state);
 if(id){
  t.hp=1;
  const skill=goods[id].weapon.skill;state.profile.skills={...state.profile.skills,[skill]:120};
  state.bag[id]=(state.bag[id]||0)+1;
  if(!equip(state,id,0))throw Error('Unable to arm');
  weaponState(id).rounds=goods[id].weapon.capacity;
 }
 renderSlot();renderScene16();
 const log=window.frontierProof={rolls:[],calls:[],poses:[],hits:[],mode};
 const turn=fieldMotion.city,impact=makeImpact,play=audio.play.bind(audio),random=Math.random;
 Math.random=()=>{const roll=mode==='miss'?.985:mode==='kill'?.015:.16;log.rolls.push(roll);return roll};
 const details=()=>[t.hp,state.hp,t.x,t.y,t.dir,t.dead,t.caps,state.caps,state.xpEarned,
    t.xpGiven,c.ap,t.hostile,state.rounds,t.loot,weaponState()?.rounds];
 audio.play=(name,...args)=>{log.calls.push(name);return play(name,...args)};
 makeImpact=a=>{
  const value=impact(a);
  log.hits.push([a.kind,a.t,a.wind,a.mode?.weapon,a.result?.damage,a.result?.hit,details()]);
  Math.random=random;
  return value;
 };
 fieldMotion.city=function(v){
  const pose=turn(...arguments);
  if(v===t&&pose&&pose.layers?.[0]&&pose.page){
   const label=pose.pose+':'+pose.key;
   if(label!==log.poses.at(-1))log.poses.push(label);
  }
  return pose;
 };
 window.inspectRoad=()=>({...log,facts:details(),down:t.downDir,clip:t.terminalPose,
    dir:t.dir,here:mapperSession.visit.here,area:ACTIVE_ZONE_ID,hostile:getLivingHostiles().map(v=>v.id),
    active:inBattle(),act:c.action?.kind,clock:state.clockMin,fall:t.fallT});
 if(inBattle())throw Error('Unexpected encounter before command');
 if(!startCombat(false,t))throw Error('Battle did not open');
 log.start=details();
 if(enemy){
  Object.assign(c,{turn:'enemy',activeEnemy:t,enemyQueue:[t],attacks:0,enemyAP:8});
  npcEnemyAction(t);
 }else attackTarget(false,t);
 return [t.skin,t.id,mode,c.action?.kind,c.action?.mode?.weapon,log.start];
}
boot(async ctx=>{
 const {p,file,assert,pass}=ctx,n=north(ctx);
 const [save,modes='kill',before='base']=process.argv.slice(3);
 const prior=before==='base'?null:JSON.parse(fs.readFileSync(before));
 const rows=[];
 for(const mode of modes.split(',')){
  const f=await restore(p,n,save);
  console.log('setup',await f.evaluate(stage,mode));
  await n.key('Home');
  await f.waitForFunction(()=>frontierProof.hits.length>0,null,{timeout:9800});
  if(mode==='kill')await f.waitForFunction(()=>!inBattle()&&!state.combat.action,null,{timeout:6500}).catch(()=>{});
  await f.waitForTimeout(mode==='kill'?1450:285);
  const row=JSON.parse(JSON.stringify(await f.evaluate(()=>inspectRoad())));
  rows.push(row);fs.writeFileSync(file('frontier.json'),JSON.stringify(rows,null,1));
  console.log(mode,row.poses,JSON.stringify(row.hits),row.hostile,row.active);
  await n.show(mode);
  const key=rows.length-1;
  if(prior){
   const old=prior[key];
   assert.equal(mode,old.mode);
   assert.deepEqual(row.start,old.start);
   // A nonlethal NPC reply samples its first crossing during the
   // native frame, capped at 75 ms in frame(). Shots and hero blows
   // stop on the exact wind mark. Keep the raw times in both logs.
   for(const h of [row.hits[0],old.hits[0]]){
    if(h[0]==='npcPunch')assert(h[1]>=h[2]&&h[1]-h[2]<=.07500001);
    else assert.equal(h[1],h[2]);
   }
   assert.deepEqual(row.hits[0].slice(2),old.hits[0].slice(2));
   assert.equal(row.hits[0][0],old.hits[0][0]);
   assert.deepEqual(row.calls,old.calls);
   const match={enemy:'free/Punch',front:'free/Hit1',rear:'free/Hit2',miss:'free/Dodge',kill:'Chopped'}[mode];
   assert(row.poses.some(s=>s.split(':')[0]===match),match);
  }
  if(mode!=='kill')continue;
  assert.equal(row.active,false);assert.equal(row.facts[0],0);assert.equal(row.hostile.length,0);
  const quick=await n.quick('yard-kill');
  const corpse=quick.field.visit.regions.yard.actors['dw-trace'];
  assert.equal(corpse.dead,true);
  if(prior)assert.equal(corpse.death.terminalPose,'Chopped');
  const next=await restore(p,n,file('yard-kill.frontier.json'));
  await n.key('Home');
  if(prior)await next.waitForFunction(()=>{
   const t=getNpcCombatant('dw-trace');
   return t?.dead&&fieldMotion.city(t,'fall')?.pose==='Chopped';
  },null,{timeout:11000});
  const end=await next.evaluate(()=>{
   const t=getNpcCombatant('dw-trace'),x=fieldMotion.city(t,'fall');
   return {facts:[t.hp,state.hp,t.x,t.y,t.dir,t.dead,t.caps,state.caps,state.xpEarned,t.xpGiven],down:t.downDir,
     loot:t.loot,pose:x?.pose,key:x?.key};
  });
  assert.deepEqual(end.facts,row.facts.slice(0,10));assert.deepEqual(end.loot,corpse.loot);
  if(prior){
   assert.equal(end.down,row.down);
   assert.equal(end.pose+':'+end.key,row.poses.at(-1));
  }
  await n.show('restored');
  row.reloaded=end;
  fs.writeFileSync(file('frontier.json'),JSON.stringify(rows,null,1));
  pass('Dry Wells regional save preserves actor, inventory and location',end);
 }
},entry,true);
