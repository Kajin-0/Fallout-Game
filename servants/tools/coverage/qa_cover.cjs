'use strict';
// Recruit through the party interface. Only choose the equipment, opposing
// resident, starting cells, health and a reproducible stream of dice.
const {field}=require('./field.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
function install(){
 let r;
 const play=audio.play.bind(audio),reply=resolveCompanionFire,draw=drawHumanCombatant,cast=castFrame;
 audio.play=(id,...args)=>{
  if(r)r.rules.cues.push([r.n,id]);
  return play(id,...args);
 };
 resolveCompanionFire=function(cp,t,recover,rounds){
  if(r&&t===r.target)r.rules.replies.push([r.n,cp.weapon,rounds,t.hp]);
  return reply(...arguments);
 };
 let focus=false;
 drawHumanCombatant=function(t){
  const prior=focus;focus=t===r?.target;
  try{return draw(...arguments)}finally{focus=prior}
 };
 castFrame=function(g,skin,d,key){
  if(r&&focus&&g===ctx)r.visual=[skin,d,key];
  return cast(...arguments);
 };
 if(window.fieldMotion?.terminal){
  const terminal=fieldMotion.terminal;
  fieldMotion.terminal=function(g,t,x,y,h,row){
   const ok=terminal(...arguments);
   if(ok&&r&&focus&&g===ctx&&t.terminalPose){
    r.visual=[t.skin,t.downDir??row,t.terminalPose,t.fallT];
   }
   return ok;
  };
 }
 window.ambush=async spec=>{
  r=null;Math.random=()=>.18;restart();hide();setSize(148);
  const {id,hz,mode,film}=spec,c=state.combat;
  if(!recruitCompanion2274('bex'))throw Error('Recruitment');
  const cp=state.companion;
  const weapon=spec.weapon??'smg10';
  state.bag[weapon]=1;
  if(!equipCompanionWeapon2274(weapon))throw Error('Hand-off');
  const mag=companionWeaponState2274(cp,cp.weapon),w=goods[cp.weapon].weapon;
  mag.rounds=mode==='one'?1:w.capacity;mag.ammoType=w.ammo[0];
  const target=getNpcCombatant(id,'processingGate');
  const pos=v=>cells.find(k=>k.x===player.x+v&&k.y===player.y);
  const at=pos(336),from=pos(84);
  Object.assign(cp,{cell:from,x:from.x,y:from.y,dir:1,skill:120,movingPose:0});
  followSteps.delete(cp);
  Object.assign(target,{cell:at,x:at.x,y:at.y,moved:true,dir:4,hostile:true,stun:true,hp:mode==='survive'?220:1});
  syncNpcVisual(target);
  if(!startCombat(false,target)||c.turn!=='player')throw Error('Combat');
  await window.actorTakes?.prepare(cp.skin,cp.weapon);
  if(!film)await window.fieldMotion?.cover?.(cp,[target]);
  const rules={spec,skin:target.skin,style:target.appearance,start:mag.rounds,cues:[],replies:[],state:[]};
  const report={rules,poses:[]};
  r={rules,n:0,target};
  let prev;
  previous=4000;now=4;endTurn();
  window.volleySample=n=>{
   r.n=n;r.visual=null;
   paintAt(n,hz);
   const p=[state.hp,c.ap,c.turn,c.active,c.action?.kind,c.enemyAP,cp.weapon,cp.hp,mag.rounds,
    target.hp,target.dead,target.x,target.y,state.xpEarned||0];
   if(JSON.stringify(p)!==prev)rules.state.push([n,...p]);
   prev=JSON.stringify(p);
   if(r.visual&&JSON.stringify(r.visual)!==JSON.stringify(report.poses.at(-1)?.slice(1)))report.poses.push([n,...r.visual]);
   return film?captureArea(player.x+190,player.y-70):null;
  };
  window.afterCover=()=>{
   rules.end=[target.hp,!!target.dead,mag.rounds,target.loot,c.active,c.turn,state.xp,state.karma,cp.hp,state.hp];
   report.end=[target.terminalPose,target.fallT,!!target.faceDown];
   r=null;return JSON.parse(JSON.stringify(report));
  };
 };
}
module.exports={install};
if(require.main===module)field(async({page,args,still,save})=>{
 const prior=args[0]&&JSON.parse(fs.readFileSync(args[0])),all=[];
 const {MARKS='clerk,keeper',CASES='live',CAPTURE,RATES='25'}=process.env;
 await page.evaluate(install);
 for(const id of MARKS.split(','))for(const mode of CASES.split(','))for(const hz of RATES.split(',').map(Number)){
  const spec={id,mode,hz,film:CAPTURE==='1'};
  await page.evaluate(s=>ambush(s),spec);
  const n=Math.ceil(hz*3.65);
  if(spec.film)for(let i=0;i<n;i++)still(id+'-'+mode+'-'+hz,i,await page.evaluate(n=>volleySample(n),i));
  else await page.evaluate(n=>{for(let i=0;i<n;i++)volleySample(i)},n);
  const report=await page.evaluate(()=>afterCover()),{rules,poses,end}=report;
  all.push(report);save('cover.json',all);
  if(prior)assert.deepEqual(rules,prior[all.length-1].rules);
  assert.equal(rules.replies.length,1);
  assert.equal(rules.start-rules.end[2],mode==='one'?1:3);
  assert.equal(rules.end[1],mode!=='survive');
  if(prior&&mode==='live'){
   assert.equal(end[0],'Ripped');
   const shown=poses.filter(p=>p[3]==='Ripped');
   assert(shown.length>20);
   assert.equal(shown[0][0],rules.replies[0][0]);
   assert(shown.at(-1)[4]>=1.995);
  }else assert.equal(end[0],null);
 }
 if(prior)assert.equal(prior.length,all.length);
 console.log(all.length,prior?'matched':'control','end-turn companion results');
}).catch(e=>{console.error(e);process.exitCode=1});
