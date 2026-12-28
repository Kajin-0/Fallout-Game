'use strict';
// The live Stacks rat encounter from qa_life. Only initiative, first
// wound, the random stream and a last-second cover control are staged.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('../coverage/field.cjs');
async function nest({block,hz,film}){
 restart();hide();travelToZone('stacksTenements',[411,767],true);hide();setSize(148);
 const v=getNpcCombatant('vexStacks'),r=getNpcCombatant('ragRat'),other=getNpcCombatant('scrapRat');
 const xp=state.xpEarned||0,heat=state.story.heat,c=state.combat;
 const record={block,hz,motion:[],states:[],audio:[],rolls:[]};
 const original=Math.random,observe=fieldMotion.city,play=audio.play;
 let i=0,cell,shielded=false;
 fieldMotion.city=function(t){
  const pose=observe(...arguments);
  if(t===v&&pose?.layers&&pose.page)cell=[pose.pose,pose.key,t.dir];
  return pose;
 };
 audio.play=function(name,...args){
  record.audio.push([i,name]);return play.call(this,name,...args);
 };
 renderScene16();
 await $('#plate').decode();
 Math.random=()=>{record.rolls.push(i);return .1};
 startCombat(false,r);provokeNpc(r);
 witnessImpact([r],player,true);witnessImpact([player],r,false);
 other.hostile=false;r.hp=2;
 Object.assign(c,{turn:'enemy',enemyQueue:[r],activeEnemy:r,enemyAP:5,attacks:0});
 npcEnemyAction(r);
 if(c.action?.kind!=='npcPunch')throw Error('Expected a live bite');
 // Let the production incident request decode while the rat attacks.
 // No direct prepare calls or intervening commands. Keep real-time
 // incidental audio randomness outside the controlled combat clock.
 Math.random=original;
 await new Promise(done=>setTimeout(done,560));
 Math.random=()=>{record.rolls.push(i);return .1};
 now=4;previous=4000;
 window.nestTick=()=>{
  if(block&&!shielded&&c.action?.kind==='ratStrike'){
   shielded=true;Object.assign(player,{x:(v.x+r.x)/2,y:(v.y+r.y)/2});
  }
  now=4+i/hz;previous=now*1000;
  if(i&&c.turn==='enemy')battleTick(1/hz);
  const a=c.action;
  const raw=cityCast.sample(v);
  cell=null;
  if(film)renderScene16();
  else cityCast.world(v,v.x,v.y,armorSize*v.scale,false);
  record.states.push([i,a?.kind,a?.t,a?.wind,a?.contact,c.turn,c.ap,c.enemyAP,v.x,v.y,v.dir,v.hp,
   v.loot.ammo,r.x,r.y,r.hp,r.dead,r.hostile,player.x,player.y,state.hp,(state.xpEarned||0)-xp,state.story.heat-heat,raw]);
  record.motion.push(cell);i++;
  return film&&captureArea((v.x+r.x)/2,(v.y+r.y)/2-60);
 };
 window.nestEnd=()=>{
  Math.random=original;audio.play=play;fieldMotion.city=observe;
  if(r.dead)defeatReward(r);
  record.post=[(state.xpEarned||0)-xp,v.loot.ammo,r.hp,!!r.dead,!!inBattle()];
  return JSON.parse(JSON.stringify(record));
 };
}
field(async({args,save,page,still})=>{
 const film=process.env.CAPTURE==='1',hz=Number(process.env.HZ||25);
 const [compare]=args,prior=compare==='base'?null:JSON.parse(fs.readFileSync(compare)),rows=[];
 for(const block of [false,true]){
  await page.evaluate(nest,{block,hz,film});
  // Step in a single task so PNG encoding time never interleaves
  // wall-clock ambience with the pinned combat dice.
  const log=await page.evaluate(hz=>{
   window.stacksFrames=Array.from({length:hz*3},()=>nestTick());
   return nestEnd();
  },hz);
  if(film)for(let i=0;i<3*hz;i++){
   still(block?'blocked':'clear',i,await page.evaluate(i=>stacksFrames[i],i));
  }
  rows.push(log);save('traces.json',rows);
  const aim=log.states.filter(s=>s[1]==='ratStrike');
  const take=aim.map(s=>log.motion[s[0]]);
  console.log(block?'blocked':'clear',log.post,aim.length,JSON.stringify(take));
  assert(aim.length>4);
  assert(aim.every(x=>x.at(-1)[0]==='shoot'));
  assert.equal(log.states.at(-1)[22],0);
  assert.deepEqual(log.post,block?[0,3,2,false,true]:[15,2,0,true,false]);
  if(!prior)continue;
  const old=prior[Number(block)];
  for(const name of ['states','post','audio','rolls'])assert.deepEqual(log[name],old[name],name);
  assert(take.every(v=>v?.[0]==='pistol/Low'));
  const at=aim.findIndex(s=>s[4]);
  assert(at>0&&aim[at][2]>=aim[at][3]&&aim[at-1][2]<aim[at-1][3]);
  assert.equal(take[at][1],block?1:2);
  const exposed=[...new Set(take.map(v=>v[1]))];
  assert.deepEqual(exposed,block?[0,1]:[0,1,2,3,4,5,6]);
 }
});
