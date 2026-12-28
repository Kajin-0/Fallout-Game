'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {field}=require('../coverage/field.cjs');
const cast=[['ricoStacks','stacksTenements'],['vexStacks','stacksTenements'],
 ['caravanMira','outerCourtyard'],['barracksServant','outerCourtyard'],
 ['courtyardTrader','outerCourtyard'],['yardRes1','outerCourtyard'],
 ['clerk','processingGate'],['yardCaravan1','outerCourtyard'],['yardCaravan2','outerCourtyard']];
function prepare(){
 const select=fieldMotion.city,sound=audio.play;
 if(window.castMotion?.flight){
  const flight=castMotion.flight;
  castMotion.flight=function(t){
   const v=flight(...arguments);
   if(live&&t===live.t&&v){
    const [key,i]=v.pose.split(':');
    live.frame=[key,+i,t.dir,v.x,v.y];
   }
   return v;
  };
 }
 let live;
 audio.play=function(k,...a){
  if(live)live.rules.cues.push([live.i,k]);
  return sound.call(this,k,...a);
 };
 fieldMotion.city=function(t,clip){
  const pose=select(...arguments);
  if(live&&live.t===t&&pose?.travel){
   if(!pose.page||!pose.layers?.[0]||!pose.layers[1])throw Error('No run frame');
   live.frame=[pose.pose,pose.key,t.dir,pose.travel.x,pose.travel.y];
  }
  return pose;
 };
 window.startFlight=async({actor,d,kind,hz,record,chain})=>{
  live=null;Math.random=()=>.19;restart();hide();setSize(148);state.clockMin=810;
  const [id,zone]=actor;
  travelToZone(zone,[960,530],true);hide();renderScene16();
  const t=getNpcCombatant(id,zone),c=state.combat;
  const others=[...getZoneHumanCombatants(),yardDog.here()].filter(x=>x&&x!==t);
  const near=(u,d)=>u.near.find(v=>toward(v.x-u.x,v.y-u.y)===d);
  const p=activeGrid().filter(p=>p.near.length===6&&others.every(v=>dist(v.x-p.x,v.y-p.y)>244))
   .sort((p,q)=>dist(p.x-892,p.y-540)-dist(q.x-892,q.y-540))
   .find(p=>p.near.every(n=>!window.traceChannel(p,n,'move'))&&near(p,d)&&near(p,(d+3)%6));
  const set=(v,cell)=>Object.assign(v,{x:cell.x,y:cell.y,cell});
  set(t,p);set(player,near(p,(d+3)%6));
  Object.assign(t,{moved:true,dir:d,watch:false,hostile:false});
  if(kind==='slow')t.slow=1;
  syncNpcVisual(t);now=4;previous=4000;
  const rules={id,zone,d,kind,hz,cues:[],steps:[],start:[player.x,player.y,t.x,t.y,t.hp,t.skin,t.weapon]};
  const r=live={t,c,i:0,hz,kind,chain,record,rules,frames:[],origin:[t.x,t.y]};
  if(kind==='retreat'||kind==='turn'){
   if(!startCombat(false,t))throw Error('Cannot start');
   Object.assign(c,{turn:'enemy',activeEnemy:t,enemyQueue:[t],attacks:0,enemyAP:8});
   if(kind==='turn'){
    t.hostile=false;
    delete t.escape;seekCover(t,player,3);
   }else{t.hostile=true;t.hp=1}
   await window.castMotion?.shelter(t);
   npcEnemyAction(t);
   if(c.action?.kind!=='npcMove')throw Error('No actual escape '+id+' '+c.action?.kind);
   r.action=c.action;
   rules.action=[r.action.kind,r.action.span,r.action.to.x,r.action.to.y,c.enemyAP];
  }else if(kind==='normal'){
   r.action={from:t.cell,to:near(p,d)};
  }else{
   seekCover(t,player,3);
   if(!t.escape)throw Error('No path');
   await window.castMotion?.shelter(t);
  }
  renderScene16();
 };
 window.flightFrame=()=>{
  const r=live,{t,c,action:a,hz,i,kind}=r;
  r.frame=null;now=4+i/hz;
  if(kind==='normal'){
   const u=Math.min(1,i/hz/.42);
   t.movingPose=combatWalkPose(t,a,u);
   t.x=a.from.x+(a.to.x-a.from.x)*u;t.y=a.from.y+(a.to.y-a.from.y)*u;
   r.done=u===1;
  }else if(a){
   if(i)battleTick(1/hz);
   r.done=r.chain?c.action?.kind!=='npcMove'||c.action?.attacker!==t:c.action!==a;
  }else{
   if(i)moveToCover(t,1/hz);
   r.done=!t.escape;
  }
  if(r.record)renderScene16();
  else drawHumanCombatant(t,t.x,t.y,armorSize*t.scale);
  r.rules.steps.push([i,c.ap,c.enemyAP,t.hp,t.x,t.y,t.dir,t.movingPose,t.cell.x,t.cell.y,c.turn,t.escape?.time]);
  if(r.chain)r.rules.steps.at(-1).push(c.action?.kind,c.action?.t);
  if(r.frame)r.frames.push([i,...r.frame]);
  r.i++;
  if(i>hz*3.5)throw Error('Stalled');
  return [r.done,r.record&&captureArea(r.origin[0],r.origin[1]-52)];
 };
 window.endFlight=()=>{
  const {frames,rules}=live;live=null;
  return JSON.parse(JSON.stringify({rules,frames}));
 };
}
field(async({page,args,save,still})=>{
 const [prior,subjects='0123',modes='escape,turn,retreat,normal,slow']=args;
 const control=prior==='base'?null:JSON.parse(fs.readFileSync(prior));
 const rows=[],hz=Number(process.env.HZ||25),record=process.env.CAPTURE==='1';
 await page.evaluate(prepare);
 for(const n of Array.from(subjects,Number))for(const kind of modes.split(','))
 for(const d of Array.from(process.env.DIRS||'1',Number)){
  const actor=cast[n];
  const chain=kind==='turn'&&process.env.CHAIN==='1';
  const spec={actor,d,hz,kind,record,chain};
  await page.evaluate(a=>startFlight(a),spec);
  if(record)for(let i=0;;i++){
   const [done,img]=await page.evaluate(()=>flightFrame());
   still(actor[0]+'-'+kind+'-'+d,i,img);
   if(done)break;
  }else await page.evaluate(()=>{while(!flightFrame()[0]){}});
  const result=await page.evaluate(()=>endFlight());
  const {rules,frames}=result,j=rows.length;
  rows.push(result);save('traces.json',rows);
  console.log(actor[0],kind,d,rules.steps.length,frames.length,frames[0]?.[1],rules.cues.length);
  if(!control)continue;
  assert.deepEqual(rules,control[j].rules);
  if(['normal','slow'].includes(kind)){assert.equal(frames.length,0);continue}
  assert(frames.length>=4);
  if(chain){
   const active=rules.steps.filter(v=>v.at(-2)==='npcMove');
   assert(active.filter(v=>v.at(-1)===0).length>=2);
   assert.deepEqual(frames.map(v=>v[0]),active.map(v=>v[0]),'Walk or idle within paid retreat');
  }
  const armed=n===1&&kind==='retreat';
  for(const [i,name,key,angle,x,y] of frames){
   if(n>=4)assert.equal(name,'free/Run');
   else assert.equal(name,armed?'pistol/Run':'free/Run');
   assert(key>=0&&key<20&&angle===rules.steps[i][6]);
   assert(Number.isFinite(x+y)&&Math.hypot(x,y)<8);
  }
 }
 console.log('pass',rows.length,'travel traces');
}).catch(e=>{console.error(e);process.exitCode=1});
