'use strict';
// The private registration adds only artwork. All ages come from existing
// combat clocks. A missing plate keeps the previous presentation.
function fieldClips(data){
 if(data.cast&&typeof registeredCast==='function')window.castMotion=registeredCast(data);
 const pending=new Map(),ready=new Map(),active=new Map(),rests=new Map();
 function load(take){
  if(!take)return;
  // Plasma and fire share the charred fall. Refresh a resident page
  // before decoding its other possible outcome, or the three-page
  // queue can evict the very branch requested for the next contact.
  if(active.has(take)){
   active.delete(take);
   active.set(take,true);
  }
  if(!pending.has(take))pending.set(take,(async()=>{
   try{
    const image=await loadImage('Contact '+take.size.join('x'),take.src,45000,{lowPriority:true});
    if(image.naturalWidth!==take.size[0]||image.naturalHeight!==take.size[1])return;
    ready.set(take,image);
    if(take.ending){
     // Only the last pose is needed by distant corpses. Release older
     // full pages after a bounded number of distinct target changes.
     active.set(take,true);
     while(active.size>3){
      const cold=active.keys().next().value;
      active.delete(cold);ready.delete(cold);pending.delete(cold);
     }
    }
   }catch{
    // Optional presentation, including old regional bundles.
   }
  })());
  return pending.get(take);
 }
 const prepare=()=>Promise.all([...Object.values(data.floors),...Object.values(data.lair||{}),
  ...Object.values(data.canine||{}),data.roll,data.impact].map(load).concat(window.actorTakes?.readyRocket?.()));
 function rolling(row,i){
  const page=ready.get(data.roll);
  if(!page||row<1||row>4)return;
  const frame=data.roll.frames[i]?.[row];
  if(frame)return {frame,page,name:'fall',i,mirror:false};
 }
 function draw(g,image,cell,x,y,s){
  const [u,v,w,h,dx,dy]=cell;
  if(g.canvas&&window.mapperSession?.bitmaps?.blit(
      g,image,u,v,w,h,x-dx*s,y-dy*s,w*s,h*s))return;
  g.drawImage(image,u,v,w,h,x-dx*s,y-dy*s,w*s,h*s);
 }
 function spread(g,stain,d,x,y,s,age){
  if(reduced||!(age>=0&&age<.285))return false;
  const take=data.floors[stain],image=ready.get(take);
  if(!image)return false;
  const frame=Math.min(2,Math.floor((age+1e-7)/.095));
  draw(g,image,take.frames[frame][d],x,y,s);
  return true;
 }
 // 104-17 is a still. The rat's existing final layer is the fifth
 // exposure of 120-12. Both draw behind the native shadow and actor.
 function den(g,name,d,x,y,k,age){
  const take=data.lair?.[name],page=ready.get(take);
  if(!page)return;
  const frame=name==='Dog'?0:Math.floor((age-.32+1e-7)/.08);
  if(name==='Rat'&&frame>=4)return 4;
  const tile=take.frames[frame]?.[d];
  if(!tile)return;
  draw(g,page,tile,x,y,k);
  return frame;
 }
 // A lethal aimed hit may apply KO in the very same wound. Keep
 // that result. Only the pre-contact stance determines the landing.
 const upright=new WeakSet();
 function knockout(t){
  if(t.isNpc&&!t.dead&&t.hp===0&&!t.prone&&!t.downed&&!t.ko&&
     (data.city?.[t.skin]||data.endings?.[t.skin])&&!t.isRat&&!t.isDog)upright.add(t);
 }
 function wasStanding(t){
  return t.dead&&!t.prone&&(upright.has(t)||!!(t.terminalPose||t.death?.terminalPose));
 }
 function standing(t){
  return t&&!t.isDog&&!t.isRat&&!t.prone&&(!(t.ko>0)||wasStanding(t));
 }
 // These are original game plates with their own appearance masks.
 // A transferred sheet never inherits a mask from the source actor.
 function native(t,key){
  if(!standing(t))return;
  const vault=t.skin==='Vault';
  const count=key==='Chunk'||(vault&&key==='Ripped')?22:
    key==='Chest'||vault&&key==='Explode'?19:0;
  if(!count)return;
  const pose='body/'+key,frames=humanFrames[t.skin]?.[pose];
  if(frames?.length!==count)return;
  const id=Appearance.clean(t.appearance);
  if(id){
   const index=typeof identityIndex!=='undefined'&&identityIndex[t.skin];
   if(!index||!frames.every((_,i)=>index[pose+':'+i]?.length===12))return;
  }
  return {native:true,frames,pose,id};
 }
 // Supplied rat strips 120-6, 8 and 11 have identical cells.
 // Only the aliases needed by the existing resolved hit selector apply.
 const nest=data.endings?.Rat;
 const burrow=nest?.Chunk&&{...nest,Ripped:nest.Chunk,Explode:nest.Chunk};
 function supported(t){
  if(t?.isRat)return t.skin==='Rat'&&!t.prone&&!t.ko?burrow:undefined;
  if(!standing(t)||Appearance.clean(t.appearance))return;
  return data.endings?.[t.skin];
 }
 // Presentation only. The original strips distinguish contact, fall and
 // terminal exposure. Use the resolved, post-armor damage once. An EMP
 // grenade is not an electrical shot. Never turn it into a pulse weapon.
 const energyStrips={
  laser:['Chopped','Chopped'],
  fire:['Crispyfall','Burnout'],
  plasma:['Crispyfall','Meltdown'],
  electrical:['ElectricFall','ElectricAsh']
 };
 const energyFor=w=>w?.capacity&&!w.throwOnly&&Object.hasOwn(energyStrips,w.energy)
  ?energyStrips[w.energy]:null;
 function selectEnergy(w,damage,bloody){
  const pair=energyFor(w);
  if(!pair||!Number.isFinite(damage)||damage<=0||(!bloody&&damage<15))return;
  // A burning stride has no stationary endpoint. Do not move a corpse
  // off its resolved hex to create a route for a running animation.
  return pair[Number(bloody||damage>=45)];
 }
 function prepareEnergy(bank,pair){
  return Promise.all([...new Set(pair)].map(key=>load(bank?.[key])));
 }
 // The radius here is for speculative reads only. Damage still uses
 // the live trace, occupants and position at the time of detonation.
 function primeRocket(people){
  const pages=new Set();
  for(const t of people){
   const take=supported(t===player?{skin:playerSkin(),appearance:state.appearance}:t)?.Explode;
   if(take)pages.add(take);
  }
  return Promise.all([readyBlast(),...Array.from(pages).slice(0,3).map(load)]);
 }
 function primeArea(center){
  const jobs=[readyBlast()],seen=new Set();
  const direct=center?.isNpc&&!center.dead&&supported(center)?.Explode;
  if(direct){seen.add(direct);jobs.push(load(direct))}
  if(center)for(const target of Object.values(state.npcCombat||{})){
   if(target.zoneId!==window.ACTIVE_ZONE_ID||target.dead||target.hp<=0||
      Math.hypot(target.x-center.x,target.y-center.y)>2*HEX_DX)continue;
   const page=supported(target)?.Explode;
   if(!page||seen.has(page))continue;
   seen.add(page);jobs.push(load(page));
   if(seen.size===3)break;
  }
  return Promise.all(jobs);
 }
 // The bottle uses the two stationary fire outcomes at lower damage
 // thresholds. Its current splash roll cannot exceed 13 after scaling.
 // Read the corresponding page, without predicting a fatal result.
 function warmBottle(center){
  const mess=hasTrait21('bloodyMess'),keys=energyStrips.fire;
  const pages=new Set();
  function add(t,k){
   const take=supported(t)?.[keys[k]];
   if(take&&pages.size<3)pages.add(take);
  }
  if(center?.isNpc&&!center.dead){
   if(!mess)add(center,0);
   add(center,1);
  }
  if(center)for(const t of Object.values(state.npcCombat||{})){
   if(t===center||t.zoneId!==window.ACTIVE_ZONE_ID||t.dead||t.hp<=0||
      Math.hypot(t.x-center.x,t.y-center.y)>2*HEX_DX)continue;
   add(t,Number(mess));
  }
  return Promise.all([...pages].map(load));
 }
 function burn(t,id,damage){
  if(id!=='molotov'||goods[id]?.weapon?.energy!=='fire'||!t.isNpc||!t.dead||
     t.death||t.hp!==0||!Number.isFinite(damage)||damage<=0)return;
  const mess=hasTrait21('bloodyMess');
  if(mess||damage>=5)commit(t,energyStrips.fire[Number(mess||damage>=15)]);
 }
 function prime(t,id){
  if(t?.isNpc)window.castMotion?.resident(t);
  if(!reduced&&t?.isNpc&&t.weapon&&!t.dead&&
     ['huntingRifle','smg10'].includes(maleMotion.family(t.weapon))){
   window.actorTakes?.prepare(t.skin,t.weapon);
  }
  if(id==='molotov'&&goods[id]?.weapon?.energy==='fire'){
   return Promise.all([warmBottle(t),t?.roadDog?load(data.trail):null]);
  }
  if(goods[id]?.weapon?.throwOnly&&goods[id].weapon.energy==='explode'){
   return Promise.all([primeArea(t),t?.roadDog?load(data.trail):null]);
  }
  if(t?.roadDog){
   const watch=load(data.trail);
   return id==='rocketLauncher'?Promise.all([watch,readyBlast()]):watch;
  }
  if(id==='rocketLauncher'){
   const direct=t?.isNpc&&!t.dead&&supported(t)?.Explode;
   return direct?Promise.all([readyBlast(),load(direct)]):readyBlast();
  }
  if(!t?.isNpc||t.dead)return;
  const bank=supported(t);
  if(!bank)return;
  const w=goods[id]?.weapon;
  // Report every requested page to callers that prepare a replay.
  // Live attacks issue these reads without waiting on the promise.
  let chest;
  if(hasTrait21('bloodyMess')&&bank.Chest&&((w&&!w.capacity)||unarmed(id))){
   chest=load(bank.Chest);
   if(w?.throwOnly)return chest;
  }
  const pair=energyFor(w);
  if(pair)return prepareEnergy(bank,pair);
  if(bank.Chest&&w?.capacity&&!w.energy)chest=load(bank.Chest);
  if(!['smg10','combatShotgun','huntingRifle'].includes(id)){
   const weapon=goods[id]?.weapon;
   const melee=id==='punch'||id==='kick'||(weapon&&!weapon.throwOnly&&!weapon.capacity);
   if((!melee&&!weapon?.capacity)||weapon?.energy)return chest;
   const chunk=bank.Chunk&&hasTrait21('bloodyMess')?load(bank.Chunk):null;
   if(weapon?.burst&&bank.Ripped)return Promise.all([load(bank.Ripped),chunk,chest]);
   return chest?Promise.all([chunk,chest]):chunk;
  }
  const jobs=[load(bank.Ripped),chest];
  if(hasTrait21('bloodyMess')){
   jobs.push(load(bank.Explode));
   if(bank.Chunk)jobs.push(load(bank.Chunk));
  }
  return Promise.all(jobs);
 }
 // Already-resolved explosive splash or trap fatalities only. Keep the
 // first page until landing so another victim cannot evict it mid-fall.
 const playing=new WeakMap();
 // Like its normal side pose, each native 104 ending is a six-column
 // still. Keep it outside the humanoid fall clock and ordinary pool.
 function dogRest(t){
  if(!t?.isDog||!t.dead||t.skin!=='Dog'||t.hp!==0)return;
  const pose=t.terminalPose??t.death?.terminalPose;
  const take=data.canine?.[pose],page=ready.get(take);
  if(!page)return;
  const d=t.dir??1,layers=take.frames[0][d];
  if(layers)return {page,layers,pose,key:0,d};
 }
 function commit(t,clip){
  if(t.isDog){
   if(t.skin==='Dog'&&t.dead&&t.hp===0&&ready.has(data.canine?.[clip]))t.terminalPose=clip;
   return;
  }
  const take=supported(t)?.[clip];
  if(!take||!ready.has(take))return;
  playing.set(t,ready.get(take));
  t.terminalPose=clip;
 }
 // The party attack has its own settled hit record, not a player roll.
 // Only a confirmed multi-hit burst can use this strip. Leave the
 // protagonist's traits and the companion's ammunition and cue alone.
 const burstClass=id=>id==='smg10'||id==='combatShotgun';
 function cover(cp,hostiles){
  if(!cp||cp.dead||cp.downed||cp.tactic==='passive')return;
  const pair=energyFor(goods[cp.weapon]?.weapon);
  if(pair){
   const t=hostiles.find(t=>t.isNpc&&!t.dead&&supported(t));
   return t&&prepareEnergy(supported(t),pair);
  }
  if(!burstClass(cp.weapon))return;
  const pages=new Set();
  for(const t of hostiles){
   if(t.isNpc&&!t.dead){
    const page=supported(t)?.Ripped;
    if(page)pages.add(page);
   }
   if(pages.size>=2)break;
  }
  return Promise.all([...pages].map(load));
 }
 function covered(t,weapon,result,hp){
  if(!t.isNpc||!t.dead||t.hp!==0||t.death||!result?.hit||result.fumble||
     !(hp>0&&result.damage>=hp))return;
  const clip=selectEnergy(goods[weapon]?.weapon,result.damage,false);
  if(clip)return commit(t,clip);
  if(!burstClass(weapon)||!(result.hits>=2))return;
  if(native(t,'Ripped'))t.terminalPose='Ripped';
  else commit(t,'Ripped');
 }
 function fragment(t){
  if(!t.dead||!t.isNpc||t.hp!==0||t.death)return;
  if(native(t,'Explode'))t.terminalPose='Explode';
  else commit(t,'Explode');
 }
 function finish(t,a,hp,cue){
  if(!t.dead||t.death||t.hp!==0||!t.isNpc)return;
  const hit=a.result;
  if(!a.contact||!hit?.hit||hit.fumble||!(hp>0&&hit.damage>=hp))return;
  // mode18 supplies the damage class to the armor calculation. A
  // primary target's hit can omit damageType. Match the existing splash
  // ending only on a confirmed lethal crossing in that same class.
  if(a.mode?.energy==='explode'&&goods[a.mode.weapon]?.weapon?.energy==='explode'&&
     (a.kind==='pistol'||a.mode.throwing))return fragment(t);
  if(a.mode?.throwing&&a.mode.energy==='fire'&&a.mode.weapon==='molotov')
   return burn(t,a.mode.weapon,hit.damage);
  // Canines have no kinetic burst sequence. Only the actual blast
  // above or a resolved cut below can change their existing still.
  const clip=!t.isDog&&maleMotion.shotOutcome(a,hp)?.clip;
  if(clip)return commit(t,clip);
  // Follow the actual critical cue. Never guess a fatal outcome from
  // the selected target, an animation key or a still-pending roll.
  const weapon=goods[a.mode?.weapon]?.weapon;
  if(a.kind==='pistol'&&!a.mode?.throwing&&!a.mode?.thrust&&weapon?.energy&&
     weapon.energy===a.mode?.energy){
   const ending=selectEnergy(weapon,hit.damage,hasTrait21('bloodyMess'));
   if(ending)return commit(t,ending);
  }
  if(cue==='deathBurst'&&a.kind==='pistol'&&a.mode?.burst&&weapon?.burst&&!weapon.energy&&hit.hits>=2){
   if(native(t,'Ripped'))t.terminalPose='Ripped';
   else commit(t,'Ripped');
   return;
  }
  const bullet=a.kind==='pistol'&&weapon?.capacity&&!a.mode.thrust;
  const melee=unarmed(a.kind)&&(!a.mode?.weapon||a.mode.thrust);
  // Keep the shot and critical-cue choices above the ordinary hole.
  // A lone round at the severe threshold uses the existing chest keys.
  const single=bullet&&!weapon.energy&&!a.mode.burst&&!a.mode.throwing&&
    (hit.hits??1)===1&&(hit.damage>=45||hasTrait21('bloodyMess'));
  const thrown=a.mode?.throwing&&weapon&&!weapon.capacity&&weapon.energy!=='explode';
  if(cue==='defeat'&&(single||((melee||thrown)&&hasTrait21('bloodyMess')))){
   if(native(t,'Chest'))t.terminalPose='Chest';
   else commit(t,'Chest');
   return;
  }
  if(cue!=='deathChunk'||!hit.critical||weapon?.energy||a.mode?.throwing||!(bullet||melee))return;
  if(supported(t)?.Chunk)return commit(t,'Chunk');
  if(native(t,'Chunk'))t.terminalPose='Chunk';
 }
 function takeFor(t){
  const key=t.terminalPose??t.death?.terminalPose;
  if(typeof key!=='string')return;
  const bank=supported(t);
  if(bank&&Object.hasOwn(bank,key))return bank[key];
  return native(t,key);
 }
 // Chunk opens on key one. Key zero belongs before contact in the
 // existing player event. Use the same 95 ms clock for survivors' views.
 function first(t){
  const key=t.terminalPose??t.death?.terminalPose;
  return key==='Chunk'?1:key==='Chest'?3:0;
 }
 function endTime(t){
  const take=takeFor(t);
  if(take)return t.isRat ? .092*take.frames.length : .095*(take.frames.length-first(t));
 }
 function exposed(t,last){
  return reduced?last:Math.min(last,first(t)+Math.max(0,Math.floor(((t.fallT??10)+1e-7)/.095)));
 }
 function layersAt(take,i,d,owner){
  const last=take.frames.length-1;
  const id=i===last&&rests.get(take)?.[d];
  let image=id?.image||playing.get(owner)||ready.get(take);
  if(i===last)playing.delete(owner);
  if(!image){load(take);return false}
  let pair=id?.pair||take.frames[i][d];
  if(!id&&i===last){
   const tile=document.createElement('canvas');
   tile.width=Math.max(...pair.map(c=>c[2]))+8;
   tile.height=pair[0][3]+pair[1][3]+16;
   const context=tile.getContext('2d');
   let top=4;
   pair=pair.map(([u,v,w,a,...rest])=>{
    context.drawImage(image,u,v,w,a,4,top,w,a);
    const cell=[4,top,w,a,...rest];top+=a+8;
    return cell;
   });
   image=tile;
   if(!rests.has(take))rests.set(take,[]);
   rests.get(take)[d]={image,pair};
  }
  return {page:image,layers:pair};
 }
 function ratEnding(g,t,d,x,y,k){
  if(!t.dead||!t.isRat)return;
  const take=takeFor(t);
  if(!take||!nest||!Object.values(nest).includes(take))return;
  const last=take.frames.length-1;
  const i=reduced?last:Math.min(last,Math.max(0,Math.floor(((t.fallT??1)+1e-7)/.092)));
  const result=layersAt(take,i,d,t);
  if(!result)return;
  const {page,layers:[body,shadow]}=result;
  if(g===ctx)window.actorGround2274(g,()=>draw(g,page,shadow,x,y,k*2));
  draw(g,page,body,x,y,k);
  return {key:i,pose:t.terminalPose??t.death?.terminalPose,d};
 }
 function finalFrame(g,take,i,d,x,y,h,owner){
  const result=layersAt(take,i,d,owner);
  if(!result)return false;
  const {page:image,layers:pair}=result;
  const paint=cell=>draw(g,image,cell,Math.round(x),Math.round(y),h*170/310/cell[6]);
  window.actorGround2274(g,()=>paint(pair[1]));
  paint(pair[0]);
  return true;
 }
 // Player deaths in the other suits have an existing short defeat clock.
 // Keep the enemy attack, subsequent down action and modal unchanged. Only
 // select a complete, ready strip on a confirmed lethal hit.
 const volleys=new WeakMap();
 function incoming(id,clip){
  if(!burstClass(id)&&id!=='huntingRifle')return;
  const skin=playerSkin();
  if(!['Combat','Metal','Leather','Jacket'].includes(skin))return;
  return supported({skin,appearance:state.appearance})?.[clip];
 }
 function preparePlayer(id){
  const cast=window.castMotion?.anticipate(id);
  const native=prepareSuit(id);
  return cast?Promise.all([cast,native]):native;
 }
 function prepareSuit(id){
  const pair=energyFor(goods[id]?.weapon);
  if(pair)return prepareEnergy(supported({skin:playerSkin(),appearance:state.appearance}),pair);
  const burst=load(incoming(id,'Ripped'));
  if(!burst||id==='huntingRifle'||!hasTrait21('bloodyMess'))return burst;
  return Promise.all([burst,load(incoming(id,'Explode'))]);
 }
 function struck(a,hp,carrier=a){
  const c=state.combat,hit=a.result;
  if(c.death||state.hp!==0||!a.contact||!hit?.hit||hit.fumble||!(hp>0&&hit.damage>=hp))return;
  // District scorpions and armed spear attacks also use npcPunch.
  // Only a human fist can take the unarmed critical route.
  const source=a.attacker,skin=playerSkin();
  const fist=a.kind==='npcPunch'&&!a.weapon&&source?.isNpc&&!source.isDog&&!source.isRat&&
    source.skin!=='Radscorpion'&&(humanFrames[source.skin]||cityCast.has(source.skin))&&
    ['Vault','Combat','Metal','Leather','Jacket'].includes(skin);
  if(!fist&&a.kind!=='npcShoot')return;
  const appearance=Appearance.clean(state.appearance);
  const row=heading(player.dir,player.row);
  const weapon=goods[a.weapon]?.weapon;
  if(a.weapon==='rocketLauncher'&&hit.damageType==='explosive'){
   const take=supported({skin,appearance})?.Explode;
   if(take&&ready.has(take)){
    playing.set(c,ready.get(take));
    volleys.set(c,{take,clip:'Explode',attack:carrier,row,skin,appearance});
   }
   return;
  }
  // The existing Bloody Mess cue is decisive. Native plates use the
  // player's own masks and skip the pre-contact key as on a claw hit.
  if(hit.critical&&(fist||weapon?.capacity&&!weapon.energy)&&humanDeathSfx2274(null,a,hit)==='deathChunk'){
   const take=native({skin,appearance},'Chunk');
   if(take)volleys.set(c,{take,attack:a,row,skin,appearance});
   return;
  }
  if(fist)return;
  const energy=selectEnergy(weapon,hit.damage,false);
  if(energy){
   const take=supported({skin,appearance})?.[energy];
   if(take&&ready.has(take)){
    playing.set(c,ready.get(take));
    volleys.set(c,{take,clip:energy,attack:a,row,skin,appearance});
   }
   return;
  }
  // Vault also resolves a critical rifle or shotgun round with one hit.
  // Leave the ordinary single-hit fallback to the current guard.
  const clip=maleMotion.shotOutcome(a,hp)?.clip;
  const single=hit.hits===1&&hit.critical&&(a.weapon==='huntingRifle'||a.weapon==='combatShotgun');
  if(!(single||hit.hits>=2)||(clip!=='Ripped'&&clip!=='Explode'))return;
  const take=incoming(a.weapon,clip);
  if(!take||!ready.has(take))return;
  playing.set(c,ready.get(take));
  volleys.set(c,{take,clip,attack:a,row,skin,appearance});
 }
 function fallenPlayer(g,skin,row,x,y,h){
  const c=state.combat,entry=volleys.get(c);
  if(!entry||c.death||state.hp!==0||entry.skin!==skin||entry.row!==row||
     entry.appearance!==Appearance.clean(state.appearance))return;
  const {attack,take}=entry,a=c.action;
  const startTime=attack.rocketAt??attack.wind,before=attack.span-startTime,last=take.frames.length-1;
  let phase;
  if(a===attack)phase=(a.t-startTime)/(before+.67);
  else if(a?.kind==='down')phase=(before+a.t)/(before+a.span);
  else if(!a&&c.turn==='down')phase=1;
  else return;
  // No source timecodes. Fit every observed key in order into the
  // unchanged combined interval. The last cell holds under the dialog.
  const start=take.native?1:0;
  const i=reduced?last:Math.min(last,start+Math.floor(Math.max(0,phase)*(last+1-start)));
  const adapted=window.castMotion?.fallen(g,entry.clip||'Chunk',i,take.frames.length,row,x,y,h);
  if(adapted)return adapted.pose+':'+adapted.key;
  if(take.native){
   const key=take.pose+':'+i;
   drawCast(skin,row,key,x,y,h,true);
   return key;
  }
  if(finalFrame(g,take,i,row,x,y,h,c))return 'body/'+entry.clip+':'+i;
 }
 function terminal(g,t,x,y,h,row){
  const take=takeFor(t);
  if(!take)return false;
  const last=take.frames.length-1;
  const i=exposed(t,last),d=t.downDir??row;
  if(take.native){
   const pose=take.pose+':'+i;
   g.save();g.translate(Math.round(x),Math.round(y));
   maleMotion.shade(g,t.skin,d,pose,h);
   castFrame(g,t.skin,d,pose,0,0,h,take.id);
   g.restore();
   return true;
  }
  return finalFrame(g,take,i,d,x,y,h,t);
 }
 const falls=new WeakMap(),prepared=new Map();
 const cityFalls=skin=>!!data.city?.[skin]?.Back&&!!data.city[skin].Forward;
 function readyCity(skin){
  const set=data.city?.[skin];
  if(set&&!prepared.has(skin))prepared.set(skin,Promise.all(Object.values(set).map(load)));
  return prepared.get(skin);
 }
 function knock(a,t){
  if(!reduced&&t.prone&&data.city?.[t.skin]&&a.span>a.wind)falls.set(a,t);
 }
 // Use the existing silent idle interval. Stagger it by the same
 // position term as the city's quiet poses. No clock, save or RNG writes.
 const observing=new WeakMap();
 function resting(t,count){
  if(reduced||inBattle()||state.room||state.ending||t.dead||t.prone||
     t.hitT>0||t.attackPose||t.movingPose||t.ko||t.downed||t.weapon)return;
  const at=now+t.x*.03/1.55,cycle=Math.floor(at/14);
  const i=Math.floor((at-14*cycle)/.115);
  if(i>=count)return;
  const prev=observing.get(t);
  if(i===0)observing.set(t,{owner:state,cycle,last:now,x:t.x});
  else if(prev?.owner!==state||prev.cycle!==cycle||now-prev.last>.20||prev.x!==t.x)return;
  observing.get(t).last=now;
  return i;
 }
 function city(t,clip){
  const bank=data.city?.[t.skin];
  if(!bank)return;
  readyCity(t.skin);
  if(clip==='idle'&&bank.Survey&&!Appearance.clean(t.appearance)){
   const page=ready.get(bank.Survey);
   const key=page&&resting(t,bank.Survey.frames.length);
   if(Number.isInteger(key))return {page,layers:bank.Survey.frames[key][t.dir??2],pose:'Survey',key,floor:false};
  }
  if(!(t.dead||t.prone||t.ko||t.downed))return window.castMotion?.city(t,clip);
  const ending=t.dead&&takeFor(t);
  if(ending){
   const last=ending.frames.length-1;
   const key=exposed(t,last);
   const render=layersAt(ending,key,t.downDir??t.dir??2,t);
   if(render)return {...render,pose:t.terminalPose??t.death?.terminalPose,key,floor:false};
  }
  const action=state.combat.action,front=t.faceDown;
  const age=t.fallT??1;
  const rise=!t.dead&&action?.kind==='npcStand'&&action.attacker===t;
  const fall=!t.dead&&action&&falls.get(action)===t;
  let pose,u;
  if(rise){
   pose=front?'RiseChest':'RiseBack';u=action.t/action.span;
  }else{
   pose=front?'Forward':'Back';
   u=fall?(action.t-action.wind)/Math.min(.67,action.span-action.wind):
     t.dead&&standing(t)?age/.68:1;
  }
  const take=bank[pose],page=ready.get(take);
  if(!page)return;
  const n=take.frames.length;
  const key=clampCity(reduced?1:u,n);
  const layers=take.frames[key][t.downDir??t.dir??2];
  const floor=t.dead&&(u>=1||reduced);
  return {page,layers,pose,key,floor,age:age-(standing(t)?.68:0)};
 }
 function clampCity(u,n){return Math.min(n-1,Math.max(0,Math.floor(u*n)))}
 // Match the existing .22 second displacement. Keep it scoped to the
 // attack that earned it. A replacement action, load or cancellation
 // cannot move a new target. Never shift the hex or rotate the actor.
 const pushes=new WeakMap();
 function pushed(a,t,to){
  if(reduced||!a.arrived&&(!t.isNpc||t.isFoe||t.isRat||t.isDog||t.skin==='Radscorpion'))return;
  const span=Math.min(.22,a.span-a.t);
  if(span>0){
   if(!pushes.has(a))pushes.set(a,new WeakMap());
   pushes.get(a).set(t,{x:t.x-to.x,y:t.y-to.y,start:a.t,span});
  }
 }
 function displacement(t){
  const a=state.combat.action,p=pushes.get(a)?.get(t);
  if(!p||t.dead||a.t<p.start||a.t>=p.start+p.span)return;
  const u=1-(a.t-p.start)/p.span;
  return [p.x*u*u,p.y*u*u];
 }
 // The trail dog can reserve a retreat at impact. Select the reaction
 // before that reservation, but use its actual immediate facing to draw.
 // The courtyard dog's real run starts on the contact tick and wins.
 const approachSide=new WeakMap();
 function approach(a,t){
  if(data.trail&&t.roadDog)
   approachSide.set(a,counterReaction(true,t.dir??2,toward(player.x-t.x,player.y-t.y)));
 }
 function trailFrame(t){
  const a=state.combat.action,page=ready.get(data.trail);
  if(!page||!t.roadDog||t.dead||reduced||t.ko||t.prone||t.attackPose||
      a?.target!==t||a.wall||a.result?.fumble||!a.contact)return;
  if(t.movingPose&&!(t.escape&&t.escape.time===0&&
       t.x===t.escape.from.x&&t.y===t.escape.from.y))return;
  const age=a.t-a.wind;
  if(age<0||age>=.28||!approachSide.has(a))return;
  const pose=a.result?.hit?(approachSide.get(a)==='hit2'?'Hit2':'Hit'):
   unarmed(a.kind)&&!a.mode?.weapon?'Dodge':null;
  const frames=data.trail.rows[pose];
  if(!frames)return;
  const key=Math.min(frames.length-1,Math.floor(age*frames.length/.28));
  const layers=frames[key][t.dir??1];
  if(layers)return {page,layers,pose,key};
 }
 const readyBlast=()=>load(data.impact);
 // The existing grenade and rocket use the same explosive class and
 // radius. Keep the resolved grenade centre and the complete .52 window.
 // Bind once at contact so a delayed decode keeps the old drawing.
 const areas=new WeakSet();
 function area(packet){
  if(!reduced&&ready.has(data.impact))areas.add(packet);
 }
 function areaPlate(g,b){
  if(!areas.has(b)||b.t<0||b.t>=b.span)return -1;
  const key=Math.min(7,Math.floor((b.t+1e-7)*8/b.span));
  const r=data.impact.frames[key];
  draw(g,ready.get(data.impact),r,Math.round(b.x),Math.round(b.y)-16,armorSize*.94*170/310/r[6]);
  return key;
 }
 function detonation(g,a,x,y,age,scale=1){
  if(age<0||age>=.384||!data.impact||reduced||a.result?.fumble)return -1;
  const image=ready.get(data.impact);
  if(!image)return -1;
  const key=Math.min(7,Math.floor((age+1e-7)/.048));
  const r=data.impact.frames[key];
  draw(g,image,r,Math.round(x),Math.round(y),scale*armorSize*.94*170/310/r[6]);
  return key;
 }
 return {prepare,knockout,wasStanding,resting,spread,den,dogRest,ratEnding,prime,primeArea,fragment,burn,finish,endTime,terminal,readyCity,cityFalls,knock,city,pushed,displacement,
         cover,covered,preparePlayer,struck,fallenPlayer,
         readyBlast,primeRocket,area,areaPlate,detonation,approach,trailFrame,rolling};
}
