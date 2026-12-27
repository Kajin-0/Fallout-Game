'use strict';
// The three armed courtyard NPCs use their own registered inventory. Let
// the enemy queue decide which attacks to make and when to hand control back.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('./field.cjs');

function hooks(){
 const cast=drawCast,impact=makeImpact,play=audio.play.bind(audio);
 let r;
 drawCast=function(skin,row,pose,x,y,h,hero,actor,identity){
  if(r&&actor===r.id&&!hero&&pose!==r.last){
   r.out.draws.push([r.n,skin,row,pose,identity]);
   r.last=pose;
  }
  return cast(...arguments);
 };
 audio.play=function(name,...args){
  if(r)r.out.rules.cues.push([r.n,name]);return play(name,...args);
 };
 makeImpact=function(a){
  if(!r)return impact(a);
  const later=window.setTimeout;
  try{
   window.setTimeout=(fn,ms,...args)=>{
    r.queue.push({fn,args,n:r.n+Math.ceil(ms*r.hz/1000)});
    r.out.rules.delays.push([r.n,ms]);return -r.queue.length;
   };
   const value=impact(a);
   r.out.rules.contacts.push([r.n,a.kind,a.attacker?.id,a.t,a.wind,a.result?.hit,a.result?.damage,
                            a.result?.hits,a.weapon,maleMotion.guardMuzzle(a)]);
   return value;
  }finally{window.setTimeout=later}
 };
 window.alertCase=async({id,d,hz,film,cold})=>{
  r=null;restart();hide();setSize(148);state.clockMin=810;now=4;
  if(id==='inspectorKrell'){state.story.heat=4;state.story.loyaltyTestDone=false}
  travelToZone('outerCourtyard',[960,530],true);hide();renderScene16();
  const t=getNpcCombatant(id,'outerCourtyard'),c=state.combat;
  const occupied=[...getZoneHumanCombatants(),yardDog.here()].filter(w=>w&&w!==t);
  const open=activeGrid().filter(v=>v.near.length===6&&occupied.every(w=>dist(v.x-w.x,v.y-w.y)>150))
    .sort((v,w)=>dist(t.x-v.x,t.y-v.y)-dist(t.x-w.x,t.y-w.y));
  let to,home;
  for(const p of open){
   to=open.find(n=>toward(n.x-p.x,n.y-p.y)===d&&dist(n.x-p.x,n.y-p.y)>180&&
                 dist(n.x-p.x,n.y-p.y)<285&&!traceChannel(p,n,'shot'));
   if(to){home=p;break}
  }
  if(!home)throw Error('No clear firing lane '+id+' '+d);
  Object.assign(t,{cell:home,x:home.x,y:home.y,dir:d,hostile:true,moved:true,watch:false});
  syncNpcVisual(t);
  Object.assign(player,{x:to.x,y:to.y,cell:to});
  state.active=0;unequip(state);renderSlot();Math.random=()=>.22;
  if(!cold)await actorTakes.prepare(t.skin,t.weapon);
  r={id,t,c,hz,n:0,queue:[],out:{id,d,draws:[],rules:{position:[home.x,home.y,to.x,to.y],kit:[t.skin,t.weapon,t.appearance],
     events:[],cues:[],contacts:[],delays:[]}}};
  if(!startCombat(false,t))throw Error('No combat');
  window.alertTick=()=>{
   const n=r.n;
   if(n===Math.round(.64*hz))endTurn();
   for(const q of r.queue)if(q.n===n)q.fn(...q.args);
   r.queue=r.queue.filter(q=>q.n>n);
   if(film)paintAt(n,hz);
   else{if(n)battleTick(1/hz);drawHumanCombatant(t,t.x,t.y,148*(t.scale||.9))}
   const a=c.action;
   const point=[a?.kind,a?.span,a?.wind,a?.contact,c.turn,c.ap,c.enemyAP,t.hp,t.weapon,t.attackPose,
     t.x,t.y,t.dir,t.cell?.x,t.cell?.y,state.hp,t.rounds];
   const label=JSON.stringify(point);
   if(r.prev!==label){r.out.rules.events.push([n,...point]);r.prev=label}
   r.n++;
   if(film)return captureArea((home.x+to.x)*.5,(home.y+to.y)*.5-50);
  };
  window.alertResult=()=>JSON.parse(JSON.stringify(r.out));
 };
}

field(async({page,still,args,save})=>{
 const rows=[],hz=Number(process.env.HZ||25),film=process.env.CAPTURE==='1',cold=process.env.COLD==='1';
 const previous=args[0]&&JSON.parse(fs.readFileSync(args[0]));
 await page.evaluate(hooks);
 const kits={courtyardTrader:'huntingRifle',innerGateGuard:'combatShotgun',inspectorKrell:'smg10'};
 for(const id of (process.env.RESIDENTS||Object.keys(kits).join(',')).split(','))
 for(const d of [...(process.env.DIRS||'1')].map(Number)){
  await page.evaluate(o=>alertCase(o),{d,hz,id,film,cold});
  const count=Math.round(hz*3.0);
  if(film)for(let i=0;i<count;i++)still(id+d,i,await page.evaluate(()=>alertTick()));
  else await page.evaluate(n=>{while(n-->0)alertTick()},count);
  const r=await page.evaluate(()=>alertResult()),before=previous?.[rows.length];
  rows.push(r);save('traces.json',rows);
  const poses=r.draws.map(q=>q[3]);
  console.log(d,id,r.rules.kit,JSON.stringify(r.rules.contacts),poses.join(' '));
  assert.equal(r.rules.kit[1],kits[id]);
  assert(r.rules.contacts.some(v=>v[1]==='npcShoot'&&v[2]===id));
  if(before){
   assert.deepEqual(r.rules,before.rules);
   if(!cold){
    const weapon=kits[id]==='smg10'?'smg10':'huntingRifle';
    const keys=(name)=>poses.filter(p=>String(p).startsWith('@'+weapon+'/'+name+':'));
    const n=weapon==='smg10'?3:id==='courtyardTrader'?6:5;
    assert.deepEqual(keys('Lower').slice(0,n),Array.from({length:n},(_,i)=>'@'+weapon+'/Lower:'+i));
    if(weapon==='huntingRifle'){
     assert(keys('Draw').length>=8);
     assert.equal(keys('Draw')[0],'@huntingRifle/Draw:0');
    }
    // The trader can spend the remaining turn walking into cover.
    // Verify each facing against the control's actual simulation tick.
    for(const [tick,skin,dir,pose,identity] of r.draws){
     assert.equal(skin,r.rules.kit[0]);
     assert.equal(dir,before.rules.events.findLast(e=>e[0]<=tick)[13]);
     if(String(pose).startsWith('@'))assert.equal(dir,d);
     if(id==='courtyardTrader')assert.equal(identity,'D');
    }
   }
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
