'use strict';
const {field}=require('./field.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
function install(){
 let r,inside;
 const impact=makeImpact;
 makeImpact=function(a){
  if(!r)return impact(a);
  const native=window.setTimeout;
  window.setTimeout=(fn,ms,...args)=>{
   const due=r.n+Math.ceil(ms*r.hz/1000);
   r.queue.push({due,fn,args});r.report.rules.timers.push([r.n,ms,due]);return -1;
  };
  try{return impact(a)}finally{window.setTimeout=native}
 };
 const paint=drawHumanCombatant,cast=castFrame,play=audio.play.bind(audio);
 const ordinary=drawCast;
 drawCast=function(...args){
  const last=inside;
  if(r&&args[7]===r.t.id)inside=true;
  try{return ordinary(...args)}finally{inside=last}
 };
 drawHumanCombatant=function(t){
  const last=inside;
  inside=t===r?.t;
  try{return paint(...arguments)}finally{inside=last}
 };
 castFrame=function(g,skin,d,pose,x,y,h){
  if(inside&&g===ctx){
   const m=g.getTransform();
   r.paint=[m.e+x*m.a+y*m.c,m.f+x*m.b+y*m.d,d,pose,h];
  }
  return cast(...arguments);
 };
 if(window.fieldMotion?.terminal){
  const end=fieldMotion.terminal;
  fieldMotion.terminal=function(g,t,x,y,h,d){
   const drawn=end(...arguments);
   if(drawn&&inside&&g===ctx)r.paint=[x,y,d,t.terminalPose,h];
   return drawn;
  };
 }
 audio.play=(k,...args)=>{
  if(r)r.report.rules.cues.push([r.n,k]);
  return play(k,...args);
 };
 window.shove=({skin,steps,d,hz,lethal,bearing})=>{
  r=null;
  restart();hide();setSize(148);
  const w=crew.find(v=>v.id==='clerk');
  w.skin=skin;w.appearance='';
  const t=getNpcCombatant('clerk','processingGate'),c=state.combat;
  let cell=cells.find(v=>v.y===player.y&&v.x===player.x+(steps===1?252:84));
  if(bearing!==undefined){
   if(steps!==2||!Number.isInteger(bearing)||bearing<0||bearing>=6)throw Error('Invalid lane');
   // Set only the starting cells. Let the ordinary hit decide the landing.
   const line=[player.cell,...player.cell.near].flatMap(from=>from.near.map(to=>[from,to]))
    .find(([from,to])=>toward(to.x-from.x,to.y-from.y)===bearing&&(from===player.cell||freeGround(from,player))
     &&freeGround(to,t)&&!window.traceChannel(from,to,'interact')&&pushCell16(from,to,2).moved===2);
   if(!line)throw Error('Missing lane '+bearing);
   const [from,to]=line;
   cell=to;Object.assign(player,{x:from.x,y:from.y,cell:from});
  }
  if(steps===0){
   const edge=cells.filter(p=>freeGround(p,t)).flatMap(p=>p.near.map(from=>[p,from]))
    .find(([p,from])=>pushCell16(from,p,2).blocked&&freeGround(from,player)&&!window.traceChannel(from,p,'interact'));
   if(!edge)throw Error('No solid wall');
   const [wall,from]=edge;
   cell=wall;Object.assign(player,{x:from.x,y:from.y,cell:from});
  }
  Object.assign(t,{cell,x:cell.x,y:cell.y,dir:d,hostile:true,moved:true,hp:lethal?1:500,brawler:NPC_COMBAT_SPECS.pitPromoter.brawler});
  syncNpcVisual(t);
  state.active=0;unequip(state);
  Object.assign(state.profile,{level:10,unarmed:110,strength:8,agility:8,
   skills:{...state.profile.skills,smallGuns:110,unarmed:110}});
  let mag={rounds:0};
  if(steps===1){
   const id='combatShotgun';state.bag[id]=1;
   if(!equip(state,id,0))throw Error('Equip');
   mag=weaponState(id);mag.gunMode=0;mag.rounds=goods[id].weapon.capacity;
  }
  renderSlot();Math.random=()=>.008;
  const report={skin,steps,d,hz,lethal,pivots:[],rules:{cues:[],states:[],timers:[]}};
  r={t,c,hz,cell,report,mag,n:0,queue:[]};
  if(!startCombat(false,t))throw Error('Start');
  attackTarget(false,t);
  const a=c.action;
  if(!a)throw Error('No action '+steps);
  r.a=a;
  report.rules.start=[a.kind,a.mode.name,a.wind,a.span,c.ap,mag.rounds,player.x,player.y,t.x,t.y];
 };
 window.shoveStep=record=>{
  const {t,c,cell,n,hz,report,mag,a}=r;
  for(const cb of r.queue)if(cb.due===n)cb.fn(...cb.args);
  r.paint=null;
  if(record)paintAt(n,hz);
  else {if(n)battleTick(1/hz);drawHumanCombatant(t,t.x,t.y,148*.94)}
  if(!r.paint)throw Error('Missing cast '+n);
  const mark=[c.action?.kind??null,c.turn,c.ap,t.hp,!!t.dead,!!t.prone,t.x,t.y,t.cell.x,t.cell.y,mag.rounds];
  const key=JSON.stringify(mark);
  if(key!==r.last){report.rules.states.push([n,...mark]);r.last=key}
  if(t.hp<(report.lethal?1:500)&&!report.rules.contact)report.rules.contact=[n,a.t,t.x,t.y];
  if(report.rules.contact)report.pivots.push([n,a.t,...r.paint]);
  r.n++;
  if(record)return captureArea((player.x+cell.x)*.5+50,player.y-56);
 };
 window.shoveEnd=()=>{
  const report=r.report;
  report.rules.end=[r.t.hp,r.t.x,r.t.y,r.t.dir,!!r.t.dead,!!r.t.prone,r.c.ap,r.mag.rounds];
  r=null;
  return report;
 };
}
module.exports={install};
if(require.main===module)field(async({page,save,still,args})=>{
 const baseline=args[0]?JSON.parse(fs.readFileSync(args[0])):null;
 const capture=process.env.CAPTURE==='1',list=[];
 await page.evaluate(install);
 for(const hz of capture?[25]:[25,60,120]){
  for(const [steps,lethal] of capture?[[2,false],[1,false]]:[[1,false],[2,false],[0,false],[1,true]])for(const d of [1,4]){
   const skin=steps===1?'Combat':'Metal';
   await page.evaluate(e=>shove(e),{skin,d,hz,steps,lethal});
   if(capture){
    for(let i=0;i<hz*1.6;i++)still(skin+d,i,await page.evaluate(()=>shoveStep(true)));
   }else await page.evaluate(hz=>{for(let n=0;n<1.35*hz;n++)shoveStep(false)},hz);
   const row=await page.evaluate(()=>JSON.parse(JSON.stringify(shoveEnd())));
   list.push(row);save('traces.json',list);
   const {start,contact,end}=row.rules;
   console.log(skin,d,hz,steps,lethal,start[1],start.slice(-2),contact,end,row.pivots.slice(0,2));
  }
 }
 for(const [j,row] of list.entries()){
  const {rules,pivots,hz,steps,lethal}=row;
  const [sx,sy]=rules.start.slice(-2),[,time,x,y]=rules.contact;
  const frames=Math.ceil(.22*hz),span=Math.min(.22,rules.start[3]-time);
  if(baseline)assert.deepEqual(rules,baseline[j].rules);
  if(steps!==1)assert(['Hammer Punch','Haymaker'].includes(rules.start[1]));
  const gap=Math.hypot(sx-x,sy-y);
  assert.equal(gap,lethal||steps===0?0:steps*84);
  if(lethal)continue;
  assert(rules.end[5]);
  for(const [,t,u,v] of pivots.slice(0,frames+1)){
   const f=baseline?Math.max(0,1-(t-time)/span)**2:0;
   assert(Math.hypot(u-x-f*(sx-x),v-y-f*(sy-y))<.76);
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
