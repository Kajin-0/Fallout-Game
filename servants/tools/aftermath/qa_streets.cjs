'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('../coverage/field.cjs');
const casts=[
 ['ricoStacks','stacksTenements','PrimitiveMale',null],
 ['vexStacks','stacksTenements','LongHairJacket','pistol'],
 ['barracksServant','outerCourtyard','PrimitiveFemale',null]
];
function driver(){
 let log;
 const city=fieldMotion.city,audioCall=audio.play.bind(audio);
 audio.play=function(k,...args){if(log)log.rules.sounds.push([log.n,k]);return audioCall(k,...args)};
 fieldMotion.city=function(t){
  const x=city(...arguments);
  if(x&&log&&log.t===t){
   if(!x.layers?.[0]||!x.layers[1]||!x.page)throw Error('Missing layers');
   if(log.last!==x.pose+':'+x.key)log.frames.push([log.n,x.pose,x.key,t.dir]);
   log.last=x.pose+':'+x.key;
  }
  return x;
 };
 window.liveTake=async({resident,mode,d,hz,record})=>{
  log=null;
  const [id,zone,skin,weapon]=resident;
  Math.random=()=>.22;restart();hide();setSize(148);state.clockMin=810;
  travelToZone(zone,[960,530],true);hide();renderScene16();
  const t=getNpcCombatant(id,zone),c=state.combat;
  if(t.skin!==skin||(t.weapon||null)!==weapon)throw Error('Resident changed');
  const others=[...getZoneHumanCombatants(),yardDog.here()].filter(v=>v&&v!==t);
  const p=activeGrid().filter(p=>p.near.length===6&&others.every(v=>dist(v.x-p.x,v.y-p.y)>220))
   .sort((p,q)=>dist(p.x-910,p.y-540)-dist(q.x-910,q.y-540))
   .find(p=>p.near.every(n=>!window.traceChannel(p,n,'interact')));
  const dir=mode==='rear'?(d+3)%6:d;
  const from=p.near.find(n=>toward(n.x-p.x,n.y-p.y)===dir);
  Object.assign(t,{x:p.x,y:p.y,cell:p,hostile:true,watch:false,dir:d,moved:true,hp:100});
  Object.assign(player,{x:from.x,y:from.y,cell:from});
  syncNpcVisual(t);
  state.active=0;unequip(state);state.profile.skills={...state.profile.skills,unarmed:120};
  renderSlot();
  if(!startCombat(false,t))throw Error('Start');
  await fieldMotion.readyCity(skin);
  await window.castMotion?.resident(t);
  const rules={id,skin,d,hz,mode,sounds:[],marks:[]},r=log={t,n:0,rules,frames:[],callbacks:[]};
  const enemy=mode==='enemy';
  if(enemy){
   Object.assign(c,{turn:'enemy',activeEnemy:t,enemyQueue:[t],attacks:0,enemyAP:8});
   npcEnemyAction(t);
  }else{
   Math.random=()=>mode==='miss'?.96:.22;
   attackTarget(false,t);
  }
  const action=c.action;
  if(!action)throw Error('No combat event');
  rules.start=[action.kind,action.wind,action.span,state.hp,t.hp,t.rounds,t.x,t.y];
  now=4;previous=4000;
  window.stepStreet=()=>{
   const n=r.n,old=window.setTimeout;
   const queue=(fn,ms,...args)=>{
    if(ms===45000)return old(fn,ms,...args);
    r.callbacks.push({fn,args,t:n+Math.ceil(ms*hz/1000)});return -r.callbacks.length;
   };
   window.setTimeout=queue;
   try{
    for(const cb of r.callbacks)if(cb.t===n)cb.fn(...cb.args);
    if(record)paintAt(n,hz);
    else{if(n)battleTick(1/hz);drawHumanCombatant(t,t.x,t.y,148*t.scale)}
   }finally{window.setTimeout=old}
   const facts=[c.action?.kind,action.contact,c.turn,c.ap,c.enemyAP,t.hp,state.hp,t.x,t.y,t.dir,t.rounds,t.attackPose,t.movingPose];
   if(JSON.stringify(facts)!==r.pre){rules.marks.push([n,...facts]);r.pre=JSON.stringify(facts)}
   r.n++;
   if(record)return captureArea(t.x,t.y-58);
  };
  window.finishStreet=()=>{
   rules.hit=action.result;log=null;
   return JSON.parse(JSON.stringify({rules,frames:r.frames}));
  };
 };
}
field(async({page,args,save,still})=>{
 const [previous,ids='012',modes='enemy,front,rear,miss']=args;
 const prior=previous==='base'?null:JSON.parse(fs.readFileSync(previous)),rows=[];
 const record=process.env.CAPTURE==='1',hz=25;
 await page.evaluate(driver);
 for(const i of Array.from(ids,Number))for(const mode of modes.split(','))for(const d of Array.from(process.env.DIRS||'135',Number)){
  const resident=casts[i];
  await page.evaluate(s=>liveTake(s),{resident,d,mode,record,hz});
  const n=mode==='enemy'?25:19;
  if(record)for(let k=0;k<n;k++)still(resident[0]+'-'+mode+'-'+d,k,await page.evaluate(()=>stepStreet()));
  else await page.evaluate(n=>{while(n-->0)stepStreet()},n);
  const row=await page.evaluate(()=>finishStreet());
  const j=rows.length;
  rows.push(row);save('traces.json',rows);
  const {rules:q,frames}=row;
  const names=Array.from(new Set(frames.map(r=>r[1])));
  console.log(j,q.id,d,mode,q.start[0],q.hit?.hit,q.hit?.damage,names.join(' '));
  if(!prior)continue;
  assert.deepEqual(q,prior[j].rules);
  const hand=resident[3]||'free';
  if(mode==='enemy')assert(names.includes(hand==='free'?'free/Punch':'pistol/High'));
  else if(!q.hit?.hit)assert(names.includes(hand+'/Dodge'));
  else assert(names.some(n=>n==='free/Hit1'||n==='free/Hit2'||n===hand+'/React'));
 }
 console.log('pass',rows.length,'in-zone actor responses');
}).catch(e=>{console.error(e);process.exitCode=1});
