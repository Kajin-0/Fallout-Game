'use strict';
// Standard Human Male. Each sprite stores its own offset from one world-space
// origin. The marker after the rectangle is either a muzzle or the spear tip.
const maleMotion = (() => {
 const sheets=[],runPages=[], rifles=new Set(['huntingRifle','combatShotgun','laserRifle']);
 const sidearms=new Set(['pistol','pistol223','plasmaPistol','pulsePistol']);
 const spears=new Set(['spear','sharpenedSpear','throwingSpear']);
 // Resolve the held class separately from combat clocks and sound.
 const family=id=>window.servantsHeldFamily?.(id)??(rifles.has(id)?'huntingRifle':sidearms.has(id)?'pistol':spears.has(id)?'spear':id);
 const pistol=id=>family(id)==='pistol';
 const authored=id=>['pistol','huntingRifle','smg10','spear'].includes(family(id));
 const held=()=>{const id=armed18()?handAction(state):null;return id&&(!goods[id]?.weapon?.throwOnly||!!goods[id]?.weapon?.spearFlight)?id:null;};
 const frame=(id,k,i)=>family(id)+'/'+k+':'+i;
 let landing=null,carryKey=null;
 // Forward stops belong to arrival only. A fresh route or interrupted
 // landing enters the normal walking cycle at the current route phase.
 function beginStep(){
  gait.clear()
  gather=landing=carryKey=null;
 }
 function carry(p,id){
  const i=Math.floor(p.phase*(armorSize===96?16:8))%8;
  if(p===player){
   landing=null;
   carryKey={actor:p,id,i,at:now};
  }
  return walk(id,i);
 }
 // Route distance is in isometric world units. One source interval spans
 // the distance swept by the ball of the boot in the registered support arc.
 // Keep this cache transient. Saves, AP and the legacy walk clock are separate.
 let stride=null,gather=null;
 // Vault on foot. These are drawing offsets in the native floor plane. They
 // never enter player coordinates, route selection, AP, audio or attack range.
 // At size 148 one walk key sweeps about 9.4 px in profile and (4.6,3.0)
 // obliquely. The hex diagonals project more steeply than the sprite camera.
 const gait=(()=>{
  let mode='plant',track=null
  const clear=()=>{track=null}
  function select(value){
   if(!['original','stride','plant'].includes(value))throw Error('Unknown gait')
   if(mode!==value){mode=value;clear()}
  }
  function advance(dx,dy){
   if(mode==='original'||player.running||playerSkin()!=='Vault'||held()){clear();return}
   const length=dist(dx,dy)
   if(!length)return
   if(!track||track.actor!==player)track={actor:player,t:0}
   const a=track
   // Only a new destination changes the pace. Re-routing keeps the support
   // phase. In plant mode finish close to a passing pose, even on one hex.
   if(a.goal!==route.at(-1)||a.size!==armorSize){
    a.size=armorSize;a.goal=route.at(-1)
    let total=length,x=player.x,y=player.y
    for(const p of route){total+=dist(p.x-x,p.y-y);x=p.x;y=p.y}
    const natural=9.43*a.size/148
    const keys=8*Math.round((a.t+total/natural)/8)-a.t
    a.pitch=mode==='plant'&&keys>0?limit(total/keys,natural*.84,natural*1.125):natural
   }
   a.t+=length/a.pitch
   a.x=dx/length;a.y=dy/length
  }
  // Average travel of the visible sole through a support arc, in the
  // direction of travel. Lateral signs are applied after the lookup.
  const side=[-28,-18,-8.1,-.35,8.9,19,28.2,37.5]
  const diag=[-14.2,-9.4,-4.5,0,4.4,9.2,14,18.4]
  const front=[-7.2,-6,-3.1,-.2,2.8,5.9,8.5,11.2]
  const back=[9.35,5.72,2.3,-.66,-3.8,-5.9,-7.1,-8.65]
  // Run already locks the rig's metatarsal. Limit the residual shoe roll
  // to avoid driving a lifting heel back into the ground. Ease off in flight.
  const roll=[
   [[-.8,-1,0,-.35,.24,-.6,-1.4,-.65,0,-.4],[0,.72,-.18,.05,1.4,2.95,4,2.5,.6,0]],
   [[-.08,.04,0,-.69,-.44,-1.24,-2.8,-1.5,-.4,0],[.25,.15,0,.2,.35,.8,1.2,.6,.1,.15]],
   [[.7,.8,0,.1,-.65,-.6,-2.2,-1.3,0,.4],[.25,0,0,0,-.15,-.35,-.45,-.2,0,.2]]
  ]
  // Residual shoe roll in a rear diagonal view. One periodic curve per
  // gait, mirrored half a cycle for the other heading. The mean is zero
  // before rounding. Pixel offsets at size 148, from animation/sole_roll.py.
  const rearWalk=[
   [0.405,0.183,0.011,-0.138,-0.281,-0.324,-0.161,0.123,0.266,0.081,-0.309,-0.548,-0.39,0.06,0.46,0.562],
   [-1.216,-1.234,-0.622,0.222,1.099,1.482,0.978,0.297,0.381,0.74,0.206,-0.89,-1.073,-0.207,0.248,-0.411]
  ]
  const rearRun=[
   [0.113,-0.04,-0.178,-0.26,-0.282,-0.274,-0.272,-0.283,-0.281,-0.228,-0.111,0.044,0.182,0.262,0.282,0.272,0.268,0.28,0.279,0.228],
   [-0.556,-0.269,-0.379,-0.257,0.606,1.659,1.77,0.592,-0.982,-1.829,-1.739,-1.299,-0.86,-0.15,0.988,1.928,1.793,0.589,-0.64,-0.963]
  ]
  function adjust(skin,row,pose){
   if(mode==='original'||skin!=='Vault')return null
   const facing=row<3?1:-1,v=row<3?row:5-row,sign=v-1,scale=armorSize/148
   if(typeof pose==='string'){
    if(!stride||!pose.startsWith('free/Run:')||Math.sign(stride.x)!==facing)return null
    const k=+pose.slice(9),j=(k+2)%10
    const w=mode==='plant'?1:.58
    const t=(k+(facing<0?10:0))%20,rear=v===0&&mode==='plant'
    const x=w*roll[v][0][j]+(rear?rearRun[0][t]:0)
    const y=w*roll[v][1][j]+(rear?rearRun[1][t]:0)
    return [pose,x*facing*scale,y*scale]
   }
   const a=track
   if(!a||a.actor!==player||pose<1||pose>16||player.running)return null
   const k=Math.round(a.t),j=(k+3)%8,u=j-3
   const x=a.x*a.pitch,y=a.y*a.pitch
   const same=Math.sign(x)===facing,weight=mode==='plant'?.93:.82
   const sub=(k-a.t)*weight
   const sx=mode==='plant'?(sign?diag:side)[j]:u*(sign?4.64:9.4)
   const sy=mode==='stride'?u*3.05*sign:sign<0?back[j]:sign>0?front[j]:j===0?1.35:0
   const tx=scale*sx*facing-u*x,ty=scale*sy-u*y
   // Short routes have fewer keys to share a length mismatch. Relax the
   // root lock at touchdown rather than bunching it all into one frame.
   const stretch=Math.abs(a.pitch/scale-9.43)
   const lock=mode==='stride'?1:limit(1.45-1.23*stretch,.12,1)
   // Alternate diagonal edges can share the same facing on a vertical
   // route. Never compensate a full reversed lateral step.
   const dx=x*sub+(same?limit(tx,-3,3)*lock:0)
   const dy=y*sub+limit(ty,-3.8,3.8)*(.45+.55*lock)
   if(v===0&&same&&mode==='plant'){
    const t=(k+(facing<0?8:0))%16,gain=scale*Math.min(1,lock*1.5)
    return [1+k%16,dx+rearWalk[0][t]*gain*facing,dy+rearWalk[1][t]*gain]
   }
   return [1+k%16,dx,dy]
  }
  return {select,advance,adjust,clear,get mode(){return mode}}
 })()
 function runStep(dx,dy){
  window.castMotion?.advance?.(dx,dy);
  gait.advance(dx,dy)
  if(!player.running){stride=gather=null;return}
  const distance=dist(dx,dy);
  if(!distance)return;
  const skin=playerSkin(),power=skin==='T51b';
  const interval=armorSize*(power?123:.94*127.5)/232.5*runPace[skin];
  if(!stride||stride.actor!==player){
   stride={actor:player,phase:1,next:0};
   carryKey=landing=gather=null;
  }
  stride.phase+=distance/interval;
  stride.x=dx/distance;stride.y=dy/distance;stride.interval=interval;
  // Keep the contact record through skipped plates and split hexes.
  // The initial right plant and the 4/9 crossings have no audio cue.
  const first=stride.next;
  while(stride.phase>=stride.next*5-1)stride.next++;
  if(stride.next!==first)return {first,count:stride.next-first};
 }
 function runPose(){
  if(player.moving){
   if(!player.running)return null;
   const phase=stride?.actor===player?stride.phase:1;
   return frame('free','Run',Math.round(phase*2)%20);
  }
  if(!gather||gather.actor!==player)return null;
  const age=now-gather.at;
  if(age<0||age>=gather.lead+.12){gather=null;return null}
  if(age<gather.lead)return frame('free','Run',gather.left?8:18);
  return frame('free','Run',(gather.left?22:20)+Math.floor((age-gather.lead)/.06));
 }
 function runShift(row){
  if(!stride||stride.actor!==player||!player.moving)return [0,0];
  const {phase,interval,x,y}=stride;
  const fx=[.5,1,.5,-.5,-1,-.5][row],fy=[-.33141357,0,.33141357,.33141357,0,-.33141357][row];
  // Hold a common world patch between sampled poses, including the
  // diagonal foreshortening difference between the rig and the hex map.
  // Unwind the offset during flight. On alternating half-hexes preserve
  // the game's held facing without throwing the body across the route.
  const k=Math.round(phase*2)/2,u=(k+2)%5-2.5;
  const weight=Math.min(1,2.5-Math.abs(u));
  const delta=(k-phase)*interval;
  const a=Math.sign(fx)===Math.sign(x)?interval*u*weight:0;
  return [x*delta+a*(fx-x),y*delta+a*(fy-y)];
 }
 function cancelRoute(){
  interrupt();
  player.running=false;
  if(typeof stopFootstep29==='function')stopFootstep29();
 }
 function finishStep(){
  window.castMotion?.endStride?.();
  gait.clear()
  if(player.running&&stride?.actor===player){
   const phase=stride.phase;
   const left=Math.floor((phase+2.8)/5)%2===1;
   const lead=phase%5>=2.2&&phase%5<4.4?.05:0;
   stride=carryKey=landing=null;
   // Finish on the planted foot in the same free bank. A carried
   // walk Stop would put the weapon back in the middle of the gather.
   gather=reduced?null:{actor:player,left,lead,at:now};
   return;
  }
  const id=held();
  if(player.moving&&authored(id)){
   const count=armorSize===96?16:8;
   const prior=(Math.ceil(player.phase*count-1e-6)+7)%8;
   const i=carryKey?.actor===player&&carryKey.id===id&&now-carryKey.at<.1?carryKey.i:prior;
   landing={actor:player,id,i,at:now};
  }
  carryKey=null;
 }
 function restPose(id){
  if(!landing)return idle(id);
  if(landing.actor!==player||id!==landing.id){landing=null;return idle(id)}
  const age=now-landing.at;
  if(age>=0&&age<.24)return frame(id,'Stop'+landing.i,Math.floor(age/.06));
  // Return to key zero before the next complete idle cycle.
  if(age<.24+15*.115)return idle(id,0);
  landing=null;return idle(id);
 }
 function interrupt(){window.castMotion?.endStride?.();gait.clear();stride=gather=landing=carryKey=null}
 const body=(k,i)=>frame('body',k,i);
 // Legacy save previews and scripted draws still supply Build 18 numbers.
 // Resolve before appearance and shadow registration, so the old blit path
 // can never put an incompatible receiver or grip back on an actor.
 function legacy(key){
  if(key<306)return frame('pistol','Equip',key-300);
  if(key<317)return frame('pistol','Idle',key-306);
  if(key<325)return frame('pistol','Walk',key-317);
  if(key===325)return frame('pistol','Idle',0);
  if(key<330)return frame('pistol','High',key-325);
  return frame('pistol','Low',[2,3,5][key-330]??2);
 }
 function recoil(id,key){
  return frame(id,'React',key<204?key-200:key-201);
 }
 // Presentation only. Do not put draw times or pose state into NPC saves.
 const guards=new WeakMap();
 function drawn(t){return t.hostile||t.band&&!t.withdrawn}
 function fieldFighter(t){
  return !!window.mapperSession?.tactics&&inBattle()&&drawn(t)&&!t.dead&&
    !!humanFrames[t.skin]&&authored(t.weapon);
 }
 // The guard already plays a complete firearm cycle. Other armed
 // residents have their own fitted versions of those same clips.
 // City sheets, squad replies and companions own separate selectors.
 function guardBanks(t){
  if(t.skin==='Combat')return true;
  if(!t.isNpc||t===state.companion||window.mapperSession?.tactics)return false;
  const bank=humanFrames[t.skin],f=family(t.weapon);
  return !!bank?.[f+'/Equip']&&!!bank[f+'/Idle']&&!!bank[f+'/Walk']&&
   (pistol(t.weapon)?!!bank[f+'/High']:!!bank[f+'/Raise']&&!!bank[f+'/Fire']);
 }
 function onPost(t){
  return t.zoneId==='vcDowntown'&&(t.id==='vault8Guard'||t.id==='correctionsGuard')&&
    t.skin==='Combat'&&!t.dead&&!t.moved&&!t.movingPose&&!t.prone&&!t.ko&&!t.downed&&!t.hostile&&
    !inBattle()&&authored(t.weapon)&&!!humanFrames[t.skin]?.[family(t.weapon)+'/Idle'];
 }
 // Keep the existing choice, AP, target and impact clock. NPC close
 // attacks use the primary strike except for explicit alternate orders.
 function meleeGuard(t){
  return t.isNpc&&!t.dead&&t!==state.companion&&modeled?.[t.skin]?.[family(t.weapon)+'/Idle']&&
   !!humanFrames[t.skin]&&drawn(t)&&inBattle();
 }
 function equipped(t){
  if(meleeGuard(t))return true;
  return fieldFighter(t)||guardBanks(t)&&authored(t.weapon)&&family(t.weapon)!=='spear'&&
    (onPost(t)||t.hostile&&inBattle()||(guards.get(t)?.amount||0)>0);
 }
 function dress(t,dt){
  window.castMotion?.dress(t,dt);
  if(!meleeGuard(t)&&(t.dead||!authored(t.weapon)||family(t.weapon)==='spear'||(!guardBanks(t)&&!fieldFighter(t))))return;
  const ready=inBattle()&&drawn(t);
  const old=guards.get(t)?.amount||0;
  const amount=t.attackPose && ready ? .36 : Math.min(.36,Math.max(0,old+(ready?dt:-dt)));
  if(amount)guards.set(t,{amount});else guards.delete(t);
 }
 function guardPose(t,a){
  if(meleeGuard(t)){
   const f=family(t.weapon),bank=modeled[t.skin];
   const pick=(clip,u)=>{
    const name=f+'/'+clip,n=bank[name].frames.length;
    return 'melee/'+name+':'+Math.max(0,Math.min(n-1,Math.floor(n*u+1e-7)));
   };
   if(a?.batteryActor===t&&t.weapon==='cattleProd')return pick('Reload',a.t/a.span);
   if(a?.attacker===t&&a.kind==='npcPunch'&&a.weapon){
    const clip=meleeStrike(a),take=bank[f+'/'+clip],k=take.contact,n=take.frames.length;
    return pick(clip,(a.t<a.wind?k*a.t/a.wind:k+(n-k)*(a.t-a.wind)/(a.span-a.wind))/n);
   }
   if(t.movingPose)return pick('Walk',((t.movingPose-1)%8)/8);
   const age=guards.get(t)?.amount??.36;
   return age<.36?pick('Equip',age/.36):pick('Idle',0);
  }
  const firing=a?.kind==='npcShoot'&&a.attacker===t;
  const id=firing?a.weapon:t.weapon,f=family(id);
  if(f==='spear'&&fieldFighter(t)){
   if(a?.attacker===t&&a.kind==='npcPunch'&&a.weapon){
    const key=a.t<a.wind?Math.floor(3*a.t/a.wind):3+Math.floor(6*(a.t-a.wind)/(a.span-a.wind));
    return (a.fieldReach||'spear/Thrust')+':'+Math.min(8,key);
   }
   return t.movingPose?walk(id,t.movingPose-1):idle(id,0);
  }
  if(firing&&authored(id)&&f!=='spear'){
   // Contact lands at the existing wind time, including after a skipped frame.
   const u=Math.max(0,a.t)/a.wind;
   const hold=a.energyHold||0;
   const after=Math.max(0,a.t-a.wind);
   const dropSpan=Math.max(.001,a.span-a.wind-hold);
   const v=hold?Math.max(0,after-hold)/dropSpan:after/Math.max(.001,a.span-a.wind);
   if(f==='pistol'){
    if(u<1)return frame(id,'High',Math.floor(3*u));
    if(hold&&after<hold)return frame(id,'High',after<.085?3:4);
    return frame(id,'High',hold?5+Math.min(3,Math.floor(4*v)):3+Math.min(5,Math.floor(6*v)));
   }
   const sm=f==='smg10',count=sm?4:5;
   if(u<1)return frame(id,'Raise',Math.floor(count*u));
   if(hold&&after<hold)return frame(id,'Fire',after<.085?0:1);
   if(!hold&&v<.36)return frame(id,'Fire',(sm?1:0)+Math.floor(v/.12));
   const lower=hold?v:(v-.36)/.64;
   const returnPose=window.actorTakes?.guardArm?.(t,id,'Lower',lower,a);
   if(returnPose)return returnPose;
   return frame(id,'Raise',Math.max(0,count-1-Math.floor(lower*count)));
  }
  if(t.attackPose)return t.attackPose;
  if(onPost(t))return idle(t.weapon,Math.max(0,window.fieldFidgets?.age(t)??0));
  if(equipped(t)){
   const amount=guards.get(t)?.amount||0;
   // Only some banks include a two-handed or pistol hit. Stay armed
   // through the ordinary impact jolt on outfits without that clip.
   if(t.hitT>0&&amount>.24&&humanFrames[t.skin]?.[f+'/React'])return recoil(id,t.hitT>.21||t.hitT<.07?200:201);
   if(amount<.36&&!reduced){
    const out=drawn(t)&&inBattle();
    const sling=window.actorTakes?.guardArm?.(t,id,out?'Draw':'Unequip',out?amount/.36:1-amount/.36);
    if(sling)return sling;
    const i=Math.min(5,Math.floor(amount/.06));
    // Match the seated support hand used by drawCast, also on the rim.
    if(i===5&&f==='huntingRifle'&&['Metal','Leather','Jacket'].includes(t.skin))return idle(id,0);
    return equip(id,i);
   }
   if(t.movingPose)return frame(id,'Walk',(t.movingPose-1)%8);
   return frame(id,'Idle',0);
  }
  if(t.hitT>0)return t.hitT>.21||t.hitT<.07?200:201;
  return t.movingPose?2*t.movingPose-1:0;
 }
 function rect(skin,row,pose){
  const [k,i]=pose.split(':');
  if(k==='free/Run')return runCells[skin].free[i][row];
  return humanFrames[skin][k][i][row];
 }
 async function load(){
  const floors=Promise.all([window.fieldMotion?.prepare(),loadMelee()]);
  if(window.installMapperBanks){
   sheets.length=humanSheets.length;
   runPages.length=runSheets.length;
   return Promise.all([floors,window.installMapperBanks({human:sheets,run:runPages},family)]);
  }
  await Promise.all([
   floors,...runSheets.map(async(src,i)=>{runPages[i]=await loadImage('Run '+i,src,60000)}),
   ...humanSheets.map(async(src,i)=>{sheets[i]=await loadImage('Human motion '+i,src,60000)})
  ]);
 }
 function runningPages(skin){
  const cells=runCells[skin]?.free||[];
  return [...new Set(cells.flat().map(c=>runPages[c[0]]))];
 }
 // A shot uses separate light and shadow banks. Keep original source
 // rectangles so the field can retain these small cells at native scale.
 function shotLayers(skin,id){
  const layers=humanLayers[skin],cells=[];
  if(!layers||!authored(id))return cells;
  const prefix=family(id)+'/';
  for(const bank of [layers.lights,layers.shadows]){
   for(const [key,rows] of Object.entries(bank||{})){
    if(!key.startsWith(prefix)||!/(High|Fire|Thrust):/.test(key))continue;
    for(const rect of rows)if(rect)cells.push([sheets[rect[0]],...rect.slice(1,5)]);
   }
  }
  return cells;
 }
 function readyPages(skin,id,enqueue,player){
  const add=im=>enqueue(im,skin==="Vault" ? .45 : .56);
  const prefix=family(id)+'/';
  for(const [key,frames] of Object.entries(humanFrames[skin])){
   if(!key.startsWith(prefix)||(!player&&key.includes('Hit')))continue;
   for(const directions of frames)for(const rect of directions)if(rect)add(sheets[rect[0]]);
  }
  const layers=humanLayers[skin];
  if(player&&layers)for(const layer of [layers.lights,layers.shadows]){
   for(const [key,directions] of Object.entries(layer||{})){
    if(key.startsWith(prefix))for(const rect of directions)if(rect)add(sheets[rect[0]]);
   }
  }
 }
 // Apply the same stance correction to the actor and its cached shadow.
 // Bound small-scale offsets when a full hex exceeds the displayed stride.
 function stance(skin,row,pose,h){
  const [step,dx,dy]=humanPlants[skin][row][+pose.split(':')[1]];
  const travel=armorSize===96?step/8:step/4;
  const x=dx*h/232.5-travel*[42,84,42,-42,-84,-42][row];
  const y=dy*h/232.5-travel*HEX_DY*[-1,0,1,1,0,-1][row];
  const f=Math.min(1,h*.043/Math.max(.001,Math.hypot(x,y)));
  return [x*f,y*f];
 }
 // Stains live on the floor and stay out of the cast-shadow cache.
 function ground(g,skin,row,pose,x,y,h,age=Infinity){
  const stain=pose==='body/Supine:0'&&state.combat.death?.clip==='Back'?'wound':pose;
  const cells=humanGround[stain];
  if(!cells)return;
  const [u,v,w,a,ox,oy]=cells[row],s=h/232.5*(skin==='T51b'?164/170*1.09:1);
  if(window.fieldMotion?.spread(g,stain,row,x,y,s,age))return;
  combatPages.blit(g,sheets.at(-2),u,v,w,a,x-ox*s,y-oy*s,w*s,a*s);
 }
 function draw(g,skin,row,pose,x,y,h){
  if(pose.startsWith('melee/'))return drawMelee(g,skin,row,pose,x,y,h,0);
  if(pose[0]==='@'&&window.actorTakes.native(skin,pose))pose=pose.slice(1);
  if(pose[0]==='@')return window.actorTakes.draw(g,skin,row,pose,x,y,h);
  const [page,u,v,w,a,ox,oy]=rect(skin,row,pose),s=h/232.5/(skin==='Vault'?1.5:1);
  const image=(pose.startsWith('free/Run:')?runPages:sheets)[page];
  if(!image)throw Error('Unavailable motion page '+[skin,pose,row,page].join('/'));
  combatPages.blit(g,image,u,v,w,a,x-ox*s,y-oy*s,w*s,a*s);
 }
 const duration=id=>id?(family(id)==='spear'?800:480):0;
 const equip=(id,i)=>authored(id)?frame(id,'Equip',i):gunPose18('Equip',i);
 const walk=(id,i)=>authored(id)?frame(id,'Walk',i):gunPose18('Walk',i);
 function idle(id,clock=Math.max(0,window.fieldFidgets?.age(player)??0)){
  if(!authored(id))return gunPose18('Idle',0);
  if(family(id)==='spear')return frame(id,'Ready',0);
  if(pistol(id)){
   const key=Math.floor(clock/.105)%69;
   return frame(id,'Idle',reduced||key>10?0:key);
  }
  const f=Math.floor(clock/.115)%98;
  return frame(id,'Idle',!reduced&&rifles.has(id)&&f<15?f:0);
 }
 function swap(g){
  if(g.elapsed<g.out)return equip(g.was,Math.max(0,g.out/80-1-Math.floor(g.elapsed/80)));
  return g.next?equip(g.next,Math.min(duration(g.next)/80-1,Math.floor((g.elapsed-g.out)/80))):0;
 }
 // A burst is a sequence of braced poses with one to three visible discharges.
 // A group can cover several timed projectiles. Damage is resolved only by makeImpact.
 function timing(mode,high){
  const id=mode.weapon;
  // Keep established timing on the numeric aliases. New long guns use the
  // same clocks as the original generic hunting rifle.
  if(!authored(id)||pistol(id)||['pistol14mm','greaseGun','hkG11','hkP90c',
     'tommyGun','pancorJackhammer','sniperRifle','gaussRifle'].includes(id))return null;
  if(family(id)==='spear')return mode.throwing?{wind:.68,span:1.055,release:.45}:{wind:.3,span:.9};
  const sm=family(id)==='smg10',raise=sm?4:5,step=high?.085:.076;
  const gap=sm?.055:.13,shots=mode.shots,groups=Math.min(3,shots);
  const wind=raise*step+(sm?.068:0);
  const pulses=Array.from({length:groups},(_,j)=>Math.floor(j*shots/groups)*gap);
  const energyHold=typeof energyShotLife2274==='function'?energyShotLife2274(id):0;
  const tail=Math.max(.136,shots*gap,energyHold);
  return {sm,raise,step,wind,gap,pulses,tail,span:wind+tail+(sm?.25:.22)+raise*.068};
 }
 function segment(a){
  const t=Math.max(0,a.t-a.wind),p=a.motion.pulses;
  let j=0;
  while(j+1<p.length&&p[j+1]<=t+1e-7)j++;
  return [j,t-p[j],(p[j+1]??a.motion.tail)-p[j]];
 }
 function attack(a){
  const id=a.mode.weapon,t=a.t,m=a.motion;
  if(family(id)==='spear'){
   if(a.mode.throwing){
    const f=t<m.release?Math.min(4,Math.floor(t/.09)):5+Math.min(3,Math.floor((t-m.release)/.15));
    return frame(id,'Throw',f);
   }
   return frame(id,a.thrustClip,Math.min(8,Math.floor(t*10+1e-5)));
  }
  const up='Raise'+(a.high?'High':''),shot='Fire'+(a.high?'High':'');
  if(t<m.raise*m.step)return frame(id,up,Math.min(m.raise-1,Math.floor(t/m.step)));
  if(t<a.wind)return frame(id,shot,0);
  const post=t-a.wind-m.tail;
  if(post<0){
   const [j,s,w]=segment(a);
   const recoil=s>=Math.min(.066,w*.56);
   return frame(id,shot,(m.sm?1:0)+j*2+(recoil?1:0));
  }
  const recovery=m.sm?.25:.22;
  if(post<recovery)return frame(id,shot,6+Math.floor(post/recovery*(m.sm?3:2)));
  return frame(id,up,Math.max(0,m.raise-1-Math.floor((post-recovery)/.068)));
 }
 function emit(a){
  if(a.result?.fumble)return Infinity;
  if(!a.motion?.pulses)return a.t-a.wind;
  if(a.result?.fumble||a.t-a.wind>=a.motion.tail)return Infinity;
  const [,age,width]=segment(a);
  return age<Math.min(.066,width*.56)?age:Infinity;
 }
 // Select a real, rigid grip and lunge at commit. Hex range, hit rolls and
 // target remain unchanged. Account for projected depth and adjacent duel spacing.
 function thrustClip(high, target){
  const f=target||activeTarget()||state.combat.foe;
  const [x,y]=targetAimPoint(f,high);
  const distance=k=>{
   const [u,v]=point(null,frame('spear',k,3));
   return Math.hypot(x-u,y-v);
  };
  return ['Thrust','Low','Near'].sort((a,b)=>distance(a)-distance(b))[0];
 }
 function origin(){
  return [Math.round(player.x-facing()*duelOffset()),Math.round(player.y)];
 }
 // Hold the first emitted point throughout the energy packet. Later
 // recoil frames must not move the origin of an existing projectile.
 function guardMuzzle(a){
  const t=a.attacker;
  if(!t||!equipped(t))return null;
  const key=pistol(a.weapon)?'pistol/High':family(a.weapon)+'/Fire';
  const cell=humanFrames[t.skin]?.[key]?.[pistol(a.weapon)?3:0]?.[t.dir];
  if(!Number.isFinite(cell?.[7])||!Number.isFinite(cell[8]))return null;
  const s=armorSize*(t.scale||.90)/232.5;
  return [Math.round(t.x)+cell[7]*s,Math.round(t.y)+cell[8]*s];
 }
 function point(a,pose=attack(a),at=7){
  const skin=playerSkin(),row=heading(player.dir,player.row);
  const actual=a&&window.castMotion?.point(a,row,origin());
  if(actual)return actual;
  if(a?.mode?.weapon==='rocketLauncher'||a?.mode?.weapon==='flamer'){
   const mark=window.actorTakes?.muzzle?.(a,skin,row,origin());
   if(mark)return mark;
  }
  const data=rect(skin,row,pose),s=armorSize*(skin==='T51b'?1:.94)/232.5;
  const [x,y]=origin();return [x+data[at]*s,y+data[at+1]*s];
 }
 // The held spear is part of the mesh bake. Only after release is the free
 // projectile drawn here, anchored to both measured endpoints of the last grip.
 function flight(a){
  if(!a?.mode?.throwing||!a.motion||a.t<a.motion.release||a.contact)return;
  const row=heading(player.dir,player.row);
  const cast=window.actorTakes?.projectile(a,playerSkin(),row,origin());
  const tip=window.castMotion?.point(a,row,origin())??cast?.tip??point(a,frame('spear','Throw',4));
  const f=a.target||activeTarget()||state.combat.foe,t=(a.t-a.motion.release)/(a.wind-a.motion.release);
  const wall=a.wall||window.traceWall(player,f);
  const [tx,ty]=!wall&&a.landing&&!a.pending?.hit?[a.landing.x,a.landing.y-4]:targetAimPoint(wall||f,a.high);
  const [u,v,w,h,px,py]=cast?.cell??spearFlight[row];
  const s=cast?.scale??(armorSize*(playerSkin()==='T51b'?164/170:.94)/232.5);
  ctx.save();ctx.translate(tip[0]+(tx-tip[0])*t,tip[1]+(ty-tip[1])*t-armorSize*.18*Math.sin(t*Math.PI));
  ctx.rotate(facing()*t*.21);
  ctx.drawImage(cast?.image??sheets.at(-1),u,v,w,h,-px*s,-py*s,w*s,h*s);
  ctx.restore();
 }
 // Survivor fall. The existing strike owns the entire interval.
 // End on the existing ground pose, with no serialized timers, movement,
 // turn extension or second impact. Imported prone actors start on the floor.
 const falls=new WeakMap(),landed=new WeakSet();
 function beginFall(a,t){
  window.fieldMotion?.knock(a,t);
  // A downed companion already owns the whole wait after the attack.
  // No extra wait, prone flag, saved phase or damage event is needed.
  const partner=t===state.companion&&t.downed&&a?.kind==='wait';
  if(reduced||t.isRat||t.isDog||t.dead||t.ko>0||(!partner&&(!t.isNpc||!t.prone))||
     !['Vault','Combat','Metal','Leather','Jacket','Peasant','T51b'].includes(t.skin))return;
  const front=t.faceDown,clip=front?'Forward':'Back',count=front?6:10;
  // Keep the regular .67 s cap. On an empty-hand punch battleTick
  // holds exactly at contact. That first sample and nine intervals
  // fit the ten back keys between .300 and .667 at 25 Hz.
  const wind=a.rocketAt??(partner?0:a.wind),span=Math.min(.67,a.span-wind);
  const held=!partner&&a.kind==='punch'&&!a.mode?.weapon&&a.t===wind;
  if(!(span>=count/25||held&&span>(count-1)/25)||
     humanFrames[t.skin]?.['body/'+clip]?.length!==count)return;
  falls.set(a,{target:t,front,clip,span,count,wind,partner});
  landed.add(t);
 }
 function shadeFall(g,t,skin,row,pose,h){
  if((t.prone||t.downed)&&landed.has(t))shade(g,skin,row,pose,h);
 }
 function falling(a,t){
  const f=falls.get(a);
  if(!f||f.target!==t||t.dead||t.faceDown!==f.front||reduced)return null;
  if(f.partner?(!t.downed||t!==state.companion):!t.prone)return null;
  const elapsed=a.t-f.wind;
  if(elapsed<0||elapsed>=f.span)return null;
  return body(f.clip,Math.min(f.count-1,Math.floor(f.count*elapsed/f.span)));
 }
 // Capture only confirmed lethal crossings. Wind-up uses the already rolled
 // outcome for intact anticipation. Health, effects and cues stay at contact.
 const step=.095;
 function outcome(a,hit,hp,trait){
  if(!hit?.hit||hp<=0||hit.damage<hp||!['claw','sting'].includes(a?.kind))return null;
  if(hit.critical||trait)return a.kind==='claw'?'Chunk':'Chest';
  return a.reaction==='hit2'?'Forward':'Back';
 }
 // Never infer hits from the magazine or from a pending roll. Both combat
 // directions use the settled result, the pre-contact health and the same clock.
 function shotOutcome(a,hp){
  const hit=a.result;
  if(!a.contact||!hit?.hit||hit.fumble||!(hp>0&&hit.damage>=hp))return null;
  if(a.kind!=='pistol'&&a.kind!=='npcShoot')return null;
  const weapon=a.kind==='pistol'?a.mode?.weapon:a.weapon;
  const burst=weapon==='smg10'||weapon==='combatShotgun';
  const heavy=hit.critical&&(weapon==='huntingRifle'||weapon==='combatShotgun');
  const trait=hasTrait21('bloodyMess'),hits=hit.hits??1;
  const blast=hit.damageType==='explosive'||(trait&&hit.damage-hp>=10&&(heavy||burst&&hits>=3));
  if(!blast&&!heavy&&!(burst&&hits>=2))return null;
  return {clip:blast?'Explode':'Ripped',weapon,trait,hits};
 }
 function shotDeath(a,hp,skin,row){
  if(skin!=='Vault')return null;
  const choice=shotOutcome(a,hp);
  if(!choice)return null;
  const {clip,weapon,trait,hits}=choice,hit=a.result,count=humanFrames.Vault['body/'+clip].length;
  return Object.freeze({skin,heading:row,clip,first:0,count,duration:step*count+.665,
   hp,damage:hit.damage,kind:a.kind,hit:true,hits,weapon,critical:!!hit.critical,trait});
 }
 function shotPose(d,age){
  return body(d.clip,reduced?d.count-1:Math.min(d.count-1,Math.floor((age+1e-7)/step)));
 }
 // Ordinary deaths reuse the registered nonlethal sectors. Save the
 // original contact direction even if a witness turns later. A prone
 // victim already owns a floor pivot and must never spring upright.
 const alreadyDown=t=>t.prone||t.ko>0&&!window.fieldMotion?.wasStanding?.(t);
 function settle(t,source){
  if((!humanFrames[t.skin]&&t.skin!=='Vault13Female'&&!window.fieldMotion?.cityFalls?.(t.skin))||t.isDog||t.isRat||alreadyDown(t))return;
  t.downDir=t.dir??2;
  const dx=source.x-t.x,dy=source.y-t.y;
  t.faceDown=!!(dx||dy)&&counterReaction(true,t.downDir,toward(dx,dy))==='hit2';
 }
 function ordinary(t,age){
  const front=t.faceDown,count=front?6:10;
  if(alreadyDown(t)||age>=.68)return body(front?'Pool':'Supine',0);
  return body(front?'Forward':'Back',Math.min(count-1,Math.floor(age/.68*count)));
 }
 // A falling figure still occludes actors behind it. Lower its draw order
 // only when the last frame becomes a persistent ground object.
 function corpseDepth(t,y){
  if(!t?.dead)return y;
  if(alreadyDown(t))return -1;
  const end=window.fieldMotion?.endTime(t);
  if(end)return !reduced&&(t.fallT??end)+1e-7<end-step?y:-1;
  const d=t.death;
  if(!d&&humanFrames[t.skin]&&(t.fallT??1)<.68)return y;
  return d&&!reduced&&(t.fallT??d.duration)+1e-7<step*(d.count-1)?y:-1;
 }
 // A poison tick enters the same down action without a physical wound.
 // The combat owner is replaced on retry and is never written into saves.
 const impactDefeats=new WeakSet();
 const wounded=c=>impactDefeats.has(c);
 function lethal(a,hp){
  const trait=hasTrait21('bloodyMess'),hit=a.result;
  if(state.hp!==0||state.combat.death)return;
  if(a.contact&&hit?.hit&&!hit.fumble&&hp>0&&hit.damage>=hp)impactDefeats.add(state.combat);
  const skin=playerSkin(),headingAtImpact=heading(player.dir,player.row);
  const shot=shotDeath(a,hp,skin,headingAtImpact);
  if(shot){state.combat.death=shot;return}
  const clip=outcome(a,hit,hp,trait);
  if(!clip)return;
  const first=clip==='Chest'?3:clip==='Chunk'?1:0;
  const count=humanFrames[skin]['body/'+clip].length;
  state.combat.death=Object.freeze({
   hp,damage:hit.damage,kind:a.kind,hit:hit.hit,critical:!!hit.critical,
   reaction:a.reaction,heading:headingAtImpact,skin,trait,clip,first,count,
   duration:step*(count-first)+.665
  });
 }
 function actionPose(a){
  const c=state.combat,d=c.death;
  if(d){
   const age=a?.kind==='down'?a.t:a?Math.max(0,a.t-(a.rocketAt??a.wind)):d.duration;
   if(d.clip==='Ripped'||d.clip==='Explode')return shotPose(d,age);
   const i=d.first+Math.floor((age+1e-7)/step);
   if(i>=d.count){
    if(d.clip==='Forward')return body('Pool',0);
    if(d.clip==='Back')return body('Supine',0);
   }
   return body(d.clip,Math.min(i,d.count-1));
  }
  if(a?.pending&&!a.contact&&['claw','sting'].includes(a.kind)){
   const clip=outcome(a,a.pending,state.hp,hasTrait21('bloodyMess'));
   // The sting wind is 250 ms. Its first undamaged key has 60 ms
   // before the two full samples leading to the opening at contact.
   const lead=clip==='Chest'?3:clip==='Chunk'?1:0;
   const i=lead+Math.floor((a.t-a.wind+1e-7)/step);
   if(i>=0&&i<lead)return body(clip,i);
  }
  if(a?.kind==='down'||c.turn==='down'){
   const front=c.faceDown;
   if(!a)return body(front?(wounded(c)?'Pool':'Prone'):'Supine',0);
   const count=front?6:10;
   return body(front?'Forward':'Back',Math.min(count-1,Math.floor(count*a.t/a.span)));
  }
  if(a?.motion)return attack(a);
  return null;
 }
 function overlay(g,skin,layer,h,alpha=1){
  const [page,u,v,w,a,ox,oy,scale]=layer,s=h/232.5*scale;
  g.save();g.globalAlpha*=alpha;
  combatPages.blit(g,sheets[page],u,v,w,a,-ox*s,-oy*s,w*s,a*s);
  g.restore();
 }
 function shade(g,skin,row,pose,h){
  if(pose.startsWith('melee/')){
   window.actorGround2274(g,()=>drawMelee(g,skin,row,pose,0,0,h,1));
   return true;
  }
  if(pose[0]==='@'&&window.actorTakes.native(skin,pose))pose=pose.slice(1);
  if(pose[0]==='@')return window.actorGround2274(g,()=>window.actorTakes.draw(g,skin,row,pose,0,0,h,true));
  const cell=humanLayers[skin]?.shadows[pose]?.[row];
  if(!cell)return false;
  window.actorGround2274(g,()=>overlay(g,skin,cell,h));return true;
 }
 function discharge(g,skin,row,pose,h,a){
  if(!a?.contact||a.result?.fumble)return;
  if(a.kind==='npcShoot'){
   if(emit(a)>=.08||goods[a.weapon]?.weapon?.energy)return;
   const light=humanLayers[skin]?.lights[pose]?.[row];
   if(light)overlay(g,skin,light,h,reduced?.28:1);
   return;
  }
  if(a.kind!=='pistol')return;
  if(pose.startsWith('@heavy/Flame:')){
   window.actorTakes.jet(g,a,skin,row,pose,h,origin());
   return;
  }
  if(pose.startsWith('@heavy/Burst:')||pose.startsWith('@heavy/Single:')||pose.startsWith('@minigun/Burst:')){
   if(Number(pose.split(':')[1])<2*a.mode.shots)window.actorTakes.discharge(g,skin,row,pose,h);
   return;
  }
  if(pose.startsWith('@rocketLauncher/Launch:')){
   window.actorTakes.discharge(g,skin,row,pose,h);
   return;
  }
  if(goods[a.mode.weapon].weapon.energy)return;
  if(pose[0]==='@'&&window.actorTakes.native(skin,pose))pose=pose.slice(1);
  if(pose[0]==='@'){
   if(emit(a)<.08)window.actorTakes.discharge(g,skin,row,pose,h);
   return;
  }
  const cell=humanLayers[skin]?.lights[pose]?.[row];
  if(cell&&emit(a)<.08)overlay(g,skin,cell,h,reduced?.28:1);
 }
 function stage(lab,x,y,height){
  const heavy=lab.skin==='T51b',scale=heavy?1.09:1;
  const h=height*(heavy?1:.94),ppm=h*(heavy?164:170)/310;
  if(lab.ladder){
   const a=(150-60*lab.row)*Math.PI/180;
   const step=.425,top=heavy?1.681:1.775;
   const p=(l,z)=>[x+ppm*scale*(-Math.cos(a)*l+Math.sin(a)*.289),
    y+ppm*scale*(.382683*(Math.sin(a)*l+Math.cos(a)*.289)-.92388*(z-lab.offset))];
   const bar=(a,b)=>{
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);
    ctx.lineWidth=ppm*.061;ctx.strokeStyle='#322820';ctx.stroke();
    ctx.lineWidth=ppm*.036;ctx.strokeStyle='#ab9074';ctx.stroke();
   };
   ctx.save();
   for(const l of [-.366,.366])bar(p(l,-.04),p(l,top+.94));
   for(let j=-4;j<=2;j++)bar(p(-.366,top+j*step),p(.366,top+j*step));
   ctx.restore();
   y+=(lab.offset*scale-lab.lift)*.92388*ppm;
  }
  drawCast(lab.skin,lab.row,lab.pose,x,y,h,true);
 }
 let demo=null;
 function reset(){demo=null;interrupt()}
 function tick(dt){
  if(!demo)return;
  demo.t+=dt;
  if(demo.t>=demo.sequence.length*.095&&!demo.terminal){reset();return}
 }
 function sample(){
  if(!demo)return null;
  const phase=Math.min(demo.sequence.length-1,demo.t/.095);
  const [clip,i,rise]=demo.sequence[Math.floor(phase)];
  // Keep the world root and locked hands on the very same sampled key.
  const lift=rise;
  const offset=clip==='LadderIn'?.85*(.5-.5*Math.cos(Math.PI*i/4)):.85;
  return {skin:demo.skin,row:demo.row,pose:body(clip,i),offset,lift:lift*(demo.skin==='T51b'?1.09:1),ladder:demo.ladder};
 }
 // Only a local QA URL opts into non-story actions. No buttons or hotkeys.
 if(location.protocol==='file:'&&new URLSearchParams(location.search).has('motionLab')){
  window.GateMotionLab={
   play(clip,skin=playerSkin(),row=1){
    if(!ready||state.room||inBattle()||modal.open||player.moving||gate18||motion20||!humanFrames[skin]||!Number.isInteger(row)||row<0||row>5)return false;
    const sequence=[],ladder=clip==='Climb';
    const append=(name,repeat=1,rise=0)=>{
     const list=humanFrames[skin]['body/'+name];
     if(!list)throw Error('Unknown human clip '+name);
     for(let n=0;n<repeat;n++)list.forEach((_,i)=>sequence.push([name,i,rise+(name==='Climb'?i*.10625:0)]));
    };
    if(ladder){append('LadderIn');append('Climb');append('LadderOut',1,.85)}
    else if(clip==='Back'||clip==='Forward'){
     append(clip);append(clip==='Back'?'Supine':'Prone',4);append(clip==='Back'?'RiseBack':'RiseChest');
    }else if(clip==='Pool'){append('Forward');append('Pool')}
    else append(clip);
    demo={row,skin,sequence,t:0,ladder,terminal:['Chest','Chunk','Pool','Prone','Supine'].includes(clip)};
    return true;
   },
   sample,stop:reset
  };
 }
 // A full-resolution modeled take owns both layers. The transfer actors
 // use the cast cache and never index the player body's pages.
 const modeled=/* modeled melee */null;
 const pages=new Map();
 function loadMelee(){
  if(!modeled)return;
  const jobs=[];
  for(const skin of ['Vault','Jacket','Leather','Metal','Combat']){
   for(const take of Object.values(modeled[skin])){
    // Keep compressed source images addressable during cold swaps. Avoid
    // retaining decoded pixel copies of a whole outfit.
    jobs.push(loadImage('Melee '+skin,take.src,60000).then(img=>{
     if(img.naturalWidth!==take.size[0]||img.naturalHeight!==take.size[1])
      throw Error('Invalid melee page '+take.src);
     pages.set(take,img);
    }));
   }
  }
  return Promise.all(jobs);
 }
 function drawMelee(g,skin,row,pose,x,y,h,layer){
  const [key,i]=pose.slice(6).split(':'),take=modeled[skin][key];
  const [u,v,w,b,ox,oy,ppm]=take.frames[i][row][layer],z=h*127.5/232.5/ppm;
  return g.drawImage(pages.get(take),u,v,w,b,x-ox*z,y-oy*z,w*z,b*z);
 }
 function classPortrait(skin,id){
  const f=family(id);
  if(!f||state.appearance)return;
  if(f==='free')return 0;
  if(['hammer','stick','knife'].includes(f)&&id!=='ripper'&&modeled?.[skin]?.[f+'/Idle'])
   return 'melee/'+f+'/Idle:0';
 }
 function meleeStrike(a){
  if(a.mode?.throwing)return 'Throw';
  const id=a.weapon;
  return (a.mode?.swing??(goods[id]?.verb==='SWING'||id==='throwingKnife'))?'Slash':'Thrust';
 }
 // Outside combat a successful hand reload has no paid action. Keep
 // this short cosmetic clock out of the save and cancel it on interruption.
 let exchange;
 function battery(){
  exchange={start:now,owner:state,slot:state.active};
 }
 function batteryPhase(id,a){
  if(id==='cattleProd'&&a?.kind==='reload')return a.t/a.span;
  if(!exchange)return;
  const t=(now-exchange.start)/.52;
  if(a||t<0||t>=1||player.moving||gate18||motion20||state!==exchange.owner||
     state.active!==exchange.slot||id!=='cattleProd'){exchange=null;return}
  return t;
 }
 function classPose(p,c,plain,g,m,meleeOnly=false){
  if(c.death||c.turn==='down'||c.action?.kind==='down'||state.appearance)return null;
  const a=c.action,skin=playerSkin(),bank=modeled?.[skin];
  const out=g?.gear&&g.elapsed<g.out;
  const id=g?.gear?(out?g.was:g.next):m?m.weapon:a?.mode?.weapon||held();
  const f=family(id);
  // Keep the dedicated Ripper selector first. The backup can use
  // the same restored armor page if its priority bank is unavailable.
  const df=!meleeOnly&&id==='ripper'&&a?.kind==='punch'&&a.mode?.thrust&&
   bank?.['knife/Thrust']?.frames.length===11;
  if(!id||id==='ripper'&&!df||meleeOnly&&!bank?.[f+'/Idle'])return null;
  if(f==='free')return m?m.pose:plain;
  // The existing paid order owns the contact time. Only map its two phases
  // to the matching source strip. The ground item is placed by landThrow.
  if(['hammer','stick','knife'].includes(f)){
   if(!bank?.[f+'/Idle'])return null;
   const pick=(clip,u,contact=false)=>{
    const key=f+'/'+clip,take=bank?.[key];
    if(!take)throw Error('Missing melee take '+skin+'/'+key);
    const n=take.frames.length;
    if(contact){
     const k=take.contact;
     u=(a.t<a.wind?k*a.t/a.wind:k+(n-k)*(a.t-a.wind)/(a.span-a.wind))/n;
    }
    return 'melee/'+key+':'+Math.max(0,Math.min(n-1,Math.floor(n*u+1e-7)));
   };
   if(g?.gear)return out?pick('Unequip',g.elapsed/g.out):pick('Equip',(g.elapsed-g.out)/(g.duration-g.out));
   if(m){
    const t=m.clock-m.step,tail=t-m.lead-m.frames/11;
    if(t<0)return pick('Walk',p.phase%1);
    if(m.lead&&t<m.lead)return pick('Unequip',t/m.lead);
    return m.lead&&tail>=0?pick('Equip',tail/m.lead):m.pose;
   }
   if(id==='cattleProd'){
    const phase=batteryPhase(id,a);
    if(phase!=null)return pick('Reload',phase);
   }
   if(a?.kind==='punch'&&a.mode?.weapon)
    return pick(a.mode.throwing?'Throw':a.mode.swing?'Slash':'Thrust',0,true);
   if(a?.reaction==='dodge')return pick('Dodge',(a.t-a.wind+.125)/.5);
   if(p.moving)return pick('Walk',p.phase%1);
   if(plain)return plain;
   const take=bank[f+'/Idle'];
   let t=Math.floor(now*1000)%11270;
   for(let i=0;i<take.ms.length;i++){
    t-=take.ms[i];
    if(t<0)return 'melee/'+f+'/Idle:'+i;
   }
   return pick('Idle',0);
  }
  if(g?.gear||m)return null;
  // Legacy alias attacks retain their paid duration, including single-shot
  // SMGs. Never fall through to numeric pistol keys for a different bank.
  if(a?.kind==='pistol'&&!a.motion&&(f==='smg10'||f==='huntingRifle')){
   const high=a.high?'High':'',up='Raise'+high,fire='Fire'+high;
   const key=(k,u)=>frame(id,k,Math.max(0,Math.min(humanFrames[skin][f+'/'+k].length-1,Math.floor(u*humanFrames[skin][f+'/'+k].length))));
   if(a.t<a.wind)return key(up,a.t/a.wind);
   const t=(a.t-a.wind)/(a.span-a.wind);
   return t<.65?key(fire,t/.65):key(up,(1-t)/.35);
  }
  if(['minigun','heavy'].includes(f))return plain||0;
  return null;
 }
 return {classPose,battery,batteryPhase,meleeStrike,classPortrait,modeled,settle,alreadyDown,ordinary,beginFall,falling,shadeFall,gait,runningPages,readyPages,shotLayers,legacy,recoil,guardPose,guardMuzzle,dress,equipped,load,draw,ground,runStep,runPose,runShift,cancelRoute,lethal,wounded,shotDeath,shotOutcome,shotPose,corpseDepth,shade,discharge,stance,family,carry,beginStep,finishStep,interrupt,restPose,pistol,stage,thrustClip,held,duration,frame,authored,walk,equip,idle,swap,timing,attack,emit,point,flight,actionPose,reset,sample,tick,get demo(){return demo}};
})();

