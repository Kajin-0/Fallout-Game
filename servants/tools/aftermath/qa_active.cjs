'use strict';
// Drive the controls behind hand attacks, item actions, movement and
// reactions. The visual cast has no say in AP, inventory or event timing.
const {field}=require('../coverage/field.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
function exercise(){
 const stock=drawCast,play=audio.play.bind(audio),impact=makeImpact;
 let r;
 drawCast=function(s,d,k,x,y,h,isHero){
  if(isHero&&r)r.sample=[s,d,k,x,y,h];
  return stock(...arguments);
 };
 audio.play=function(k,...args){
  if(r)r.rules.cues.push([r.n,k]);return play(k,...args);
 };
 makeImpact=function(a){
  const hp=state.hp,other=state.combat.foe.hp;
  if(!r)return impact(a);
  const native=window.setTimeout;
  // As in the arsenal test, advance delayed audio on the same controlled
  // timeline as the attack. A slow page decode must not start a new trial
  // between a contact and its 15 ms impact cue.
  window.setTimeout=(fn,ms,...args)=>{
   if(ms>=1000)return native(fn,ms,...args);
   const due=r.n+Math.ceil(ms*r.hz/1000);
   r.rules.delays.push([r.n,ms,due]);
   return -r.pending.push({fn,args,due});
  };
  let res;
  try{res=impact(a)}finally{window.setTimeout=native}
  if(r)r.rules.strike.push([r.n,a.kind,a.t,a.wind,hp,state.hp,other,state.combat.foe.hp]);
  return res;
 };
 if(window.castMotion){
  const call=castMotion.hero;
  castMotion.hero=function(g,s,d,raw,x,y,h){
   const res=call(...arguments);
   if(r&&res)r.sample=[castMotion.current(),d,res.pose+':'+res.key,x,y,h];
   return res;
  };
 }
 window.startBody=async({body,move,item,d,hz,record,dossier})=>{
  r=null;
  Math.random=()=>move==='Dodge'?.96:.12;
  restart();hide();setSize(148);Appearance.apply('');
  const walk=move==='Walk'||move==='Run',use=['Use','Pickup'].includes(move);
  const receive=['Dodge','Hit1','Hit2'].includes(move),c=state.combat;
  state.active=move==='Kick'?1:0;unequip(state);
  if(item){
   state.active=0;state.bag[item]=1;
   if(!equip(state,item,0))throw Error('equip '+item);
   weaponState(item).rounds=goods[item].weapon.capacity;
  }
  await actorTakes.prepare('Vault',item||'free');
  if(body&&dossier){
   if(body!=='VaultFemale'||window.practiceIsolated)throw Error('Expected ordinary blue suit');
   state.profile={...state.profile,sex:'female'};
   await castMotion.beginClaimant();
   if(castMotion.current()!==body)throw Error('Dossier did not select the native bank');
  }else if(body)await castMotion.select(body,item);
  const facing=move==='Hit2'?(d+3)%6:d;
  const next=u=>u.near.find(t=>toward(t.x-u.x,t.y-u.y)===facing&&!traceWall(u,t));
  const from=[player.cell,...cells].find(u=>{
   const v=next(u);
   return v&&!traceChannel(u,v,'interact')&&(!walk||(next(v)&&next(next(v))&&next(next(next(v)))&&
    accessiblePath(u,next(next(next(v)))).length===4));
  });
  if(!from)throw Error('No lane for '+move+' '+d);
  const t=next(from);
  Object.assign(player,{cell:from,x:from.x,y:from.y,dir:d<3?1:-1,row:d<3?d-1:4-d});
  if(!(walk||use))Object.assign(c.foe,{cell:t,x:t.x,y:t.y,engaged:true,hp:1500});
  now=4;previous=4000;renderSlot();renderScene16();
  const rules={move,item,d,hz,cues:[],strike:[],states:[],events:[],delays:[]};
  r={n:0,c,hz,walk,use,move,record,rules,frames:[],pending:[]};
  if(walk){
   player.running=move==='Run';
   navigate(next(next(next(t))));
   if(!player.moving)throw Error('No movement');
  }else if(use){
   if(!playMotion37(move.toLowerCase(),()=>rules.events.push([r.n,motion20.clock])))throw Error('Interaction');
  }else{
   if(!startCombat(false,c.foe))throw Error('No combat');
   if(receive){
    player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;endTurn();
    for(let i=0;i<hz*3&&!c.action?.reaction;i++)battleTick(1/hz);
    if(c.action?.reaction!==move.toLowerCase())throw Error('Unexpected reaction '+c.action?.reaction);
   }else attackTarget();
   r.a=c.action;
   if(!r.a)throw Error('No action');
  }
 };
 window.tickBody=()=>{
  const {n,c,a,hz,walk,use,rules,frames}=r;
  r.sample=null;
  for(const task of r.pending)if(n===task.due)task.fn(...task.args);
  if(n){
   now=4+n/hz;
   if(walk)advance(1/hz);
   else if(use)step20(1/hz);
   else battleTick(1/hz);
  }
  renderScene16();
  if(!r.sample)throw Error('No player');
  const [s,d,pose,x,y,h]=r.sample;
  const k=String(pose);
  if(!frames.length||frames.at(-1)[2]!==k||frames.at(-1)[1]!==d)frames.push([n,d,k,s,x,y,h]);
  rules.states.push([n,c.action?.kind,c.action?.t,c.action?.contact,c.ap,c.foe.hp,state.hp,handAction(state),
                    player.x,player.y,player.dir,player.row,player.phase,motion20?.clock,player.running]);
  r.done=walk?!player.moving:use?!motion20:c.action!==a;
  r.n++;
  if(n>hz*4)throw Error('Action stalled');
  return [r.done,r.record&&captureArea(player.x,player.y-55)];
 };
 window.endBody=()=>{
  const {rules,frames}=r;
  for(const job of r.pending)if(job.due>=r.n){r.n=job.due;job.fn(...job.args)}
  r=null;
  return JSON.parse(JSON.stringify({rules,frames}));
 };
}
const suits='PrimitiveMale,LongHairJacket,PrimitiveFemale,VaultFemale,Vault13Female';
const events='Punch,Kick,Dodge,Hit1,Hit2,Walk,Run,Pickup,Use';
field(async({page,args,still,save})=>{
 const [prior,actors=suits,names=events,weapons='free']=args;
 const control=prior==='base'?null:JSON.parse(fs.readFileSync(prior));
 const record=process.env.CAPTURE==='1',hz=Number(process.env.HZ||25),rows=[];
 await page.evaluate(exercise);
 for(const body of (control?actors:'Vault').split(','))for(const code of weapons.split(','))
 for(const move of names.split(','))for(const d of Array.from(process.env.DIRS||'1',Number)){
  const item=code==='free'?'':code;
  const cfg={body:control?body:null,move,item,d,hz,record,dossier:args[4]==='dossier'};
  await page.evaluate(s=>startBody(s),cfg);
  if(record)for(let n=0;;n++){
   const [done,data]=await page.evaluate(()=>tickBody());
   still([body,code,move,d].join('-'),n,data);
   if(done)break;
  }else await page.evaluate(()=>{while(!tickBody()[0]){}});
  const result=await page.evaluate(()=>endBody());
  const {rules:q,frames}=result;
  rows.push({body,...result});save('traces.json',rows);
  const poses=[...new Set(frames.map(f=>f[2].split(':')[0]))];
  console.log(body,move,code,d,q.states.length,frames.length,poses.join(' '));
  if(['Use','Pickup'].includes(move))assert.equal(q.events.length,1);
  else if(['Run','Walk'].includes(move)){
   assert.notEqual(q.states[0][8],q.states.at(-1)[8]);
   assert.equal(q.states[0].at(-1),move==='Run');
   assert(!q.cues.some(p=>['bootStep','scuttle'].includes(p[1])));
  }else assert.equal(q.strike.length,1);
  if(!control)continue;
  const other=control.find(x=>x.rules.item===item&&x.rules.move===move&&x.rules.d===d);
  assert.deepEqual(q,other.rules);
  assert(frames.every(f=>f[3]===body));
  const label=item&&['Hit1','Hit2'].includes(move)?'React':move;
  assert(poses.some(p=>p.endsWith('/'+label)),'Missing '+label+' on '+body+' '+item);
 }
 console.log('pass',rows.length,'active cast events');
}).catch(e=>{console.error(e);process.exitCode=1});
