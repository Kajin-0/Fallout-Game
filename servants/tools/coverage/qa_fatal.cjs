'use strict';
// Exercise existing explosive splash, timed / pressure traps and the
// critical cue with real damage rolls. Use an actual street resident for
// workwear and a controlled Gate cast to cover the other uniforms.
const {field}=require('./field.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
function driver(){
 const rippedCount=skin=>skin==='Peasant'?23:skin==='Vault13Female'?21:22;
 const sound=audio.play.bind(audio),terminal=fieldMotion.terminal,paint=drawHumanCombatant,
       city=fieldMotion.city,area=fieldMotion.areaPlate;
 let run,capture;
 const draw=ctx.drawImage,actor=castFrame;
 ctx.drawImage=function(...args){
  if(capture)capture.push(args.slice(1));
  return draw.apply(this,args);
 };
 castFrame=function(g,skin,d,key,...args){
  if(capture&&g===ctx&&/^body\/(Chunk|Explode|Ripped):/.test(key))run.native=[key,d,args[3]||''];
  return actor(g,skin,d,key,...args);
 };
 audio.play=(key,...a)=>{
  if(run)run.rules.sounds.push([run.n,key]);
  return sound(key,...a);
 };
 fieldMotion.terminal=(g,t,...a)=>{
  capture=run&&run.t===t&&g===ctx?[]:null;
  const used=terminal(g,t,...a);
  if(used&&run&&run.t===t&&g===ctx){
   const key=t.terminalPose??t.death?.terminalPose,first=key==='Chunk'?1:0;
   const last=key==='Ripped'?rippedCount(t.skin)-1:first?21:t.skin==='Vault'?18:16;
   const i=Math.min(last,Math.floor(((t.fallT??2)+1e-7)/.095)+first),d=t.downDir??t.dir;
   if(first||t.skin==='Vault'){
    if(run.native?.[0]!=='body/'+key+':'+i||run.native[1]!==d||run.native[2]!==run.look)
     throw Error('native phase or identity '+JSON.stringify(run.native));
    run.native=null;
   }else if(capture.length!==2||capture.some(x=>x.length!==8||!(x[6]>0&&x[7]>0))){
    throw Error('incomplete composite '+capture.length);
   }
   if(!run.tiles[i])run.tiles[i]=capture;
   run.pose=[key,i,d];
  }
  capture=null;return used;
 };
 fieldMotion.city=(t,...a)=>{
  const p=city(t,...a);
  if(p&&run&&t===run.t)run.pose=[p.pose,p.key,t.downDir??t.dir];
  return p;
 };
 fieldMotion.areaPlate=(g,b)=>{
  const key=area(g,b);
  if(run&&key>=0)run.plates.add(key);
  return key;
 };
 window.detonateCase=async spec=>{
  run=null;
  const {id,d,skin,hz,record,hp=1,look='',trait=true,cold,direct}=spec;
  const close=spec.close,empty=id==='punch'||id==='kick';
  const yard=skin==='Vault13Female',trap=['dynamite','mine'].includes(id),bullet=id==='pistol';
  restart();hide();setSize(148);state.clockMin=810;now=4;
  if(yard){
   travelToZone('outerCourtyard',[960,530],true);hide();renderScene16();
  }else Object.assign(crew.find(w=>w.id==='clerk'),{skin,appearance:look});
  const t=yard?getNpcCombatant('caravanMira','outerCourtyard'):getNpcCombatant('clerk','processingGate');
  if(t.skin!==skin||Appearance.clean(t.appearance)!==look)throw Error(t.skin+' '+t.appearance);
  const c=state.combat,others=getZoneHumanCombatants().filter(v=>v!==t);
  // The first free courtyard tile can be at the top edge. Keep both
  // actors visible in recorded close fights without moving the camera.
  const yardCells=yard&&close&&record?[...activeGrid()].sort((a,b)=>
    dist(a.x-960,a.y-530)-dist(b.x-960,b.y-530)):yard?activeGrid():null;
  const cell=yard?yardCells.find(p=>p.near.length===6&&others.every(v=>dist(v.x-p.x,v.y-p.y)>270)
                 &&p.near.every(n=>!window.traceChannel(p,n,'shot'))):
                 cells.find(v=>v.y===player.y&&v.x===player.x+(close?84:252));
  const move=(a,p)=>Object.assign(a,{x:p.x,y:p.y,cell:p});
  move(t,cell);Object.assign(t,{dir:d,moved:true,hp,watch:false,hostile:!trap});
  syncNpcVisual(t);
  if(yard)move(player,cell.near[0]);
  const rules={id,skin,d,hz,...(look?{look}:{}),sounds:[],moments:[],timers:[],start:[t.hp,t.x,t.y,t.dir]};
  const queue=[],r=run={rules,look,queue,t,n:0,hz,plates:new Set(),frames:[],decodes:0,tiles:{}};
  state.active=id==='kick'?1:0;
  if(!empty)state.bag[id]=1;
  state.traits=(bullet||close)&&trait?['bloodyMess']:[];
  Math.random=()=>(bullet||close)?.008:.2;
  await fieldMotion.readyCity(skin);
  let f=t,mag;
  const events=fn=>{
   const later=window.setTimeout;
   window.setTimeout=(fn,ms,...a)=>{
    // loadImage's independent low-priority decode timeout must use
    // real time so a cold page can resolve between simulation ticks.
    if(ms===45000){r.decodes++;return later(fn,ms,...a)}
    rules.timers.push([r.n,ms]);
    return -queue.push({fn,a,at:r.n+Math.ceil(ms*hz/1000)});
   };
   try{fn()}finally{window.setTimeout=later}
  };
  if(trap){
   const old=player.cell;
   move(player,cell);
   events(()=>{if(!plantTrap2274(id))throw Error('plant')});
   move(player,old);
   if(!cold)await fieldMotion.primeArea?.(t);
  }else if(empty){
   unequip(state);
   if(handAction(state)!==id)throw Error('Unarmed mode');
   state.profile.skills={...state.profile.skills,unarmed:120};
   renderSlot();
   if(!startCombat(false,t))throw Error('start');
   attackTarget(false,t);
   if(c.action?.kind!==id)throw Error('No '+id+' '+c.action?.kind);
   rules.action=[c.action.kind,c.action.wind,c.action.span,c.ap];
   await fieldMotion.prime(t,id);
  }else{
   const w=goods[id].weapon;
   state.profile.skills={...state.profile.skills,[w.skill]:120};
   if(!equip(state,id,0))throw Error('equip');
   mag=weaponState(id);mag.gunMode=spec.volley?3:0;mag.rounds=w.capacity;
   if(!bullet&&!direct){
    f=yard?getNpcCombatant('courtyardTrader','outerCourtyard'):c.foe;
    const p=cell.near.find(p=>!window.traceChannel(player,p,'shot')&&!window.traceChannel(p,t,'damage')&&p!==player.cell&&(yard||p.x>player.x));
    move(f,p);Object.assign(f,{hp:220,engaged:true,moved:true,hostile:true});
    if(yard)syncNpcVisual(f);
   }
   await actorTakes.prepare(playerSkin(),id);
   renderSlot();
   if(!startCombat(false,f))throw Error('start');
   attackTarget(false,f);
   if(c.action?.mode?.weapon!==id)throw Error('no '+id+' '+c.action?.kind);
   if(spec.volley)rules.volley=[c.action.mode.burst,c.action.mode.shots];
   rules.action=[c.action.kind,c.action.wind,c.action.span,c.ap];
   if(direct)rules.primary=[c.action.mode.energy,c.action.mode.weapon,c.action.mode.throwing];
   if(!cold)await fieldMotion.prime(f,id);
  }
  previous=4000;
  window.eventFrame=()=>{
   const n=r.n;r.pose=null;
   events(()=>{
    for(const cb of queue)if(cb.at===n)cb.fn(...cb.a);
    if(n===3&&id==='mine'&&!checkTrapTrigger2274(t))throw Error('pressure');
    if(record)paintAt(n,hz);
    else{
     if(n)battleTick(1/hz);
     paint(t,t.x,t.y,148*(t.scale||.94));
     drawBlasts2274();
    }
   });
   if(r.pose&&JSON.stringify(r.pose)!==r.last){
    r.frames.push([n,...r.pose]);r.last=JSON.stringify(r.pose);
   }
   const a=c.action,b=c.blasts?.[0];
   const details=[a?.kind,a?.contact,c.turn,c.ap,mag?.rounds,state.bag[id],state.hp,state.xpEarned,
    f.hp,t.hp,!!t.dead,!!t.slow,t.x,t.y,t.downDir,t.faceDown,t.loot,t.xpGiven,b&&[b.x,b.y,b.r,b.span,b.fire]];
   const key=JSON.stringify(details);
   if(r.mark!==key){rules.moments.push([n,...details]);r.mark=key}
   if(a?.contact&&!rules.hit)rules.hit=JSON.parse(JSON.stringify(a.result));
   ++r.n;
   if(record)return captureArea(t.x-80,t.y-54);
  };
  window.eventResult=()=>{
   rules.end=[t.hp,t.dead,t.x,t.y,t.loot,t.downDir,t.faceDown,t.xpGiven,c.ap];
   const result={rules,assetTimers:r.decodes,tiles:r.tiles,poses:r.frames,ending:t.terminalPose,plates:[...r.plates]};
   run=null;
   if(!record&&!yard&&(id==='mine'||direct)&&((skin==='Combat'&&!look)||skin==='Vault')){
    if(!saveSlot21(1,'Blast check')||!loadSlot21(1))throw Error('save');
    hide();
    const v=state.npcCombat[npcKey('processingGate','clerk')];
    result.reloaded=[v.hp,v.dead,v.x,v.y,v.loot,v.downDir,v.faceDown,v.xpGiven,state.combat.ap];
    result.reloadedPose=v.terminalPose;
    if(v.terminalPose){
     run={...r,t:v,pose:null};
     paint(v,v.x,v.y,148*(v.scale||.94));
     result.reloadedFrame=run.pose;
     run=null;
    }
   }
   return JSON.parse(JSON.stringify(result));
  };
 };
}
module.exports={driver};
if(require.main===module)field(async({page,still,save,args})=>{
 const [previous,types='mine,fragGrenade,pistol',suits='Combat,Metal,Jacket,Leather,Peasant,T51b,Vault13Female']=args;
 const prior=previous==='base'?null:JSON.parse(fs.readFileSync(previous));
 const record=process.env.CAPTURE==='1',rows=[],cases=[];
 await page.evaluate(driver);
 let j=0;
 const direct=process.env.DIRECT==='1';
 if(direct){
  for(const id of types.split(',')){
   assert(['fragGrenade','rocketLauncher'].includes(id));
   for(const skin of suits.split(','))for(const d of Array.from(process.env.DIRS??String(j++%6),Number)){
    cases.push({id,skin,d,record,direct});
   }
  }
 }else if(process.env.STYLES==='1'){
  for(const look of 'ABCD'){
   cases.push({id:'pistol',skin:'Vault',look,d:j++%6,record},
    {id:'fragGrenade',skin:'Vault',look,d:j++%6,record});
  }
  if(!record)cases.push({id:'mine',skin:'Vault',look:'D',d:0},{id:'mine',skin:'Vault',d:1},
   {id:'pistol',skin:'Jacket',d:4,look:'B'},{id:'pistol',skin:'Combat',d:3,look:'A'},
   {id:'pistol',skin:'Leather',d:1,look:'C'},{id:'pistol',skin:'Metal',d:5,look:'D'},
   {id:'pistol',skin:'Peasant',d:4,look:'B'},{id:'pistol',skin:'Vault',look:'C',trait:false,d:2},
   {id:'fragGrenade',skin:'Metal',look:'B',d:4});
 }else for(const id of types.split(','))for(const skin of suits.split(',')){
  for(const d of Array.from(process.env.DIRS??String(j++%6),Number))cases.push({id,skin,d,record});
 }
 if(!record&&!process.env.DIRS&&!direct)cases.push(
  {id:'dynamite',skin:'Combat',d:5},{id:'mine',skin:'Combat',d:1,hp:150},
  {id:'mine',skin:'Jacket',d:2,look:'B'},{id:'pistol',skin:'Leather',d:4,trait:false},
  {id:'pulseGrenade',skin:'Combat',d:0});
 for(const spec of cases){
  const hz=spec.hz=Number(process.env.HZ||25);
  const count=Math.ceil(hz*(spec.id==='dynamite'?4.85:3));
  await page.evaluate(s=>detonateCase(s),spec);
  if(record)for(let i=0;i<count;i++)still(spec.skin+(spec.look||'')+spec.d+spec.id,i,await page.evaluate(()=>eventFrame()));
  else await page.evaluate(count=>{for(let i=0;i<count;i++)eventFrame()},count);
  const row=await page.evaluate(()=>eventResult()),i=rows.length;
  rows.push(row);save('traces.json',rows);
  const x=row.rules;
  const explosive=spec.id!=='pistol'&&spec.id!=='pulseGrenade';
  const masked=spec.skin==='Vault'||(!explosive&&['Jacket','Leather','Combat','Metal'].includes(spec.skin));
  const expected=spec.hp||(spec.look&&!masked)||spec.trait===false||spec.id==='pulseGrenade'?undefined:explosive?'Explode':'Chunk';
  console.log(spec.skin,spec.id,spec.d,x.end.slice(0,2),x.sounds.map(a=>a[1]).join(' '),row.ending,row.poses.length,row.plates.length);
  if(row.reloaded)assert.deepEqual(row.reloaded,x.end);
  if(spec.direct){
   assert.deepEqual(x.primary,['explode',spec.id,spec.id==='fragGrenade']);
   assert(x.hit?.hit&&!x.hit.fumble&&x.hit.damage>=x.start[0]&&x.end[0]===0&&x.end[1]);
   if(!prior)assert.equal(row.ending,undefined);
  }else if(expected)assert(x.end[1]&&x.sounds.some(v=>v[1]==='death'+expected));
  if(!prior)continue;
  assert.deepEqual(x,prior[i].rules);
  assert.equal(row.ending,expected);
  if(row.reloaded){
   assert.equal(row.reloadedPose,expected);
   if(expected)assert.deepEqual(row.reloadedFrame,[expected,spec.skin==='Vault'?18:16,spec.d]);
  }
  if(spec.id==='rocketLauncher')assert.deepEqual(row.plates,[]);
  else if(explosive)assert.deepEqual(row.plates,[0,1,2,3,4,5,6,7]);
  if(expected){
   const keys=[...new Set(row.poses.filter(v=>v[1]===expected&&v[3]===spec.d).map(v=>v[2]))];
   const length=explosive?(spec.skin==='Vault'?19:17):21;
   assert.deepEqual(keys,Array.from({length},(_,i)=>i+Number(!explosive)));
  }
 }
 console.log(rows.length,'encounters',prior?'paired':'controls');
}).catch(e=>{console.error(e);process.exitCode=1});