// Prepare only pages relevant to this district, off the combat path. Page
// coordinates, weapon timing, close-ups and source atlases stay unchanged.
const combatPages=(()=>{
  // Packed pages are already sampled at the world scale. Loading their
  // headers alongside the art leaves the browser free to evict decoded
  // pixels. Reconstructing a missing tile only touches a small WebP.
  const indexed=new WeakMap(), sources=new Map();
  const packed=window.GATE_PLAY_PAGES;
  let hits=0,misses=0,tiles=0;
  async function load(){
    if(!packed)return;
    const pending=[];
    for(const [names,cells,urls] of packed){
      const bank={cells,images:[]};
      for(const key of names)sources.set(key,bank);
      for(const url of urls){
        const i=bank.images.length;
        bank.images.push(null);
        pending.push(loadImage('World tile '+tiles++,url,60000,{lowPriority:true}).then(im=>bank.images[i]=im));
      }
    }
    packed.length=0;
    await Promise.all(pending);
  }
  function bind(name,img){
    const bank=sources.get(name);
    if(bank)indexed.set(img,bank);
  }
  const budget=(window.mapperFidelity==='compact'||navigator.deviceMemory&&navigator.deviceMemory<=4?80:176)*1048576;
  const pages=new Map();
  let wanted=new Map(),last='',running=false,bytes=0,created=0,retired=0;
  function discard(im,bm){
    bytes-=4*bm.width*bm.height;pages.delete(im);bm.close();retired++;
  }
  const wait=()=>new Promise(resolve=>typeof requestIdleCallback==='function'?
    // A busy street may not have an idle slice for several seconds.
    // With worker decoding one pending local read can safely start sooner.
    requestIdleCallback(()=>resolve(),{timeout:window.mapperDistrict?.pages?55:350}):setTimeout(resolve,24));
  async function fill(){
    if(running)return;
    running=true;
    try{
      while(true){
        const entry=[...wanted].find(([im])=>!pages.has(im));
        if(!entry)break;
        const [im,[w,h]]=entry;
        if(ready)await wait();
        if(!wanted.has(im))continue;
        try{
          // Decode data URLs from bytes rather than synchronously rasterizing
          // the full 4K source image onto the scene's canvas.
          // In a connected project, changing regions can queue several large
          // character banks. Resizing an HTMLImageElement here is synchronous
          // in Chromium. A local Blob lets the decoder do that work off-thread.
          let src=im;
          if(im.src.startsWith('data:'))src=await (await fetch(im.src)).blob();
          else if((location.protocol==='http:'||location.protocol==='https:')&&im.src.startsWith(location.origin+'/')){
            const response=await fetch(im.src,{mode:'same-origin',cache:'force-cache'});
            if(!response.ok)throw Error('Unavailable local combat page');
            src=await response.blob();
            if(!wanted.has(im))continue;
          }
          if(src===im&&im.decode)await im.decode();
          const sizeOptions={resizeWidth:w,resizeHeight:h,resizeQuality:'high'};
          const bm=await (window.mapperPage&&src!==im?window.mapperPage(src,sizeOptions):createImageBitmap(src,sizeOptions));
          if(!wanted.has(im)){bm.close();continue}
          // Retain a neighboring crew's combat poses until another active
          // crew actually needs the space. A prepared native donor or head
          // is already available at a higher resolution in the field cache.
          const size=4*bm.width*bm.height;
          for(const [source,old] of pages){
            if(bytes+size<=budget)break;
            if(!wanted.has(source))discard(source,old);
          }
          pages.set(im,bm);bytes+=size;created++;
        }catch{wanted.delete(im)} // Ordinary drawImage remains the fallback.
      }
    }finally{running=false}
  }
  function plan(){
    if(window.mapperFidelity==='source'||packed||typeof createImageBitmap!=='function'||!ready||!state||!art.cast)return;
    const zone=window.ACTIVE_ZONE_ID,skin=playerSkin(),item=handAction(state),cp=state.companion;
    const key=[zone,skin,item,cp?.id,cp?.weapon,state.story?.day].join('/');
    if(key===last)return;
    last=key;
    const next=new Map();let used=0;
    function add(im,scale=.5){
      if(!im?.naturalWidth||next.has(im))return;
      const w=Math.ceil(im.naturalWidth*scale),h=Math.ceil(im.naturalHeight*scale);
      if(used+4*w*h>budget)return;
      used+=4*w*h;next.set(im,[w,h]);
    }
    function weapon(s,id){
      if(humanFrames[s]&&maleMotion.authored(id))maleMotion.readyPages(s,id,add,s===skin&&id===item);
    }
    weapon(skin,item);
    add(art.cast[skin],.5);
    // The fitter and clerk start patrols before the cold weapon queue
    // drains. Request their usual field pages first at the same resolution.
    if(zone==='processingGate'&&window.mapperDistrict)
      for(const w of crew)if(w.appearance)add(art.cast[w.skin]);
    add(art.reactions[skin],.44);
    if(cp){
      weapon(cp.skin,cp.weapon);
      if(cp.skin)add(art.cast[cp.skin],.5);
    }
    const actors=Object.values(state.npcCombat||{}).filter(t=>t.zoneId===zone&&!t.dead);
    const zoneDef=window.SERVANTS_ZONES?.[zone];
    const zoneSkins=new Set();
    if(zone==='processingGate'){
      if(npc?.skin)zoneSkins.add(npc.skin);
      if(typeof walker19==='object'&&walker19?.skin)zoneSkins.add(walker19.skin);
      if(typeof crew==='object'&&Array.isArray(crew))for(const w of crew)if(w?.skin)zoneSkins.add(w.skin);
      zoneSkins.add('Jacket');
      if(art.rad)add(art.rad,.5);
    }else if(zoneDef?.zoneActors){
      for(const a of zoneDef.zoneActors){
        if(a.hiddenWhen&&a.hiddenWhen())continue;
        if(a.showWhen&&!a.showWhen())continue;
        if(a.skin)zoneSkins.add(a.skin);
      }
    }
    for(const t of actors){
      if(t.skin)zoneSkins.add(t.skin);
      if(t.skin==='Combat')weapon(t.skin,t.weapon);
    }
    if(!window.mapperSession){
      for(const t of actors)if(t.appearance)add(Appearance.page(t.appearance),.52);
      if(zoneDef?.zoneActors)for(const a of zoneDef.zoneActors)if(a.appearance)add(Appearance.page(a.appearance),.52);
    }
    for(const t of actors)if(t.skin!=='Combat')weapon(t.skin,t.weapon);
    if(!maleMotion.authored(item))add(art.strikes[skin]);
    for(const s of zoneSkins){
      if(s==='Radscorpion'){if(art.rad)add(art.rad,.5);}
      else if(typeof cityCast==='object'&&cityCast.has(s)){add(cityCast.page(s),.5);}
      else if(art.cast[s]){add(art.cast[s],.5);}
    }
    if(typeof yardDog==='object'&&yardDog.here?.()){const dp=yardDog.page?.();if(dp)add(dp,.5);}
    for(const im of next.keys()){
      const bm=pages.get(im);
      if(bm){pages.delete(im);pages.set(im,bm)}
    }
    wanted=next;fill();
    window.mapperSession?.api.warmMotion?.();
  }
  function blit(g,img,u,v,w,h,x,y,dw,dh){
    // Appearance.target receives the original coordinates. Its donor and
    // head blits come back through here with a real canvas context.
    if(!g.canvas)return g.drawImage(img,u,v,w,h,x,y,dw,dh);
    if(packed && armorSize<=164){
      const bank=indexed.get(img);
      const src=bank?.cells[u+','+v+','+w+','+h];
      if(src){
        const [i,a,b,c,d]=src;
        hits++;
        return g.drawImage(bank.images[i],a,b,c,d,x,y,dw,dh);
      }
      misses++;
    }
    if(window.mapperSession?.bitmaps?.blit(g,img,u,v,w,h,x,y,dw,dh))return;
    const bm=pages.get(img);
    if(!bm||armorSize>164){
      // A district can share the incoming cast cache through the handoff.
      // Keep the ordinary resident page and original source as fallbacks.
      const arriving=!window.mapperSession&&window.mapperDistrict;
      if(arriving&&arriving.id===window.ACTIVE_ZONE_ID&&arriving.pages.blit(g,img,u,v,w,h,x,y,dw,dh))return;
      return g.drawImage(img,u,v,w,h,x,y,dw,dh);
    }
    const sx=bm.width/img.naturalWidth,sy=bm.height/img.naturalHeight;
    g.drawImage(bm,u*sx,v*sy,w*sx,h*sy,x,y,dw,dh);
  }
  // Direct map starts know the held item before the first game frame.
  // Seed the regular bounded page cache while other character banks load.
  function prime(im,scale){
    if(ready||packed||!im?.naturalWidth||typeof createImageBitmap!=='function')return;
    const w=Math.ceil(im.naturalWidth*scale),h=Math.ceil(im.naturalHeight*scale);
    let used=4*w*h;
    for(const [a,b] of wanted.values())used+=4*a*b;
    if(used<=budget){wanted.set(im,[w,h]);fill()}
  }
  return {load,bind,plan,prime,blit,revision:()=>created+retired,stats:()=>({tiles,hits,misses,pages:pages.size,planned:wanted.size,bytes,budget,running,created,retired})};
})();
