'use strict';
// Drive the actual resident through both contacts and its own stand action.
// No changes to the action, hit, ground decision or duration.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('./field.cjs');
function install(){
 const play=audio.play.bind(audio),impact=makeImpact;
 audio.play=(k,...args)=>{
  const r=window.probe;
  if(r)r.out.sounds.push([r.n,k]);
  return play(k,...args);
 };
 makeImpact=a=>{
  const r=window.probe;
  if(!r)return impact(a);
  const native=window.setTimeout;
  window.setTimeout=(fn,ms,...args)=>{
   const due=r.n+Math.ceil(ms*r.hz/1000);
   r.queue.push({due,fn,args});
   r.out.timers.push([r.n,ms,due]);return -1;
  };
  try{return impact(a)}finally{window.setTimeout=native}
 };
 if(window.fieldMotion){
  const city=fieldMotion.city;
  fieldMotion.city=t=>{
   const p=city(t),r=window.probe;
   if(p&&r&&t===r.t)r.paint=[p.pose,p.key,t.downDir??t.dir,p.floor,p.layers[0]];
   return p;
  };
 }
 window.runWardrobe=async({d,hz,rear,live,capture,burst,trait,cold,resident})=>{
  window.probe=null;
  restart();hide();setSize(148);state.clockMin=810;now=4;
  const [id,zone,body]=resident||['caravanMira','outerCourtyard','Vault13Female'];
  travelToZone(zone,[960,530],true);hide();renderScene16();
  const t=getNpcCombatant(id,zone),c=state.combat;
  if(t.skin!==body)throw Error(t.skin);
  const others=[...getZoneHumanCombatants(),yardDog.here()].filter(v=>v&&v!==t);
  const here=activeGrid().filter(p=>p.near.length===6&&others.every(v=>dist(v.x-p.x,(v.y-p.y)*1.15)>200))
    .sort((a,b)=>dist(a.x-t.x,a.y-t.y)-dist(b.x-t.x,b.y-t.y))
    .find(p=>p.near.every(n=>!window.traceChannel(p,n,'interact')));
  const from=here.near.find(n=>toward(n.x-here.x,n.y-here.y)===(d+(rear?3:0))%6);
  Object.assign(t,{cell:here,x:here.x,y:here.y,dir:d,moved:true,hostile:true,watch:false,hp:live?500:1});
  syncNpcVisual(t);
  Object.assign(player,{x:from.x,y:from.y,cell:from});
  state.active=0;unequip(state);
  let mag={rounds:0};
  if(live||burst){
   const id=burst?'smg10':'combatShotgun';state.bag[id]=1;
   state.profile.skills={...state.profile.skills,smallGuns:100};
   if(!equip(state,id,0))throw Error('Equip');
   mag=weaponState(id);mag.gunMode=burst?3:0;mag.rounds=goods[id].weapon.capacity;
  }
  if(burst)state.traits=trait?['bloodyMess']:[];
  renderSlot();Math.random=()=>live?.008:.20;
  await window.fieldMotion?.readyCity(t.skin);
  const out={d,hz,rear,live,states:[],sounds:[],timers:[],cells:[],samples:[],xy:[t.x,t.y]};
  const r=window.probe={t,c,n:0,hz,out,queue:[],capture,mag};
  if(!startCombat(false,t))throw Error('No combat');
  attackTarget(false,t);
  if(!c.action)throw Error('No action');
  if(burst&&!cold)await window.fieldMotion?.prime(t,'smg10');
  out.action=[c.action.kind,c.action.wind,c.action.span,c.ap];
  window.runStep=()=>{
   const n=r.n;
   for(const cb of r.queue)if(cb.due===n)cb.fn(...cb.args);
   r.queue=r.queue.filter(cb=>cb.due>n);
   if(live&&!r.sent&&c.turn==='player'&&!c.action&&n>hz*.45){r.sent=true;endTurn()}
   r.paint=null;
   if(capture)paintAt(n,hz);
   else{if(n)battleTick(1/hz);drawHumanCombatant(t,t.x,t.y,148*(t.scale||.94))}
   const a=c.action;
   if(r.paint){
    const [pose,index,row,floor]=r.paint,key=[pose,index,row,floor].join('.');
    if(key!==r.last){out.cells.push([n,pose,index,row,floor]);r.last=key}
   }
   const mark=[a?.kind,a?.wind,a?.span,c.turn,c.ap,c.enemyAP,t.hp,t.x,t.y,t.cell?.x,t.cell?.y,
    !!t.prone,!!t.dead,t.stun||0,t.ko||0,mag.rounds];
   const key=JSON.stringify(mark);
   if(r.mark!==key){out.states.push([n,...mark]);r.mark=key}
   const shift=window.fieldMotion?.displacement?.(t);
   if(shift)out.samples.push([n,t.x,t.y,...shift]);
   if(a?.kind==='npcStand'&&a.attacker===t)r.rose=true;
   out.result=[t.hp,!!t.prone,!!t.dead,!!r.rose,c.ap,c.enemyAP,t.faceDown??null,t.downDir??null];
   if(burst&&a?.contact&&!out.hit)out.hit=[a.result.hit,a.result.hits,a.result.damage,a.result.fumble];
   const done=(live&&r.rose&&!t.prone&&n>=hz*1.8)||n>=Math.ceil(hz*(burst?3.0:live?3.6:1.9));
   r.n++;
   return {done,picture:capture?captureArea(here.x,here.y-50):null};
  };
 };
}
module.exports={install};
if(require.main===module)field(async({page,save,still,args})=>{
 const capture=process.env.CAPTURE==='1',dirs=process.env.DIRS||'012345',list=[];
 const prior=args[0]&&args[0]!=='base'&&JSON.parse(fs.readFileSync(args[0]));
 const resident=args[1]&&args[1].split(',');
 await page.evaluate(install);
 for(const d of [...dirs].map(Number))for(const rear of [false,true])for(const live of [false,true]){
  const hz=Number(process.env.HZ||25);
  await page.evaluate(params=>runWardrobe(params),{d,hz,rear,live,capture,resident});
  const name=[d,rear?'rear':'front',live?'up':'down'].join('-');
  if(capture){
   for(let n=0;n<4*hz;n++){
    const x=await page.evaluate(()=>runStep());
    still(name,n,x.picture);if(x.done)break;
   }
  }else await page.evaluate(()=>{while(!runStep().done){}});
  const entry=await page.evaluate(()=>JSON.parse(JSON.stringify(probe.out)));
  list.push(entry);save('traces.json',list);
  console.log(name,entry.result.join(','),[...new Set(entry.cells.map(v=>v[1]))].join(' '));
 }
 for(const [i,row] of list.entries()){
  const [hp,prone,dead,rose]=row.result;
  assert.equal(dead,!row.live);assert.equal(rose,row.live);assert(!prone);
  assert.equal(hp>0,row.live);
  if(prior){
   for(const key of ['states','action','sounds','timers','xy'])assert.deepEqual(row[key],prior[i][key]);
   const fall=row.rear?'Forward':'Back',rise=row.rear?'RiseChest':'RiseBack';
   const drawn=row.cells.filter(c=>c[1]===fall);
   assert(drawn.length>2&&drawn.every(v=>v[3]===row.d));
   if(row.live)assert(row.cells.filter(c=>c[1]===rise).length>=6);
   else assert(drawn.at(-1)[4]);
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
