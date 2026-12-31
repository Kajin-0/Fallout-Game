'use strict';
// Observe a party member's live inventory, combat ledger and actual draws.
// Film mode plays the full enemy queue. Grid mode starts on the friendly
// side of that queue in order to hold the six incoming directions fixed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out,ids='huntingRifle',dirs='1',rates='25',members='bex',gear='-']=process.argv.slice(2);
const capture=process.env.CAPTURE==='1',candidate=process.env.CANDIDATE==='1';

function setup(){
 const raf=window.requestAnimationFrame;
 window.requestAnimationFrame=f=>f===frame?0:raf.call(window,f);
 const play=audio.play.bind(audio),strike=resolveCompanionFire,draw=drawHumanCombatant;
 const display=castFrame,light=maleMotion.discharge;
 let inside=false,emitted=null;
 // Capture a real second draw of the registered page after the body.
 // This also observes the shorter Flamer plate chosen at close range.
 const image=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
  const a=window.partyAudit;
  if(inside&&a&&emitted&&this===ctx&&src.src?.includes('/takes/')&&
     (emitted.startsWith('@heavy/')||emitted.startsWith('@rocketLauncher/')||emitted.startsWith('@minigun/Burst:'))){
   a.log.lights.push([a.n,a.cp.skin,a.cp.dir,emitted,true,...args.slice(0,4)]);
  }
  return image.call(this,src,...args);
 };
 audio.play=(s,...args)=>{
  const a=window.partyAudit;
  if(a)a.log.cues.push([a.n,s]);
  return play(s,...args);
 };
 resolveCompanionFire=(t,...args)=>{
  const a=window.partyAudit;
  if(a&&a.cp===t)a.log.strikes.push([a.n,t.weapon,t.dir,!!args[1],args[2]]);
  return strike(t,...args);
 };
 drawHumanCombatant=(t,...args)=>{
  inside=t===window.partyAudit?.cp;emitted=null;
  try{return draw(t,...args)}finally{inside=false}
 };
 castFrame=(g,skin,d,k,...args)=>{
  const a=window.partyAudit;
  if(inside&&a&&g===ctx)a.pose=[skin,d,k,args[2],args[3]];
  const result=display(g,skin,d,k,...args);
  if(inside&&a&&g===ctx)emitted=String(k);
  return result;
 };
 maleMotion.discharge=(g,skin,d,k,h,r)=>{
  const a=window.partyAudit;
  if(inside&&a&&g===ctx)a.log.lights.push([a.n,skin,d,k,!!r?.contact,
    !!humanLayers[skin]?.lights[k]?.[d]]);
  return light(g,skin,d,k,h,r);
 };
 window.startParty=({id,d,hz,actor,armor,film,roll})=>{
  window.partyAudit=null;
  Math.random=()=>roll;
  restart();hide();setSize(148);
  const must=(x,msg)=>{if(!x)throw Error(msg+' '+[id,d,hz,actor,armor])};
  const c=state.combat,target=c.foe;
  const dry=id==='empty',melee=dry||!goods[id].weapon.capacity;
  const at=cells.find(t=>t.x===player.x+(melee&&!film?252:84)&&t.y===player.y);
  Object.assign(target,{x:at.x,y:at.y,cell:at,hp:1500,engaged:true});
  must(recruitCompanion2274(actor),'recruit');
  const cp=state.companion;
  if(armor!=='-'){
   state.bag[armor]=1;
   must(equipCompanionArmor2274(armor),'wear');
  }
  const equipped=dry?cp.weapon:id;
  if(!dry){
   state.bag[id]=(state.bag[id]||0)+1;
   must(equipCompanionWeapon2274(id)&&cp.weapon===id,'give');
  }
  const mag=companionWeaponState2274(cp,equipped),w=goods[equipped].weapon;
  if(dry){
   // Empty the issued magazine and its reserve. Leave the weapon
   // equipped. The game owns the switch and any subsequent strike.
   must(w.capacity>0,'issued weapon');
   mag.rounds=0;
   for(const k of w.ammo)delete cp.bag[k];
   must(companionAmmoCount2274(cp,equipped).total===0,'empty pack');
  }else if(magazineCapacity18(w)){mag.rounds=magazineCapacity18(w);mag.ammoType=w.ammo[0]}
  const selectable=cells.filter(k=>k!==at&&k!==player.cell&&!window.traceWall(k,target)&&
    toward(at.x-k.x,at.y-k.y)===d&&freeGround(k,cp));
  const rank=k=>Math.abs(Math.hypot(k.x-at.x,(k.y-at.y)*2.31)-(melee?84:205));
  const cell=selectable.sort((a,b)=>rank(a)-rank(b))[0];must(cell,'placement');
  Object.assign(cp,{cell,x:cell.x,y:cell.y,dir:d,movingPose:0});
  followSteps.delete(cp);
  must(startCombat(false,target)&&c.turn==='player','start');
  const log={id,actor,armor,skin:cp.skin,d,hz,film,poses:[],states:[],cues:[],strikes:[],lights:[],initial:mag.rounds};
  window.partyAudit={cp,mag,c,log,n:0,pose:null,film};
  previous=10000;now=10;
  endTurn();
  if(!film)finishAllies();
  renderScene16();
  const r=ctx.canvas.getBoundingClientRect();
  return [r.x+cp.x*r.width/ctx.canvas.width,r.y+cp.y*r.height/ctx.canvas.height];
 };
 window.partyStep=()=>{
  const a=window.partyAudit,{cp,log,c,mag,n,film}=a;
  a.pose=null;
  if(film){
   if(n)frame(10000+n*1000/log.hz);
   if(!a.pose)renderScene16();
  }else{
   if(n){now=10+n/log.hz;battleTick(1/log.hz)}
   drawHumanCombatant(cp,cp.x,cp.y,armorSize*cp.scale);
  }
  if(!a.pose)throw Error('No companion raster '+[n,cp.skin,cp.x,cp.y]);
  log.states.push([n,c.turn,c.ap,c.enemyAP,c.attacks,c.action?.kind,c.action?.t,c.action?.contact,
    cp.weapon,mag.rounds,cp.x,cp.y,cp.dir,cp.hp,cp.movingPose,cp.attackPose,c.foe.hp,state.hp,state.xp,c.round,c.guard]);
  log.poses.push(a.pose);
  a.n++;
  return log.strikes.length&&n>log.strikes[0][0]+log.hz*1.25&&c.turn==="player";
 };
 window.finishParty=()=>{
  const a=window.partyAudit;
  a.log.left=a.mag.rounds;window.partyAudit=null;
  return a.log;
 };
}

