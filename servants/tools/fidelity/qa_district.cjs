'use strict';
// Restore an isolated district at the encounter. The native enemy queue
// chooses each attack, wind, contact, guard, damage and recovery.
// The optional grid fixture changes the opening cell and outfit only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out,route='pit',dirs='-',rates='25',actors='-']=process.argv.slice(2);
const capture=process.env.CAPTURE==='1',candidate=process.env.CANDIDATE==='1';
const seed=Number(process.env.ROLL||({claw:.46,armedEvade:.94,evade:.94,kill:.1,bruise:.3,topple:.08,floor:.08}[route]??.18));
const gunner=process.env.GUNNER||'redGambler';
const drawn=process.env.DRAWN==='1',kick=process.env.KICK==='1';
const opposite=process.env.REAR==='1';
const report={route,seed,capture,candidate,gunner,opposite,rows:[],errors:[],external:[]};
function setup(){
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn===frame?0:raf(fn);
 const paint=drawHumanCombatant,raster=castFrame,sound=audio.play.bind(audio);
 const hit=makeImpact,blit=combatPages.blit,energy=drawEnergyShot2274;
 drawEnergyShot2274=(...args)=>{
  const r=window.district;
  if(r&&r.c.action?.attacker===r.t)r.out.beams.push([r.n,...args]);
  return energy(...args);
 };
 let inside=false;
 const cells=new Map();
 for(const [name,rows] of Object.entries(adultFrames31))rows.forEach((r,j)=>{
  r.forEach(([x,y],i)=>cells.set(x+','+y,[name,j,i]));
 });
 drawHumanCombatant=(t,...args)=>{
  inside=t===window.district?.t;
  try{return paint(t,...args)}finally{inside=false}
 };
 const nativeDraw=maleMotion.draw;
 maleMotion.draw=(g,skin,row,pose,...args)=>{
  const r=window.district;
  // Inspect the actual raster after appearance has chosen its donor.
  // Non-canvas targets are also used by A-D appearances.
  if(inside&&r.paint&&skin===r.t.skin&&(g===ctx||!g.canvas))r.source=pose;
  return nativeDraw(g,skin,row,pose,...args);
 };
 castFrame=(g,skin,row,pose,x,y,h,id)=>{
  const r=window.district;
  if(r&&g===ctx&&skin===r.t.skin&&(inside||x===r.t.x&&y===r.t.y)){
   const m=g.getTransform();
   r.paint=[pose,row,m.e+m.a*x+m.c*y,m.f+m.b*x+m.d*y,h,id||''];
   if(inside&&typeof pose==='string'){
    const [name,i]=pose.replace(/^@/,'').split(':');
    const mark=humanFrames[skin]?.[name]?.[i]?.[row];
    if(mark&&mark.length>8){
     r.out.marks.push([r.n,r.paint[2]+mark[7]*h/232.5,r.paint[3]+mark[8]*h/232.5]);
    }
    r.light=humanLayers[skin]?.lights?.[name+':'+i]?.[row];
   }
  }
  return raster(g,skin,row,pose,x,y,h,id);
 };
 combatPages.blit=(g,img,u,v,...args)=>{
  const r=window.district;
  if(inside&&g===ctx&&r.light&&u===r.light[1]&&v===r.light[2]){
   r.out.lights.push([r.n,u,v]);
  }
  if(inside&&g===ctx&&img===art.rad){
   const [name,row,i]=cells.get(u+','+v)||[],m=g.getTransform();
   if(!name)throw Error('Unregistered creature frame');
   window.district.paint=[name+'/'+i,row,m.e,m.f,m.a,m.d];
  }
  return blit(g,img,u,v,...args);
 };
 audio.play=(key,...args)=>{
  const r=window.district;
  if(r)r.out.cues.push([r.n,key]);
  return sound(key,...args);
 };
 makeImpact=a=>{
  const r=window.district,timeout=window.setTimeout;
  if(r)window.setTimeout=(fn,ms,...args)=>{
   const due=r.n+Math.ceil(ms*r.hz/1000);
   r.out.delays.push([r.n,ms,due]);
   r.queue.push({due,fn,args,ms});
   return -r.out.delays.length;
  };
  let ok;
  try{ok=hit(a)}finally{window.setTimeout=timeout}
  if(r)r.out.impacts.push([r.n,a.kind,a.t,a.wind,a.attacker?.id,a.radSting,a.result?.hit,
    a.result?.damage,a.result?.critical,state.hp,r.t.hp]);
  return ok;
 };
 window.startDistrict=({route,seed,d,hz,actor,capture,gunner,drawn,kick,opposite})=>{
  window.district=null;
  restart();hide();setSize(148);state.clockMin=1330;
  const pit=route==='pit',gun=route==='floor'||route==='gun'||route==='target'||route==='armedEvade',id=gun?gunner:pit?'pitPromoter':'cisternScorp1';
  const [zone,z]=Object.entries(SERVANTS_ZONES).find(([,v])=>v.zoneActors?.some(n=>n.id===id));
  const src=z.zoneActors.find(t=>t.id===id);
  // Meet each optional actor's actual story condition in the restored fixture.
  if(id==='dornBounty')state.story.joraFreed=true;
  if(id==='inspectorKrell')state.story.heat=4;
  const start=gun?[src.x-185,src.y+28]:pit?[1060,737]:[650,495];
  travelToZone(zone,start,true);hide();renderScene16();
  if(ACTIVE_ZONE_ID!==zone)throw Error('District not loaded');
  const t=getNpcCombatant(id,zone),c=state.combat;
  if(!t)throw Error('Actor absent at start '+id);
  if(actor!=='-'){
   const [skin,weapon]=actor.split(':');
   t.skin=src.skin=skin;
   if(weapon){
    if(!gun||!maleMotion.authored(weapon))throw Error('Unregistered firearm');
    t.weapon=t._roundsFor=weapon;
    t.rounds=goods[weapon].weapon.capacity;
   }
  }
  if(d!==null){
   const here=activeGrid().filter(c=>c.near.length===6)
    .sort((a,b)=>dist(a.x-t.x,a.y-t.y)-dist(b.x-t.x,b.y-t.y))
    .find(c=>c.near.every(n=>!window.traceChannel(c,n,'interact')));
   if(!here)throw Error('No open combat ring');
   const from=here.near.find(n=>toward(n.x-here.x,n.y-here.y)===(opposite?(d+3)%6:d));
   if(!from)throw Error('No adjacent cell '+d);
   Object.assign(t,{moved:true,x:here.x,y:here.y,cell:here,dir:d});
   syncNpcVisual(t);
   Object.assign(player,{x:from.x,y:from.y,cell:from});
  }
  const empty=t.skin==='Peasant'&&!t.weapon&&['target','armedEvade','floor'].includes(route);
  if(gun?!t.weapon&&!empty:!isInMeleeReach(t)||t.weapon)throw Error('Wrong starting pair');
  const outgoing=['armedEvade','target','bruise','evade','kill','topple','floor'].includes(route);
  if(outgoing){
   unequip(state);state.active=0;
   if(route==='armedEvade'&&kick){
    state.active=1;unequip(state);
    if(handAction(state)!=='kick')throw Error('Kick slot');
   }
   if(route==='target'){
    state.bag.pistol=1;
    if(!equip(state,'pistol',0))throw Error('No pistol');
    weaponState('pistol').rounds=goods.pistol.weapon.capacity;
   }
   if(route==='kill')t.hp=1;
   if(['topple','floor'].includes(route)){
    state.profile.level=9;state.profile.unarmed=100;
    state.profile.skills={...state.profile.skills,unarmed:100};
   }
   renderSlot();
  }
  t.hostile=true;t.watch=false;Math.random=()=>seed;
  const out={zone,id,d,hz,skin:t.skin,x:t.x,y:t.y,px:player.x,py:player.y,
    weapon:t.weapon,rounds:t.rounds,style:t.appearance,scale:t.scale,
    impacts:[],cues:[],delays:[],states:[],motion:[],poses:[],sources:[],beams:[],marks:[],lights:[]};
  window.district={t,c,n:0,hz,out,capture,queue:[],route};
  if(!startCombat(false,t)||c.turn!=='player')throw Error('No player turn');
  if(drawn&&['armedEvade','target'].includes(route)){
   const count=Math.ceil(.48*hz);
   for(let n=0;n<count;n++)battleTick(1/hz);
   out.drawTicks=count;
  }
  if(outgoing){out.attack=currentMode(['target','armedEvade'].includes(route)?handAction(state):'punch',t).name;attackTarget(false,t)}
  else endTurn();
  renderScene16();
  const rect=ctx.canvas.getBoundingClientRect();
  previous=4000;
  const mid=(player.x+t.x)/2;
  return {x:Math.max(0,Math.min(896,Math.round(rect.x+mid*rect.width/ctx.canvas.width-320))),
   y:Math.max(0,Math.min(476,Math.round(rect.y+t.y*rect.height/ctx.canvas.height-266))),width:640,height:420};
 };
 window.stepDistrict=()=>{
  const r=window.district,{t,c,n,hz,out}=r;
  r.queue.sort((a,b)=>a.ms-b.ms);
  for(const cb of r.queue)if(cb.due===n)cb.fn(...cb.args);
  r.queue=r.queue.filter(cb=>cb.due>n);
  if(['topple','floor'].includes(r.route)&&n>hz*.8&&!r.ended&&c.turn==='player'&&!c.action){
   r.ended=true;out.passed=n;endTurn();
  }
  r.paint=null;r.light=null;r.source=null;
  if(r.capture){
   if(n){
    previous=4000+(n-1)*1000/hz;
    frame(4000+n*1000/hz);
   }else renderScene16();
  }else{
   if(n)battleTick(1/hz);
   drawHumanCombatant(t,t.x,t.y,armorSize*t.scale);
  }
  const a=c.action;
  if(!r.paint)throw Error('Missing district actor at '+n+' '+a?.kind);
  out.poses.push(r.paint);out.sources.push(r.source);
  if(r.paint[0]!==r.last){
   out.motion.push([n,...r.paint.slice(0,2)]);
   r.last=r.paint[0];
  }
  out.states.push([n,c.turn,c.ap,c.enemyAP,c.attacks,a?.kind,a?.t,a?.contact,a?.radSting,
   a?.pending?.hit,t.hp,t.dead,t.hitT,t.fallT,t.x,t.y,t.dir,t.attackPose,state.hp,state.poison,
   player.x,player.y,player.row,player.dir,a?.reaction,c.guard,state.xp,state.bag?.caps,!!t.prone,t.downDir,t.faceDown,t.ko||0]);
  r.n++;
 };
 window.finishDistrict=()=>{
  const o=window.district.out;
  if(window.district.route==='target')o.magazine=weaponState('pistol').rounds;
  o.left=window.district.t.rounds;
  window.district=null;
  return o;
 };
}
async function main(){
 assert(['pit','claw','sting','evade','bruise','kill','gun','topple','target','armedEvade','floor'].includes(route));
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 try{
  const online=file.startsWith('http'),url=online?file:pathToFileURL(file).href,root=new URL(url);
  if(online&&!['localhost','127.0.0.1','[::1]'].includes(root.hostname))throw Error('Use loopback');
  const p=await browser.newPage({offline:!online,viewport:{width:1536,height:896}});
  p.on('pageerror',e=>report.errors.push(e.message.slice(0,180)));
  await p.route(/^https?:/,r=>{
   if(online&&new URL(r.request().url()).origin===root.origin)return r.continue();
   report.external.push(new URL(r.request().url()).origin);return r.abort();
  });
  await p.goto(url,{timeout:120000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  await p.evaluate(setup);
  if(process.env.UNAVAILABLE){
   assert(candidate&&['target','armedEvade'].includes(route));
   await p.evaluate(()=>{
    const fetchPlate=loadImage;
    window.denied=0;
    loadImage=(name,...args)=>{
     if(name.startsWith('Registered ')&&name.endsWith('/React')){
      window.denied++;
      return Promise.reject(Error('Fixture missing reaction page'));
     }
     return fetchPlate(name,...args);
    };
   });
  }
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  for(const actor of actors.split(','))for(const ch of dirs)for(const hz of rates.split(',').map(Number)){
   const d=ch==='-'?null:Number(ch);
   const box=await p.evaluate(q=>startDistrict(q),{route,seed,d,hz,actor,capture,gunner,drawn,kick,opposite});
   if(['target','armedEvade'].includes(route)&&candidate&&process.env.WARM)await p.evaluate(async()=>{
    const t=window.district.t;
    await window.actorTakes?.prepare(t.skin,t.weapon||'free');
   });
   const n=Math.ceil(hz*(route==='floor'?3.48:route==='topple'?3.12:['pit','claw','sting'].includes(route)?2.8:1.6));
   if(capture){
    assert.equal(report.rows.length,0);
    for(let i=0;i<n;i++){
     await p.evaluate(()=>stepDistrict());
     await p.screenshot({clip:box,path:path.join(out,'f'+String(i).padStart(3,'0')+'.png')});
    }
   }else await p.evaluate(n=>{for(let i=0;i<n;i++)stepDistrict()},n);
   const r=await p.evaluate(()=>finishDistrict());
   report.rows.push(r);
   console.log(r.skin,d,hz,JSON.stringify(r.impacts),r.motion.map(x=>x[1]).join(' '));
   if(process.env.PROBE)continue;
   const civilian=r.skin==='Peasant'&&(!r.weapon||r.weapon==='huntingRifle');
   const plated=r.skin==='T51b'&&['laserRifle','combatShotgun','huntingRifle'].includes(r.weapon);
   if(route==='floor'){
    const [j,kind,time,wind,,,hit,,critical,,hp]=r.impacts[0];
    assert.equal(kind,'punch');assert(hit&&critical&&hp>0);assert.equal(r.attack,'Haymaker');
    assert.equal(time,wind);assert.equal(time,.3);
    const [,down,front,ko]=r.states[j].slice(28);
    assert(r.states[j][28]&&!ko);
    if(d!==null){assert.equal(down,d);assert.equal(front,opposite)}
    const strip=front?'Forward':'Back',hold=front?'Prone':'Supine',rise=front?'RiseChest':'RiseBack';
    const poses=name=>r.motion.filter(v=>String(v[1]).startsWith('body/'+name+':'));
    const keys=(name,n)=>Array.from({length:n},(_,i)=>'body/'+name+':'+i);
    const fall=poses(strip);
    assert.deepEqual(fall.map(v=>v[1]),candidate?keys(strip,front?6:10):[]);
    if(candidate)assert.equal(fall[0][0],j);
    for(const [tick,key,row] of fall){
     assert.equal(row,down);assert.equal(r.sources[tick],key);assert.equal(r.states[tick][5],'punch');
    }
    assert.equal(poses(hold).length,1);
    const end=r.states.find(s=>s[0]>=j&&s[5]!=='punch')[0],ground=poses(hold)[0][0];
    assert(ground<=end);
    if(!candidate)assert.equal(ground,j);
    else assert(ground>fall.at(-1)[0]);
    assert.deepEqual(poses(rise).map(v=>v[1]),keys(rise,front?11:17));
    assert(!r.states.at(-1)[28]);assert.equal(r.states.find(s=>s[5]==='npcStand')[3],6);
   }else if(route==='topple'){
    const [j,kind,,,,,hit,,critical,,hp]=r.impacts[0];
    assert.equal(kind,'punch');assert(hit&&critical&&hp>0);assert.equal(r.attack,'Haymaker');
    const rising=r.states.filter(s=>s[5]==='npcStand');
    assert(rising.length&&rising[0][3]===6);
    assert(r.states[j][28]&&!r.states.at(-1)[28]);
    if(candidate){
     assert(r.poses.slice(j,r.passed).some(v=>v[0]==='back/0'));
     assert.equal(r.poses[rising[0][0]][0],'back/0');
     assert.equal(r.poses[rising.at(-1)[0]+1][0],'hit/5');
     const rear=[0,5].includes(r.states[j][29]);
     if(rear)assert(r.motion.some(v=>v[1]==='fall/7'));
    }
   }else if(route==='armedEvade'){
    assert.equal(r.impacts.length,1);
    const [j,kind,t,wind,,,hit,damage,,,hp]=r.impacts[0];
    assert.equal(kind,kick?'kick':'punch');assert(!hit&&hp>0&&!damage);
    assert(t>=wind&&t-wind<1/hz+1e-6);
    assert.equal(r.rounds,r.left);
    const frames=r.motion.filter(x=>String(x[1]).includes('/Dodge:'));
    if(!candidate||process.env.UNAVAILABLE||!civilian&&!plated&&!['Vault','Jacket','Leather','Metal','Combat'].includes(r.skin)){
     assert.equal(frames.length,0);
     continue;
    }
    const family=!r.weapon?'free':['pistol','pistol223','plasmaPistol'].includes(r.weapon)?'pistol':
      r.weapon==='smg10'?'smg10':'huntingRifle';
    assert.deepEqual(frames.map(f=>f[1]),Array.from({length:family==='free'?7:family==='huntingRifle'?8:9},(_,i)=>'@'+family+'/Dodge:'+i));
    assert(frames[0][0]<j&&frames.at(-1)[0]>j);
    for(const [n,pose] of frames){
     assert.equal(r.states[n][9],false);
     assert.equal(r.sources[n],pose);
     assert.deepEqual(r.poses[n].slice(2),r.poses[j].slice(2));
    }
   }else if(route==='target'){
    assert.equal(r.impacts.length,1);
    const [j,kind,t,wind,,,hit,,,,hp]=r.impacts[0];
    assert.equal(kind,'pistol');assert(hit&&hp>0);
    assert(t>=wind&&t-wind<1/hz+1e-6);
    assert.equal(r.rounds,r.left);
    if(!candidate)continue;
    const prior=r.skin==='Combat';
    const supported=civilian||plated||['Vault','Jacket','Leather','Metal'].includes(r.skin);
    const family=!r.weapon?'free':['pistol','pistol223','plasmaPistol'].includes(r.weapon)?'pistol':
      r.weapon==='smg10'?'smg10':'huntingRifle';
    const frames=r.motion.filter(x=>String(x[1]).includes('/React:'));
    if(prior||!supported||process.env.UNAVAILABLE){
     assert(!frames.some(x=>x[1][0]==='@'));
     continue;
    }
    const start=Number(frames[0]?.[1].split(':')[1]);
    const count=civilian||r.skin==='Vault'?6:2;
    assert(start===0||start===count);
    if(d!==null){
     // A noncombatant may have already faced the reserved escape hex.
     const delta=Math.abs((opposite?(d+3)%6:d)-r.states[j][16]);
     assert.equal(start,civilian&&!r.weapon?(delta>=2&&delta<=4?6:0):opposite?count:0);
    }
    const order=count===6?[0,1,2,3,4,5]:[0,1,0];
    assert.equal(frames[0][0],j);
    assert.deepEqual(frames.map(f=>f[1]),order.map(i=>'@'+family+'/React:'+(start+i)));
    for(const [n,pose] of frames){
     assert(r.states[n][12]>0);assert.equal(r.sources[n],pose);
     assert.deepEqual(r.poses[n].slice(2),r.poses[j-1].slice(2));
    }
   }else if(route==='gun'){
    assert.equal(r.impacts.length,1);
    const [j,kind,t,wind,id]=r.impacts[0];
    assert.equal(id,gunner);assert.equal(kind,'npcShoot');assert.equal(wind,.32);
    assert(t>=wind&&t-wind<1/hz+1e-6);
    assert.equal(r.rounds-r.left,r.weapon==='smg10'?3:1);
    if(d!==null)assert.equal(r.states[j][16],d);
    if(!candidate)continue;
    const family=['pistol','pistol223','plasmaPistol'].includes(r.weapon)?'pistol':
      r.weapon==='smg10'?'smg10':'huntingRifle';
    const at=family==='pistol'?'High:3':family==='smg10'?'Fire:1':'Fire:0';
    // Vault's replacement pages require the registered appearance
    // stencil alias even in district draws. Assert the exact source.
    const bank=(r.skin==='Vault'&&family==='huntingRifle'?'@':'')+family+'/';
    assert.equal(r.poses[j][0],family+'/'+at);
    assert.equal(r.sources[j],bank+at);
    const poses=r.motion.map(x=>x[1]);
    assert(poses.length>=10&&poses.includes(family+'/Idle:0'));
    assert(poses.every(s=>typeof s==='string'&&s.startsWith(family+'/')));
    for(let i=0;i<r.sources.length;i++){
     assert.equal(r.sources[i],bank+r.poses[i][0].slice(family.length+1));
    }
    const energy=['laserRifle','plasmaPistol'].includes(r.weapon);
    if(!energy)assert(r.lights.length>0&&r.lights[0][0]===j,'Missing discharge at contact');
    if(energy){
     assert(!r.lights.length);
     if(capture){
      assert(r.beams.length>0);
      const [n,x,y]=r.marks.find(([n])=>n===j);
      assert.equal(r.beams[0][0],n);
      assert(r.beams.every(([,px,py])=>Math.hypot(px-x,py-y)<.01));
     }
    }
   }else if(['pit','claw','sting'].includes(route)){
    assert.equal(r.impacts.length,2);
    for(const [j,kind,t,wind,id,sting] of r.impacts){
     assert.equal(kind,'npcPunch');assert.equal(id,r.id);assert.equal(sting,route==='sting');
     assert(t>=wind&&t-wind<1/hz+1e-6&&wind===.26);
     if(d!==null)assert.equal(r.states[j][16],d);
     const cell=route==='pit'?113:route==='claw'&&candidate?'dodge/4':'strike/3';
     assert.equal(r.poses[j][0],cell);
    }
   }else{
    assert.equal(r.impacts.length,1);
    const [,kind,,,,,hit,,,,hp]=r.impacts[0];
    assert.equal(kind,'punch');assert.equal(hit,route!=='evade');
    if(d!==null)assert.equal(r.states[r.impacts[0][0]][16],d);
    assert.equal(hp===0,route==='kill');
   }
  }
  assert.deepEqual(report.errors.concat(report.external),[]);
  if(process.env.UNAVAILABLE){
   report.denied=await p.evaluate(()=>window.denied);
   assert(report.denied>0);
  }
  report.complete=true;
 }finally{
  fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(report));
  await browser.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
