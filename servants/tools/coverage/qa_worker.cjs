'use strict';
// The actual unarmed gate fitter has no strike sheet. Only choose his
// starting neighbour and a repeatable roll. Enemy AI owns both attacks.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('./field.cjs');
function hooks(){
 if(Object.keys(window.LAST_DRAW_BAKED_SFX||{}).length!==82||
    Object.keys(window.LAST_DRAW_BAKED_EXTRAS32||{}).length!==4)throw Error('Private cues missing');
 const draw=drawHumanCombatant,blit=castFrame,cue=audio.play.bind(audio),impact=makeImpact;
 let r,active=false;
 drawHumanCombatant=function(t,...args){
  const prev=active;active=t===r?.t;
  try{return draw(t,...args)}finally{active=prev}
 };
 castFrame=function(g,skin,d,key,x,y,h,id){
  if(r&&active&&g===ctx&&key!==r.last){
   r.last=key;r.out.draws.push([r.n,d,key,id]);
  }
  return blit(...arguments)
 };
 audio.play=function(k,...args){if(r)r.out.rules.sounds.push([r.n,k]);return cue(k,...args)};
 makeImpact=function(a){
  if(!r)return impact(a);
  const timeout=window.setTimeout;
  try{
   window.setTimeout=(fn,ms,...args)=>{
    r.queue.push({fn,args,n:r.n+Math.ceil(ms*r.hz/1000)});
    r.out.rules.delays.push([r.n,ms]);return -r.queue.length;
   };
   const res=impact(a);
   r.out.rules.contact.push([r.n,a.kind,a.t,a.wind,a.result?.hit,a.result?.damage]);
   return res;
  }finally{window.setTimeout=timeout}
 };
 window.workerCase=async({d,hz,look,film})=>{
  r=null;
  restart();hide();setSize(148);
  const model=crew.find(w=>w.id==='fitter');
  if(look)model.appearance=look;
  const t=getNpcCombatant('fitter','processingGate'),c=state.combat;
  if(t.skin!=='Peasant'||t.weapon)throw Error('Different fitter loadout');
  const home=cells.filter(v=>v.near.length===6&&v.near.every(w=>!traceChannel(v,w,'interact')))
    .sort((a,b)=>dist(a.x-t.x,a.y-t.y)-dist(b.x-t.x,b.y-t.y))[0];
  const from=home.near.find(n=>toward(n.x-home.x,n.y-home.y)===d);
  Object.assign(t,{x:home.x,y:home.y,cell:home,moved:true,hostile:true,dir:d});
  syncNpcVisual(t);
  Object.assign(player,{cell:from,x:from.x,y:from.y});
  state.active=0;unequip(state);renderSlot();Math.random=()=>.22;
  await window.actorTakes?.prepare('Peasant','free');
  r={t,c,hz,n:0,queue:[],out:{d,look,draws:[],rules:{contact:[],events:[],sounds:[],delays:[]}}};
  if(!startCombat(false,t))throw Error('No combat');
  endTurn();
  window.workerTick=()=>{
   const n=r.n;
   for(const cb of r.queue)if(cb.n===n)cb.fn(...cb.args);
   r.queue=r.queue.filter(cb=>cb.n>n);
   if(film)paintAt(n,hz);
   else{if(n)battleTick(1/hz);drawHumanCombatant(t,t.x,t.y,148*(t.scale||.9))}
   const a=c.action;
   const frame=[a?.kind,a?.span,a?.wind,a?.contact,c.turn,c.ap,c.enemyAP,t.hp,t.weapon,t.attackPose,
     t.x,t.y,t.dir,t.cell?.x,t.cell?.y,state.hp,player.hp];
   const label=JSON.stringify(frame);
   if(r.prev!==label){r.out.rules.events.push([r.n,...frame]);r.prev=label}
   r.n++;
   if(film)return captureArea((home.x+from.x)*.5,(home.y+from.y)*.5-50);
  };
  window.workerResult=()=>JSON.parse(JSON.stringify(r.out));
 };
}
field(async({page,still,args,save})=>{
 const rows=[],hz=Number(process.env.HZ||25),film=process.env.CAPTURE==='1';
 const prior=args[0]&&JSON.parse(fs.readFileSync(args[0]));
 await page.evaluate(hooks);
 for(const d of [...(process.env.DIRS||'012345')].map(Number)){
  const look=process.env.LOOK==='all'?'ABCDAB'[d]:'';
  await page.evaluate(o=>workerCase(o),{d,hz,look,film});
  const count=Math.round(hz*2.3);
  if(film)for(let i=0;i<count;i++)still('worker'+d,i,await page.evaluate(()=>workerTick()));
  else await page.evaluate(n=>{for(let i=0;i<n;i++)workerTick()},count);
  const r=await page.evaluate(()=>workerResult()),before=prior?.[rows.length];
  rows.push(r);save('traces.json',rows);
  console.log(d,'appearance',look||'native','contacts',JSON.stringify(r.rules.contact),'poses',r.draws.length);
  assert(r.rules.contact.some(c=>c[1]==='npcPunch'));
  if(before){
   assert.deepEqual(r.rules,before.rules);
   const strip=r.draws.filter(v=>String(v[2]).startsWith('@free/Punch:'));
   assert.deepEqual(strip.slice(0,11).map(v=>v[2]),Array.from({length:11},(_,n)=>'@free/Punch:'+n));
   assert(strip.every(v=>v[1]===d&&v[3]===(look||'D')));
   assert.equal(strip[4][0],r.rules.contact[0][0]);
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
