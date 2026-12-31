'use strict';
// Real equip, carry, fire, release and stow. Apply initial skill and
// loadout at the same point on both pages. Sample actual render calls.
const {field}=require('./field.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
function register(){
 let r;
 const play=audio.play.bind(audio),strike=makeImpact,hero=drawCast;
 // Keep the frozen runtime object intact. Observe its public calls.
 window.actorTakes={...window.actorTakes};
 const draw=window.actorTakes.draw,rocket=window.actorTakes.rocket,light=window.actorTakes.discharge;
 audio.play=(name,...args)=>{
  if(r)r.rules.cues.push([r.n,name]);return play(name,...args);
 };
 drawCast=function(skin,d,pose,x,y,h,player){
  if(r&&player)r.paint=[skin,d,pose,x,y,h];
  return hero(...arguments);
 };
 if(window.castMotion){
  const actual=castMotion.hero;
  castMotion.hero=function(g,skin,d,pose,x,y,h){
   const key=actual(...arguments);
   if(r&&key){
    r.paint=[castMotion.current(),d,key.pose+':'+key.key,x,y,h];
    if(key.point&&state.combat.action?.contact)r.out.markers.push([r.n,key.pose,key.key,...key.point]);
   }
   return key;
  };
 }
 actorTakes.draw=function(g,skin,d,pose,x,y,h,layer){
  const ok=draw(...arguments);
  if(ok&&r&&g===ctx&&layer===2)r.flashes.add(r.n+'.'+d+'.'+pose);
  return ok;
 };
 actorTakes.discharge=function(g,skin,d,pose){
  const paint=g.drawImage;
  g.drawImage=function(...args){
   if(r&&g===ctx&&humanLayers[skin]?.lights[pose]?.[d])r.flashes.add(r.n+'.'+d+'.'+pose);
   return paint.apply(this,args);
  };
  try{return light(...arguments)}finally{g.drawImage=paint}
 };
 actorTakes.rocket=function(g,a,x,y,u,v,t,life){
  const ok=rocket(...arguments);
  if(r&&ok)r.flight=[r.n,t,life,x,y,u,v];
  return ok;
 };
 if(window.fieldMotion?.areaPlate){
  const area=fieldMotion.areaPlate;
  fieldMotion.areaPlate=function(g,b){
   const i=area(...arguments);
   if(r&&i>=0)r.effect=[r.n,b.t,b.x,b.y,i];
   return i;
  };
 }
 if(window.fieldMotion?.detonation){
  const effect=fieldMotion.detonation;
  fieldMotion.detonation=function(g,a,x,y,age){
   const key=effect(...arguments);
   if(r&&key>=0)r.effect=[r.n,age,x,y,key];
   return key;
  };
 }
 makeImpact=function(a){
  const native=window.setTimeout;
  if(!r)return strike(a);
  window.setTimeout=(fn,ms,...args)=>{
   const due=r.n+Math.ceil(ms*r.hz/1000);
   r.queue.push({due,fn,args});
   r.rules.delays.push([r.n,ms,due]);return -1;
  };
  const hp=a.target?.hp;
  try{return strike(a)}finally{
   window.setTimeout=native;
   r.rules.contact.push([r.n,a.wind,a.t,!!a.contact,hp,a.target?.hp,a.result?.hit,a.result?.damage,a.result?.hits]);
  }
 };
 window.loadArms=async({skin,d,hz,id,mode,capture,look,seed,rounds,hp=1500,body,dossier,fieldTest,standing})=>{
  r=null;
  Math.random=()=>seed;restart();hide();setSize(148);Appearance.apply(look);
  const armor=skin==='Vault'?null:skin==='T51b'?'power':skin.toLowerCase();
  if(armor)state.bag[armor]=1;
  wear(state,armor);
  if(playerSkin()!==skin)throw Error('Unexpected outfit');
  const c=state.combat;
  const dir=e=>toward(e.x-player.x,e.y-player.y);
  const distance=e=>Math.abs(Math.hypot(e.x-player.x,(e.y-player.y)*2.31)-252);
  const spots=id==='ripper'||id==='megaPowerFist'||(fieldTest&&['spear','sharpenedSpear'].includes(id))?player.cell.near:cells;
  const target=spots.filter(e=>dir(e)===d&&e!==player.cell&&!window.traceChannel(player,e,'shot')).sort((a,b)=>distance(a)-distance(b))[0];
  if(!target)throw Error('Missing firing lane');
  Object.assign(player,{dir:d<3?1:-1,row:d<3?d-1:4-d});
  const opponent=standing?getNpcCombatant('keeper','processingGate'):c.foe;
  Object.assign(opponent,{cell:target,x:target.x,y:target.y,engaged:true,hp});
  if(standing){Object.assign(opponent,{moved:true,hostile:true,watch:false});syncNpcVisual(opponent)}
  const w=goods[id].weapon;
  state.profile.skills={...state.profile.skills,[w.skill]:125};
  state.bag[id]=1;state.active=0;
  await actorTakes.prepare(skin,id);
  if(body&&dossier){
   state.profile={...state.profile,sex:'female'};
   if(window.practiceIsolated||castMotion.current()!==body)throw Error('Incorrect campaign selection');
   await castMotion.prepare(body,id,true);
  }else if(body)await castMotion.select(body,id);
  await window.fieldMotion?.readyBlast?.();
  const start=Math.ceil((fieldTest?1.04:.8)*hz),stow=Math.ceil((fieldTest?3.1:2.16)*hz);
  const rules={id,d,hz,skin,mode,look,seed,where:[player.x,player.y,target.x,target.y],cues:[],delays:[],state:[],contact:[]};
  const out={rules,frames:[],flight:[],effects:[],burstCount:0};
  if(body)out.markers=[];
  r={n:0,hz,c,queue:[],flashes:new Set(),out,rules,start,stow,capture};
  const bag=startPack18();
  if(!equip(state,id,0)||handAction(state)!==id)throw Error('Hand');
  const mag=weaponState(id);
  r.mag=mag;mag.rounds=rounds||magazineCapacity18(w);mag.gunMode=mode;
  pack18=null;transition18(bag.ac,bag.armed,false);
  rules.inventory=[mag.rounds,gate18?.duration,mode18(id,opponent).name];
  now=4;previous=4000;
  if(gate18){gate18.elapsed=0;gate18.last=previous}
  renderSlot();renderScene16();
  window.nextArms=()=>{
   const {n,hz}=r;
   for(const cb of r.queue)if(cb.due===n)cb.fn(...cb.args);
   r.flight=r.effect=null;
   if(n===start){
    if(!startCombat(false,opponent))throw Error('Start');
    mag.gunMode=mode;
    if(standing)attackTarget(false,opponent);else attackTarget();
    if(mode===1)document.querySelector(standing?'[data-part="torso"]':'[data-part="tail"]').click();
    const a=c.action;
    if(!a||a.mode?.weapon!==id)throw Error('Dispatch '+a?.kind);
    rules.command=[n,a.kind,a.mode.name,a.mode.shots,a.wind,a.span,a.part,a.high,c.ap];
    previous=4000+n*1000/hz;
   }
   if(n===stow&&!w.throwOnly){
    if(c.action)throw Error('Late action');
    const bag=startPack18();unequip(state);pack18=null;transition18(bag.ac,bag.armed,false);
    if(gate18){previous=4000+n*1000/hz;gate18.last=previous;gate18.elapsed=0}
   }
   if(n&&n!==start&&n!==stow)paintAt(n,hz);
   else renderScene16();
   const a=c.action,mark=[a?.kind,c.ap,opponent.hp,mag.rounds,handAction(state),!!a?.contact,gate18?.duration];
   const label=JSON.stringify(mark);
   if(label!==r.mark){rules.state.push([n,...mark]);r.mark=label}
   if(!r.paint)throw Error('Missing draw');
   const [actor,row,pose,x,y,h]=r.paint;
   if(r.last!==pose){out.frames.push([n,row,pose,x,y,h,actor]);r.last=pose}
   if(r.flight)out.flight.push(r.flight);
   if(r.effect)out.effects.push(r.effect);
   out.burstCount=Math.max(out.burstCount,c.blasts?.length||0);
   if(w.throwOnly){
    const shot=c.blasts?.[0];
    const packet=shot&&[shot.x,shot.y,shot.r,shot.span,shot.fire];
    (rules.blast??=[]).push([n,packet,state.bag[id]||0]);
   }
   r.n++;
   return capture?captureArea((player.x+target.x)/2,(player.y+target.y)/2-63):null;
  };
  window.endArms=()=>{
   out.flashes=[...r.flashes];rules.end=[mag.rounds,opponent.hp,c.ap,handAction(state)];
   r=null;return JSON.parse(JSON.stringify(out));
  };
 };
}
module.exports={register};
if(require.main===module)field(async({page,still,args,save})=>{
 const {CAPTURE,ACTORS,DIRS,RATES,MODES,LOOK,ROLL,AMMO,IMPACT}=process.env;
 const capture=CAPTURE==='1',look=LOOK||'',list=[];
 const [id='vindicatorMinigun',prior]=args;
 const control=prior&&JSON.parse(fs.readFileSync(prior));
 await page.evaluate(register);
 for(const skin of (ACTORS||'Vault').split(','))for(const d of [...(DIRS||'1')].map(Number))
 for(const hz of (RATES||'25').split(',').map(Number))for(const mode of [...(MODES||(id==='vindicatorMinigun'?'03':'0'))].map(Number)){
  const name=skin+d+'-'+mode+'-'+hz;
  await page.evaluate(o=>loadArms(o),{skin,d,hz,id,mode,capture,look,seed:Number(ROLL||.08),rounds:Number(AMMO||0)});
  const frames=Math.ceil(hz*3.02);
  if(capture)for(let i=0;i<frames;i++)still(name,i,await page.evaluate(()=>nextArms()));
  else await page.evaluate(n=>{while(n-->0)nextArms()},frames);
  const row=await page.evaluate(()=>endArms());list.push(row);save('traces.json',list);
  const poses=row.frames.map(v=>v[2]);
  console.log(name,poses.length,row.flashes.length,row.flight.length,row.effects.length,row.rules.contact,row.rules.end);
 }
 for(const [j,row] of list.entries()){
  const {rules,frames,flashes}=row;
  const poses=frames.map(v=>v[2]);
  assert.equal(rules.contact.length,1);
  if(rules.blast){
   assert.deepEqual(rules.command.slice(1,3),['punch','Throw']);
   assert.deepEqual(rules.command.slice(4,6),[.32,.58]);
   assert.equal(rules.blast.at(-1).at(-1),0);
   assert.equal(rules.cues.filter(v=>v[1]==='explosion').length,id==='flare'?0:1);
   if(control){
    assert.deepEqual(poses.filter(v=>/^@free\/Throw:/.test(v)),
       Array.from({length:12},(_,i)=>'@free/Throw:'+i));
    if(id==='fragGrenade'&&IMPACT==='1'){
     assert.deepEqual([...new Set(row.effects.map(v=>v[4]))],[0,1,2,3,4,5,6,7]);
     for(const [n,t,x,y,i] of row.effects){
      assert.deepEqual([x,y],rules.blast[n][1].slice(0,2));
      assert.equal(i,Math.min(7,Math.floor((t+1e-7)*8/.52)));
     }
    }else assert.equal(row.effects.length,0);
   }
  }else if(id==='ripper'||id==='megaPowerFist'){
   assert.equal(rules.command[1],'punch');
   assert.equal(rules.command[2].includes('Thrust'),true);
   assert.equal(rules.inventory[0]-rules.end[0],Math.min(id==='ripper'?1:2,rules.inventory[0]));
  }else assert.equal(rules.command[3],rules.inventory[0]-rules.end[0]);
  if(!control)continue;
  assert.deepEqual(rules,control[j].rules);
  if(id==='ripper'){
   for(const name of ['Equip','Thrust','Unequip'])assert(poses.includes('@knife/'+name+':4'));
   assert(!poses.some(p=>String(p).includes('Slash')||String(p).includes('Throw')));
   const contact=frames.filter(v=>v[0]<=rules.contact[0][0]).at(-1);
   assert.equal(contact[2],'@knife/Thrust:4');
   assert.equal(contact[1],rules.d);
  }
  if(id==='vindicatorMinigun'){
   for(const name of ['Equip','Idle','Raise','Burst','Lower','Unequip']){
    assert(poses.some(p=>String(p).startsWith('@minigun/'+name+':')),name);
   }
   assert(frames.every(v=>!String(v[2]).startsWith('@minigun/')||v[1]===rules.d));
   const marks=[...new Set(flashes.map(x=>x.split(':').at(-1)))].map(Number);
   assert.deepEqual(marks,Array.from({length:Math.min(rules.command[3],6)},(_,i)=>2*i));
   assert.equal(Number(flashes[0].split('.')[0]),rules.contact[0][0]);
  }
  if(['m60','flamer','rocketLauncher'].includes(id)){
   const family=id==='rocketLauncher'?'rocketLauncher':'heavy';
   const act=id==='rocketLauncher'?'Launch':id==='flamer'?'Flame':rules.command[3]>1?'Burst':'Single';
   for(const name of ['Equip','Idle','Raise',act,'Lower','Unequip']){
    assert(poses.some(p=>String(p).startsWith('@'+family+'/'+name+':')),name);
   }
   assert(frames.every(v=>!String(v[2]).startsWith('@'+family+'/')||v[1]===rules.d));
   if(id==='m60'||id==='rocketLauncher'){
    assert.equal(Number(flashes[0].split('.')[0]),rules.contact[0][0]);
   }
  }
  if(id==='rocketLauncher'){
   // The original powered suit used the numbered sidearm fallback.
   // Its trajectory recorder had no registered launcher cells to report.
   if(rules.skin==='T51b'){
    assert.equal(control[j].flight.length,0);
    assert(control[j].frames.some(v=>v[2]===300));
    assert(row.flight.length>=4);
    const [first,t,life,x,y,u,v]=row.flight[0];
    assert.equal(first,rules.contact[0][0]);
    assert.equal(life,.26);
    assert(t>=0&&t<1/rules.hz);
    for(const p of row.flight)assert.deepEqual(p.slice(2),[life,x,y,u,v]);
   }else assert.deepEqual(row.flight,control[j].flight);
   assert.equal(row.burstCount,0);
   if(IMPACT==='1'){
    assert(row.effects.length>=4);
    const event=row.effects[0],packet=row.flight[0];
    assert.deepEqual(event.slice(2,4),packet.slice(-2));
    assert(event[1]>=0&&event[1]<1/rules.hz+.001);
   }
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