async function main(){
 fs.mkdirSync(out,{recursive:true});
 const report={external:[],errors:[],rows:[],capture,candidate};
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1536,height:896}});
  p.on('pageerror',e=>report.errors.push(e.message));
  await p.route(/^https?:/,r=>{report.external.push(new URL(r.request().url()).origin);return r.abort()});
  await p.goto(pathToFileURL(file).href,{timeout:120000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  await p.evaluate(setup);
  // A frame queued during boot can still advance a newly placed
  // encounter once. Drain it before starting the controlled clock.
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  for(const actor of members.split(','))for(const armor of gear.split(','))for(const id of ids.split(','))
  for(const d of [...dirs].map(Number))for(const hz of rates.split(',').map(Number)){
   if(!capture&&['m60','flamer','rocketLauncher','ripper','vindicatorMinigun'].includes(id)){
    await p.evaluate(({actor,armor,id})=>{
     const skin=armor==='-'?COMPANION_ROSTER_2274[actor].skin:goods[armor].skin;
     return window.actorTakes?.prepare(skin,id);
    },{actor,armor,id});
   }
   const [px,py]=await p.evaluate(r=>startParty(r),{id,d,hz,actor,armor,film:capture,roll:Number(process.env.ROLL||.33)});
   const clip={x:Math.max(0,Math.min(896,Math.round(px-272))),y:Math.max(0,Math.min(476,Math.round(py-288))),width:640,height:420};
   if(capture){
    assert(!report.rows.length&&hz===25);
    for(let n=0;n<220;n++){
     const done=await p.evaluate(()=>partyStep());
     await p.screenshot({path:path.join(out,'f'+String(n).padStart(3,'0')+'.png'),clip});
     if(done)break;
    }
   }else await p.evaluate(hz=>{for(let k=0;k<3*hz;k++)if(partyStep())break},hz);
   const row=await p.evaluate(()=>finishParty());
   report.rows.push(row);
   const poses=[...new Set(row.poses.map(p=>p[2]))];
   console.log(actor,armor,id,d,hz,row.strikes,poses.join(' '),row.initial-row.left,row.lights.length);
   assert.equal(row.strikes.length,1);
   const [k,w,dir,,shots]=row.strikes[0];
   assert.equal(row.left,row.initial-(id==='ripper'?1:id==='megaPowerFist'?2:shots));assert.equal(w,id==='empty'?null:id);assert.equal(dir,d);
   if(id==='empty'){
    assert.equal(shots,0);assert.equal(row.initial,0);assert.equal(row.lights.length,0);
    assert(row.cues.some(([step,cue])=>step===k&&cue==='punch'));
    assert(row.states.some(v=>v[1]==='player'));
    if(candidate&&['Jacket','Metal','Combat','Leather'].includes(row.skin)){
     const keys=row.poses.slice(k).map(r=>r[2]);
     assert.equal(keys[0],113);
     assert.deepEqual([...new Set(keys)],[113,114,115,116,117,0]);
    }
    continue;
   }
   assert(row.states.some(v=>v[1]==='player'));
   if(candidate&&['Jacket','Metal','Combat','Leather'].includes(row.skin)){
    if(['spear','sharpenedSpear','ripper'].includes(id)){
     const blade=id==='ripper',contact=row.poses[k][2];
     assert.equal(shots,0);assert.equal(row.lights.length,0);
     if(blade)assert.equal(contact,'@knife/Thrust:4');
     else assert.match(contact,/^spear\/(Thrust|Low|Near):3$/);
     const first=blade?4:3,strip=contact.split(':')[0]+':';
     const cells=[...new Set(row.poses.slice(k).map(r=>r[2]).filter(p=>String(p).startsWith(strip)))];
     assert.deepEqual(cells.slice(0,6),Array.from({length:6},(_,i)=>strip+(i+first)));
     assert.equal(row.poses.at(-1)[2],blade?'@knife/Thrust:0':'spear/Ready:0');
     continue;
    }
    if(id==='vindicatorMinigun'){
     const strip='@minigun/Burst:';
     assert.equal(shots,5);
     assert.equal(row.poses[k][2],strip+'0');
     const flashes=[...new Set(row.lights.map(v=>v[3]))];
     assert.deepEqual(flashes,[0,2,4,6,8].map(i=>strip+i));
     assert.equal(row.poses.at(-1)[2],'@minigun/Idle:0');
     if(hz>=60){
      assert.deepEqual(poses.filter(v=>String(v).startsWith(strip)),
        Array.from({length:10},(_,i)=>strip+i));
      assert.deepEqual(poses.filter(v=>String(v).startsWith('@minigun/Lower:')),
        [0,1,2,3].map(i=>'@minigun/Lower:'+i));
     }
     continue;
    }
    if(['m60','flamer','rocketLauncher'].includes(id)){
     const contact={m60:'@heavy/Burst:0',flamer:'@heavy/Flame:0',rocketLauncher:'@rocketLauncher/Launch:1'}[id];
     assert.equal(row.poses[k][2],contact);
     assert(row.lights.length&&row.lights[0][0]===k&&row.lights[0][3]===contact);
     const pulses=[...new Set(row.lights.map(v=>v[3]))];
     const strip=contact.split(':')[0];
     const indices=({m60:[0,2,4],flamer:[0,1,2],rocketLauncher:[1,2,3,4,5]})[id];
     assert.deepEqual(pulses,indices.map(i=>strip+':'+i));
     const count={m60:7,flamer:4,rocketLauncher:6}[id];
     const cells=poses.filter(t=>String(t).startsWith(strip+':'));
     assert.deepEqual(cells,Array.from({length:count},(_,i)=>strip+':'+(i+(id==='rocketLauncher'?1:0))));
     if(hz>=60)assert.equal(poses.filter(t=>String(t).includes('/Lower:')).length,6);
     const idle=id==='rocketLauncher'?'@rocketLauncher/Idle:0':'@heavy/Idle:0';
     assert.equal(row.poses.at(-1)[2],idle);
     assert(poses.some(k=>String(k).includes('/Lower:')));
     continue;
    }
    const f=['pistol','plasmaPistol','pistol223'].includes(id)?'pistol/High:3':
     id==='smg10'?'smg10/Fire:1':'huntingRifle/Fire:0';
    assert.equal(row.poses[k][2],f);
    assert(poses.length>=4&&poses.every(t=>!String(t).startsWith('@')));
   }
  }
  if(candidate&&!capture){
   report.stops=await p.evaluate(()=>{
    const outcomes=[];
    for(const [key,v] of Object.entries({movingPose:1,dead:true,downed:true,prone:true,ko:1,weapon:'pistol'})){
     startParty({id:'huntingRifle',d:1,hz:25,actor:'bex',armor:'-',film:false,roll:.33});
     const {cp,mag,log}=window.partyAudit;
     if(!partyShot(cp))throw Error('Missing recoil');
     const before=cp[key],rounds=mag.rounds;
     cp[key]=v;
     if(partyShot(cp))throw Error('Lingering volley on '+key);
     battleTick(.04);cp[key]=before;
     if(partyShot(cp)||rounds!==mag.rounds||log.strikes.length!==1)throw Error('Replayed '+key);
     finishParty();outcomes.push(key);
    }
    return outcomes;
   });
  }
  assert.deepEqual(report.external,[]);assert.deepEqual(report.errors,[]);
  report.complete=true;
 }finally{
  fs.writeFileSync(path.join(out,'party.json'),JSON.stringify(report));
  await b.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
