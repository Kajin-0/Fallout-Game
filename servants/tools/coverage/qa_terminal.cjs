'use strict';
const {field}=require('./field.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
function setup(){
 const cast=castFrame,paint=drawHumanCombatant,shade=maleMotion.shade,ground=maleMotion.ground,
       sound=audio.play.bind(audio),impact=makeImpact;
 let r,focus=false;
 if(window.fieldMotion){
  const spread=fieldMotion.spread;
  fieldMotion.spread=function(g,stain,d,x,y,s,age){
   const used=spread(...arguments);
   if(r?.report&&focus&&g===ctx){
    const key=used?Math.floor((age+1e-7)/.095):3;
    if(r.lastPhase!==key)r.report.phases.push([key,stain,d,r.n]);
    r.lastPhase=key;
   }
   return used;
  };
 }
 if(window.fieldMotion?.terminal){
  const draw=ctx.drawImage,finish=fieldMotion.terminal;
  let active;
  ctx.drawImage=function(...args){
   if(active)active.push([args[0].width,args[0].height,...args.slice(1)]);
   return draw.apply(this,args);
  };
  fieldMotion.terminal=function(g,t,x,y,h,row){
   if(!focus||g!==ctx)return finish(...arguments);
   active=[];
   try{
    const ok=finish(...arguments);
    if(ok){
     if(active.length!==2||active.some(a=>a.length!==10||!(a[8]>0&&a[9]>0)))
      throw Error('missing registered body or shadow');
     r.paint=[t.skin,t.downDir??row,t.terminalPose||t.death?.terminalPose,x,y,h,active[1]];
     r.shadow=active[0];
    }
    return ok;
   }finally{active=null}
  };
 }
 drawHumanCombatant=function(t,...args){
  const prior=focus;focus=r?.target===t;
  try{return paint(t,...args)}finally{focus=prior}
 };
 castFrame=function(g,skin,d,pose,x,y,h,id){
  if(focus&&g===ctx){
   const m=g.getTransform();
   r.paint=[skin,d,pose,m.e+x*m.a+y*m.c,m.f+x*m.b+y*m.d,h,id];
  }
  return cast(...arguments);
 };
 maleMotion.shade=function(g,skin,d,pose){
  const ok=shade(...arguments);
  if(focus&&g===ctx&&ok)r.shadow=[d,pose];
  return ok;
 };
 maleMotion.ground=function(g,skin,d,pose){
  if(focus&&g===ctx)r.pool=[d,pose];
  return ground(...arguments);
 };
 audio.play=function(key,...args){
  if(r)r.report.rules.cues.push([r.n,key]);
  return sound(key,...args);
 };
 makeImpact=function(a){
  const delay=window.setTimeout;
  if(r)window.setTimeout=(fn,ms,...args)=>{
   r.delays.push({fn,args,due:r.n+Math.ceil(ms*r.hz/1000)});
   return -r.delays.length;
  };
  try{return impact(a)}finally{window.setTimeout=delay}
 };
 window.terminalCase=spec=>{
  r=null;restart();hide();setSize(148);
  const {skin,d,hz,onFloor,roll,fall='pistol',hp=1,damage=12,hits=1,critical=false}=spec;
  const worker=crew.find(w=>w.id==='clerk');
  worker.skin=skin;worker.appearance=spec.identity||'';
  const t=getNpcCombatant('clerk','processingGate'),c=state.combat;
  const cell=cells.find(v=>v.y===player.y&&v.x===player.x+252);
  Object.assign(t,{cell,x:cell.x,y:cell.y,dir:d,hostile:true,moved:true,hp,brawler:NPC_COMBAT_SPECS.pitPromoter.brawler});
  if(onFloor)Object.assign(t,{downDir:d,faceDown:onFloor==='chest',prone:true});
  syncNpcVisual(t);
  state.profile.skills={...state.profile.skills,smallGuns:100};state.traits=spec.traits||[];
  state.active=0;state.bag[fall]=1;
  if(!equip(state,fall,0))throw Error('equip');
  const mag=weaponState(fall);mag.gunMode=goods[fall].weapon.burst?3:0;mag.rounds=goods[fall].weapon.capacity;
  renderSlot();Math.random=()=>.20;
  const src=toward(player.x-t.x,player.y-t.y);
  r={target:t,mag,c,hz,n:0,delays:[],spec,report:{spec,src,motion:[],phases:[],rules:{events:[],cues:[]}}};
  window.waitPages=()=>window.fieldMotion?.prime(t,fall);
  if(!startCombat(false,t))throw Error('battle');
  attackTarget(false,t);
  const a=c.action;
  if(a?.kind!=='pistol')throw Error('action '+a?.kind);
  r.a=a;
  if(!roll)a.pending={hit:true,damage,hits,critical};
  r.report.rules.start=[a.wind,a.span,mag.rounds,t.hp,c.ap,player.x,player.y,t.x,t.y];
  previous=4000;
 };
 window.terminalStep=record=>{
  const {target:t,c,mag,n,hz,report:o}=r;
  for(const cb of r.delays)if(cb.due===n)cb.fn(...cb.args);
  r.paint=r.shadow=r.pool=null;
  if(record)paintAt(n,hz);
  else{
   if(n)battleTick(1/hz);
   drawHumanCombatant(t,t.x,t.y,148*.94);
  }
  const event=[c.action?.kind??null,c.turn,c.ap,t.hp,t.dead||false,t.prone||false,t.x,t.y,t.cell?.x,t.cell?.y,mag.rounds,state.xpEarned||0];
  const key=JSON.stringify(event);
  if(key!==r.event){o.rules.events.push([n,...event]);r.event=key}
  if(t.dead){
   if(!r.paint)throw Error('corpse missing at '+n);
   const sk=JSON.stringify([r.paint,r.pool,r.shadow]);
   if(sk!==r.key){o.motion.push([n,t.fallT,r.paint,r.pool,r.shadow]);r.key=sk}
  }
  r.n++;
  if(record)return captureArea((player.x+t.x)/2,player.y-62);
 };
 window.terminalEnd=restore=>{
  const {target:t,c,report:o}=r;
  o.rules.end=[t.hp,!!t.dead,t.x,t.y,!!t.prone,c.ap,r.mag.rounds,t.loot,t.death?.clip||null];
  o.outcome=[t.downDir,t.faceDown,t.dir,t.skin,t.terminalPose];
  o.received=r.a?.result||null;
  r=null;
  if(restore){
   if(!saveSlot21(1,'Terminal check')||!loadSlot21(1))throw Error('save or load');
   hide();
   const v=state.npcCombat[npcKey('processingGate','clerk')];
   o.restored=[v.hp,!!v.dead,v.x,v.y,v.downDir,v.faceDown,v.loot,v.death?.clip||null];
   r={target:v};
   drawHumanCombatant(v,v.x,v.y,148*.94);
   o.reloadedPose=r.paint;r=null;
  }
  return o;
 };
}
module.exports={setup};
if(require.main===module)field(async({page,save,still,args})=>{
 const [control,cast='Vault,Combat,Metal,Leather,Jacket,Peasant,T51b',angles='012345',rate='25']=args;
 const baseline=control==='base',records=[],expected=baseline?null:JSON.parse(fs.readFileSync(control));
 const film=process.env.CAPTURE==='1',hz=Number(rate);
 await page.evaluate(setup);
 const specs=[];
 for(const skin of cast.split(','))for(const d of Array.from(angles,Number))specs.push({skin,d,hz,roll:skin==='Vault'});
 if(!film)for(const onFloor of ['back','chest'])specs.push({skin:'Vault',d:4,hz,onFloor});
 for(const spec of specs){
  const count=Math.ceil(hz*2.1),restore=!film&&spec.skin==='Vault'&&[1,4].includes(spec.d);
  const index=records.length,label=JSON.stringify(spec);
  if(film){
   await page.evaluate(s=>terminalCase(s),spec);
   for(let n=0;n<count;n++)still(spec.skin+spec.d,n,await page.evaluate(()=>terminalStep(true)));
  }
  const row=await page.evaluate(({s,count,film,restore})=>{
   if(!film){terminalCase(s);for(let n=0;n<count;n++)terminalStep(false)}
   return terminalEnd(restore);
  },{s:spec,count,film,restore});
  records.push(row);save('traces.json',records);
  assert(row.rules.end[1]&&row.motion.length>0,'no lethal result '+label);
  assert.equal(row.rules.end.at(-1),null,'ordinary death changed');
  if(baseline)continue;
  assert.deepEqual(row.rules,expected[index].rules,label);
  const front=spec.onFloor?spec.onFloor==='chest':[2,3,4].includes(Math.abs(row.src-spec.d));
  const fall=front?'Forward':'Back',rest=front?'Pool':'Supine',pool=front?'body/Pool:0':'wound';
  const keys=[...new Set(row.motion.map(m=>m[2][2]))];
  const phases=spec.onFloor?[]:Array.from({length:front?6:10},(_,i)=>'body/'+fall+':'+i);
  assert.deepEqual(keys,[...phases,'body/'+rest+':0'],label);
  for(const [,age,pose,stain,shadow] of row.motion){
   assert.deepEqual(pose.slice(0,2),[spec.skin,spec.d],label);
   assert.deepEqual(shadow,pose.slice(1,3),label);
   assert.deepEqual(stain,age>=.68||spec.onFloor?[spec.d,pool]:null,label);
  }
  if(process.env.SPREAD==='1')
   assert.deepEqual(row.phases.map(p=>p.slice(0,3)),[0,1,2,3].map(i=>[i,pool,spec.d]),label);
  if(restore){
   assert.deepEqual(row.restored,[...row.rules.end.slice(0,4),spec.d,front,...row.rules.end.slice(-2)],label);
   assert.deepEqual(row.reloadedPose.slice(0,3),row.motion.at(-1)[2].slice(0,3),label);
  }
 }
 console.log(records.length,'lethal contacts',baseline?'control':'matched rules and verified motion',hz,'Hz');
}).catch(e=>{console.error(e);process.exitCode=1});
