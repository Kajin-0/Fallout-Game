'use strict';
// Observe an aggressive companion taking an enemy shot, then answering on
// the actual party handoff. The established resolver owns both hit rolls.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out,dirs='1',rates='25',cases='redGambler:-:huntingRifle:front']=process.argv.slice(2);
const capture=process.env.CAPTURE==='1',warm=process.env.WARM==='1';
const report={capture,warm,rows:[],errors:[],external:[]};
function setup(){
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=cb=>cb===frame?0:raf(cb);
 const draw=drawHumanCombatant,raster=castFrame,play=audio.play.bind(audio);
 const flash=maleMotion.discharge,blit=combatPages.blit;
 const cityTiles=new Map();
 for(const [skin,bank] of Object.entries(cityFrames)){
  const tiles=new Map();
  for(const [action,clip] of Object.entries(bank)){
   clip.forEach((seq,i)=>seq.forEach(([[u,v]],d)=>tiles.set(u+','+v,[action+'/'+i,d])));
  }
  cityTiles.set(cityCast.page(skin),[skin,tiles]);
 }
 const cells=new Map();
 for(const [name,rows] of Object.entries(adultFrames31))rows.forEach((r,d)=>{
  r.forEach(([x,y],i)=>cells.set(x+','+y,[name,d,i]));
 });
 combatPages.blit=(g,img,x,y,...args)=>{
  if(g===ctx&&inside===0&&img===art.rad){
   const [name,d,i]=cells.get(x+','+y),m=g.getTransform();
   window.exchange.painted[0]=[name+'/'+i,'Radscorpion',d,m.e,m.f,m.a,m.d];
  }
  if(g===ctx&&inside===0&&cityTiles.has(img)){
   const [skin,tiles]=cityTiles.get(img);
   const entry=tiles.get(x+','+y);
   if(entry){
    const m=g.getTransform(),e=window.exchange.enemy;
    window.exchange.painted[0]=[entry[0],skin,entry[1],e.x,e.y,m.a,m.d];
   }
  }
  return blit(g,img,x,y,...args);
 };
 maleMotion.discharge=(g,skin,row,pose,h,action)=>{
  const r=window.exchange;
  if(r&&g===ctx&&inside!==-1&&action?.contact&&maleMotion.emit(action)<.08&&
    !goods[action.weapon]?.weapon?.energy&&humanLayers[skin]?.lights[pose]?.[row]){
   r.log.flashes.push([r.tick,inside,pose,row]);
  }
  return flash(g,skin,row,pose,h,action);
 };
 let inside=-1;
 drawHumanCombatant=(t,...args)=>{
  const audit=window.exchange;
  inside=!audit?-1:t===audit.enemy?0:t===audit.cp?1:-1;
  try{return draw(t,...args)}finally{inside=-1}
 };
 castFrame=(g,skin,dir,pose,x,y,h,look)=>{
  // A resting district resident can bypass drawHumanCombatant. Capture
  // that direct world raster too, excluding stencil and offscreen draws.
  const r=window.exchange;
  if(r&&g===ctx){
   const i=inside!==-1?inside:skin===r.enemy.skin&&x===r.enemy.x&&y===r.enemy.y?0:-1;
   const m=g.getTransform();
   if(i!==-1)r.painted[i]=[pose,skin,dir,m.e+x*m.a+y*m.c,m.f+x*m.b+y*m.d,h,look||''];
  }
  return raster(g,skin,dir,pose,x,y,h,look);
 };
 audio.play=(cue,...p)=>{
  const a=window.exchange;
  if(a)a.log.cues.push([a.tick,cue]);
  return play(cue,...p);
 };
 const act=nextAction;
 nextAction=(kind,span,extra)=>{
  const r=window.exchange;
  if(r)r.log.actions.push([r.tick,kind,span,extra?.attacker?.id,r.cp.hp,r.enemy.hp,r.c.enemyAP]);
  return act(kind,span,extra);
 };
 window.beginExchange=async({spec,d,hz,roll,capture,warm})=>{
  window.exchange=null;
  const [id,wearId,weapon,side,who='bex']=spec.split(':');
  restart();hide();setSize(148);state.clockMin=1330;
  const [zone,z]=Object.entries(SERVANTS_ZONES).find(([,v])=>v.zoneActors?.some(n=>n.id===id));
  const src=z.zoneActors.find(t=>t.id===id);
  if(id==='dornBounty')state.story.joraFreed=true;
  const check=(v,m)=>{if(!v)throw Error(m+' '+[spec,d,hz])};
  travelToZone(zone,[src.x-186,src.y+30],true);hide();renderScene16();
  const enemy=getNpcCombatant(id,zone),c=state.combat;
  check(enemy&&ACTIVE_ZONE_ID===zone,'missing actor');
  check(recruitCompanion2274(who),'party');
  const cp=state.companion;
  if(wearId!=='-'){
   state.bag[wearId]=1;
   check(equipCompanionArmor2274(wearId),'armor');
  }
  if(weapon!=='-'){
   state.bag[weapon]=(state.bag[weapon]||0)+1;
   check(equipCompanionWeapon2274(weapon)&&cp.weapon===weapon,'weapon');
   const ammo=companionWeaponState2274(cp,weapon),w=goods[weapon].weapon;
   if(w.capacity){ammo.rounds=w.capacity;ammo.ammoType=w.ammo[0]}
  }
  const bank=companionWeaponState2274(cp,cp.weapon);
  const close=id==='pitPromoter'||id==='cisternScorp1'||cityCast.has(enemy.skin)&&!enemy.weapon;
  const muzzle=capture&&!close?205:85;
  const here=activeGrid().filter(k=>k.near.length===6&&k!==player.cell)
   .sort((a,b)=>dist(a.x-enemy.x,a.y-enemy.y)-dist(b.x-enemy.x,b.y-enemy.y))
   .find(h=>h.near.every(k=>!window.traceChannel(h,k,'interact'))&&h.near.every(k=>k!==player.cell));
  check(here,'no ring');
  const lane=activeGrid().filter(t=>t!==here&&t!==player.cell&&toward(t.x-here.x,t.y-here.y)===d&&
   !window.traceChannel(here,t,'shot')&&!window.traceWall(here,t));
  const cost=k=>Math.abs(Math.hypot(k.x-here.x,(k.y-here.y)*2.31)-muzzle);
  const place=lane.sort((a,b)=>cost(a)-cost(b))[0];
  check(place,'no lane');
  // Warm the registries before placing either participant. On the
  // first navigation a queued frame can otherwise advance an ally
  // along its ordinary follow path while a texture is awaiting decode.
  if(warm){
   for(const t of [enemy,cp])if(t.weapon)await window.actorTakes?.prepare(t.skin,t.weapon);
  }
  Object.assign(enemy,{cell:here,x:here.x,y:here.y,dir:d,hostile:true,moved:true,watch:false});
  syncNpcVisual(enemy);
  Object.assign(cp,{cell:place,x:place.x,y:place.y,dir:side==='rear'?d:(d+3)%6,movingPose:0,tactic:'aggressive'});
  if(side==='down')cp.hp=1;
  followSteps.delete(cp);
  const log={id,d,hz,spec,zone,roll,pos:[enemy.x,enemy.y,cp.x,cp.y,player.x,player.y],
   skins:[enemy.skin,cp.skin],gear:[enemy.weapon,cp.weapon],hp:[enemy.hp,cp.hp],states:[],actions:[],cues:[],
   flashes:[],frames:[[],[]],motion:[[],[]]};
  Math.random=()=>roll;
  window.exchange={enemy,cp,c,log,tick:0,bank,capture,painted:[]};
  check(startCombat(false,enemy)&&c.turn==='player','start');
  previous=10000;now=10;endTurn();renderScene16();
  check(cp.x===place.x&&cp.y===place.y&&enemy.x===here.x&&enemy.y===here.y,'opening position changed');
  const r=canvas.getBoundingClientRect(),cx=(here.x+place.x)*.5,cy=(here.y+place.y)*.5;
  return {x:Math.max(0,Math.min(896,Math.round(r.x+cx*r.width/canvas.width-320))),
   y:Math.max(0,Math.min(476,Math.round(r.y+cy*r.height/canvas.height-254))),width:640,height:420};
 };
 window.showExchange=()=>{
  const r=window.exchange,{c,cp,enemy,tick:n,log,bank}=r,hz=log.hz;
  r.painted=[];
  if(r.capture){
   if(n){previous=10000+(n-1)*1000/hz;frame(10000+n*1000/hz)}
   else renderScene16();
  }else{
   if(n)battleTick(1/hz);
   for(const t of [enemy,cp])drawHumanCombatant(t,t.x,t.y,armorSize*(t.scale||.9));
  }
  const a=c.action;
  log.states.push([n,c.turn,c.ap,c.enemyAP,c.guard,c.attacks,a?.kind,a?.t,a?.span,c.round,
    state.hp,player.x,player.y,enemy.hp,enemy.rounds,enemy.dir,enemy.hitT,enemy.x,enemy.y,
    cp.hp,bank.rounds,cp.dir,cp.hitT,cp.x,cp.y,cp.downed,cp.weapon,enemy.weapon,!!enemy.dead]);
  for(let i=0;i<2;i++){
   const frame=r.painted[i]||null;
   if(!frame&&!r.capture)throw Error('Missing actor '+i);
   if(log.motion[i].at(-1)?.[1]!==frame?.[0])log.motion[i].push([n,frame?.[0],frame?.[2]]);
   log.frames[i].push(frame);
  }
  r.tick++;
 };
}
async function run(){
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await b.newPage({offline:true,viewport:{width:1536,height:896}});
  page.on('pageerror',e=>report.errors.push(e.message.slice(0,170)));
  await page.route(/^https?:/,r=>{report.external.push(new URL(r.request().url()).origin);return r.abort()});
  await page.goto(pathToFileURL(file).href,{timeout:110000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:110000});
  await page.evaluate(setup);
  for(const spec of cases.split(','))for(const d of [...dirs].map(Number))for(const hz of rates.split(',').map(Number)){
   const roll=spec.includes(':miss')?.985:spec.includes(':wide')?.89:spec.includes(':drop')?.999:Number(process.env.ROLL||.18);
   const clip=await page.evaluate(opts=>beginExchange(opts),{spec,d,hz,roll,capture,warm});
   const count=Math.ceil(hz*3.6);
   if(capture){
    assert(!report.rows.length);
    for(let i=0;i<count;i++){
     await page.evaluate(()=>showExchange());
     await page.screenshot({clip,path:path.join(out,'f'+String(i).padStart(3,'0')+'.png')});
    }
   }else await page.evaluate(n=>{for(let i=0;i<n;i++)showExchange()},count);
   const r=await page.evaluate(()=>exchange.log);
   report.rows.push(r);
   console.log(r.spec,d,hz,JSON.stringify(r.hp),JSON.stringify(r.actions),JSON.stringify(r.motion));
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);report.pass=true;
 }finally{
  fs.writeFileSync(path.join(out,'exchange.json'),JSON.stringify(report)+'\n');
  await b.close();
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
