'use strict';
// The private stage appends this module to male.js and supplies the frame
// registry. An absent family, unsupported appearance or failed page load
// leaves pose18 in charge. No extra items, timers, saves or hit callbacks.
function registeredTakes(registry,styled=false){
 const supported=()=>!state.appearance||styled&&['A','B','C','D'].includes(state.appearance);
 // The Ripper still uses its dedicated equipped selector and the
 // registered contact clock. Its four armor banks share the restored DF.
 // styled announces support in this installation, independent of the active face.
 if(typeof maleMotion!=='undefined'){
  for(const skin of ['Jacket','Leather','Combat','Metal']){
   const take=maleMotion.modeled?.[skin]?.['knife/Thrust'];
   if(take&&registry[skin]?.['knife/Thrust'])
    registry[skin]['knife/Thrust']={...take,hit:take.contact};
  }
 }
 const ready=new Map(),pending=new Map(),failed=new Set();
 const clamp=(x,max)=>Math.max(0,Math.min(max,x));
 // Decode only the selected outfit and equipment. Old outfits are evicted
 // after a bounded set of swaps. Loading never owns a simulation clock.
 const thrown=new Set(['flare','fragGrenade','molotov','plasmaGrenade','pulseGrenade']);
 const group=id=>window.servantsHeldFamily(id)??maleMotion.family(id);
 const heavy=id=>group(id)==='heavy';
 const rotary=id=>group(id)==='minigun';
 // Native pages retain their registered rectangle, scale, ownership and
 // cache policy. The alias selects the matching appended body stencil.
 function carried(skin,pose){
  if(skin!=='Vault'||typeof pose!=='string'||!pose.startsWith('huntingRifle/'))return pose;
  return registry[skin]?.[pose.split(':')[0]]?.native?'@'+pose:pose;
 }
 function native(skin,pose){
  return pose[0]==='@'&&registry[skin]?.[pose.slice(1).split(':')[0]]?.native;
 }
 // Optional action pages acquire named slots on first use. Numeric
 // indices belong to the installed game, including its two terminal
 // sheets. The renderer, world queries and the compositor all need the
 // same source rectangle even while a different outfit is loading.
 function register(skin,name,take){
  if(take.page)return;
  const key='@'+name,slot='@'+skin+'/'+name;
  const table=humanFrames[skin],{shadows,lights}=humanLayers[skin];
  if(table[key]||Object.hasOwn(humanSheets,slot))throw Error('Occupied animation slot '+slot);
  const ppm=skin==='T51b'?123:127.5;
  const rect=r=>[slot,...r.slice(0,6),ppm/r[6]];
  const body=take.frames.map((row,i)=>{
   shadows[key+':'+i]=row.map(cell=>rect(cell[1]));
   if(row[0][2])lights[key+':'+i]=row.map(cell=>rect(cell[2]));
   return row.map(cell=>[slot,...cell[0].slice(0,6),...(cell[3]||[]).map(x=>x*ppm/cell[0][6])]);
  });
  humanSheets[slot]=take.src;
  table[key]=body;
  take.page=slot;
 }
 function release(skin,bank){
  for(const [name,take] of Object.entries(bank)){
   if(aim?.image===take.image)releaseAim();
   if(!take.page)continue;
   const key='@'+name,{shadows,lights}=humanLayers[skin];
   for(let i=0;i<take.frames.length;i++){
    delete shadows[key+':'+i];
    delete lights[key+':'+i];
   }
   delete humanFrames[skin][key];
   delete humanSheets[take.page];
  }
 }
 function activate(skin,name){
  const bank=ready.get(skin+'/'+name.split('/')[0]);
  const take=bank[name];
  if(!take.page)register(skin,name,take);
  return take;
 }
 function portraitPose(id){
  return id==='ripper'?'knife/Thrust':large(id)?group(id)+'/Idle':null;
 }
 function prepare(skin,id){
  if(!id||!Object.hasOwn(registry,skin))return;
  const fam=group(id),tag=skin+'/'+fam;
  if(ready.has(tag)||failed.has(tag))return;
  if(pending.has(tag))return pending.get(tag);
  const rows=Object.entries(registry[skin]).filter(([key,take])=>!take.native&&key.startsWith(fam+'/'));
  if(!rows.length){failed.add(tag);return}
  // Keep the inventory pose first. It owns the load and the diagnostic
  // name even when a draw or stow shares its page.
  const first=portraitPose(id);
  const index=rows.findIndex(([key])=>key===first);
  if(index>0)rows.unshift(...rows.splice(index,1));
  // Shared cuts live within this outfit and family. One in-flight decode
  // per source keeps aliases under the same eviction and failure policy.
  const pages=new Map();
  const jobs=rows.map(async ([key,{src,...take}])=>{
   if(!pages.has(src))pages.set(src,src===missile?.src&&missile.flight?missilePage():loadImage('Registered '+skin+' '+key,src,45000,{lowPriority:true}));
   const image=await pages.get(src);
   if(image.naturalWidth!==take.size[0]||image.naturalHeight!==take.size[1])throw Error('Unexpected plate size');
   return [key,{...take,src,image}];
  });
  const task=Promise.all(jobs).then(pairs=>{
   ready.set(tag,Object.fromEntries(pairs));
   while(ready.size>4){
    const oldest=ready.keys().next().value;
    release(oldest.split('/')[0],ready.get(oldest));
    ready.delete(oldest);
   }
  }).catch(()=>{failed.add(tag)}).finally(()=>pending.delete(tag));
  pending.set(tag,task);
  return task;
 }
 // In Act I a cold, full-resolution shoulder raise can otherwise decode
 // on the first attack frame. Only one active page and one job are needed.
 // The regional renderer owns its own cache. No draw ever awaits this.
 let aim,decoding=false;
 function releaseAim(){
  aim?.bitmap?.close();
  aim=null;
 }
 async function decodeAim(){
  if(decoding)return;
  decoding=true;
  try{
   while(aim&&!aim.attempted){
    const entry=aim;
    entry.attempted=true;
    const im=entry.image;
    try{
     const res=await fetch(im.src,{mode:'same-origin',cache:'force-cache'});
     if(!res.ok||entry!==aim)continue;
     const blob=await res.blob();
     if(entry!==aim)continue;
     const bitmap=await createImageBitmap(blob);
     if(entry!==aim||bitmap.width!==im.naturalWidth||bitmap.height!==im.naturalHeight)bitmap.close();
     else entry.bitmap=bitmap;
    }catch{ /* The original image remains available. */ }
   }
  }finally{decoding=false}
 }
 function prepareAim(skin,id,bank){
  if(window.mapperSession||typeof createImageBitmap!=='function'||skin!==playerSkin()||handAction(state)!==id)return;
  const image=bank[group(id)+'/Raise']?.image;
  if(!image||aim?.image===image||image.naturalWidth*image.naturalHeight>9600000||
     !/^https?:$/.test(location.protocol)||!image.src.startsWith(location.origin+'/'))return;
  releaseAim();
  aim={image,skin,id};
  decodeAim();
 }
 function available(skin,id){
  if(!id)return null;
  const tag=skin+'/'+group(id),set=ready.get(tag);
  if(!set){prepare(skin,id);return null}
  ready.delete(tag);
  ready.set(tag,set);
  if(large(id))prepareAim(skin,id,set);
  return set;
 }
 const key=(name,i)=>'@'+name+':'+i;
 function sample(bank,name,u){
  const n=bank[name].frames.length;
  return key(name,clamp(Math.floor(u*n+1e-7),n-1));
 }
 function attack(bank,name,a){
  // Map each side of the marked contact independently. In particular, the
  // contact frame survives an update that crosses wind exactly.
  const take=bank[name],hit=take.hit,ms=take.ms;
  const from=a.t<a.wind?0:hit,end=from===0?hit:ms.length;
  const phase=from===0?a.t/a.wind:(a.t-a.wind)/(a.span-a.wind);
  let clock=clamp(phase,1)*ms.slice(from,end).reduce((n,x)=>n+x,0);
  for(let i=from;i<end-1;i++){
   clock-=ms[i];
   if(clock<0)return key(name,i);
  }
  return key(name,end-1);
 }
 function blade(bank,p,c,plain){
  const a=c.action;
  // Both ordinary and aimed Ripper modes are Thrust. Height is only
  // the target landmark. The source slash has no equivalent command.
  if(a?.kind==='punch'&&a.mode?.weapon==='ripper'&&a.mode.thrust&&!a.mode.throwing){
   return attack(bank,'knife/Thrust',a);
  }
  if(maleMotion.held()!=='ripper'||a?.mode?.weapon==='ripper')return null;
  if(p.moving){
   if(p.running)return null;
   return key('knife/Walk',Math.floor(p.phase*(armorSize===96?16:8))%8);
  }
  if(plain)return null;
  // A motorized blade stays in the fist. The loose knife toss is unsuitable.
  return key('knife/Thrust',0);
 }
 // Only replace the reverse raise after the last recoil interval.
 // Classic 73 and 82 have their own return keys. Target elevation,
 // fumbles, burst emissions and the engine's end time stay independent.
 const lowering=new WeakMap();
 function lower(bank,skin,a){
  const m=a?.motion;
  if(a?.kind!=='pistol'||!m?.pulses||a.high||a.result?.fumble||reduced)return null;
  const family=group(a.mode?.weapon),clip=family+'/Lower';
  if(family!=='smg10'&&family!=='huntingRifle')return null;
  const post=Math.max(0,a.t-a.wind)-m.tail;
  const recovery=m.sm?.25:.22;
  if(post<recovery)return null;
  if(!lowering.has(a))lowering.set(a,bank?.[clip]?skin:null);
  if(lowering.get(a)!==skin||!bank?.[clip])return null;
  return sample(bank,clip,(post-recovery)/(m.raise*.068));
 }
 function shot(bank,a){
  // One 10 mm round at either target height, strip 74. Keep the four raised poses,
  // the single engine pulse, and every frame of the existing lowering.
  const single=a?.high?'smg10/SnapHigh':'smg10/Snap';
  if(a?.kind==='pistol'&&a.mode?.weapon==='smg10'&&!a.result?.fumble&&
     a.mode.shots===1&&!a.mode.burst&&a.motion?.pulses?.length===1&&bank[single]){
   const m=a.motion;
   if(a.t<m.raise*m.step)return null;
   if(a.t<a.wind)return key(single,0);
   let t=a.t-a.wind;
   const ms=bank[single].ms;
   const span=m.tail+.25;
   if(t>=span)return null;
   t*=ms.slice(1).reduce((x,y)=>x+y,0)/span;
   for(let i=1;i<5;i++){
    t-=ms[i];
    if(t<0)return key(single,i);
   }
   return key(single,4);
  }
  if(a?.kind!=='pistol'||!a.high||a.motion||a.energyHold||a.result?.fumble)return null;
  if(a.mode?.weapon!=='pistol'&&a.mode?.weapon!=='pistol223')return null;
  const name='pistol/Fire',take=bank[name];
  if(!take)return null;
  let delta=(a.t-a.wind)*1000+take.ms[0]+1e-6;
  if(delta<0)return null;
  for(let i=0;i<take.ms.length;i++){
   delta-=take.ms[i];
   if(delta<0)return key(name,i);
  }
  return null;
 }
 // Lock a cast to one registration, including the detached projectile.
 // If the first paint lacked a plate, finish that throw entirely in F04.
 const casts=new WeakMap(),thrusts=new WeakMap();
 function casting(a,bank,skin){
  if(!casts.has(a))casts.set(a,bank?.['spear/Cast']?skin:null);
  return casts.get(a)===skin&&!!bank?.['spear/Cast'];
 }
 function projectile(a,skin,row,base){
  if(casts.get(a)!==skin||!supported())return null;
  const take=ready.get(skin+'/spear')?.['spear/Cast'];
  if(!take)return null;
  const [cell,mark]=take.flight[row],z=armorSize*(skin==='T51b'?164:.94*170)/310;
  return {image:take.image,cell,scale:z/cell[6],tip:[base[0]+mark[0]*z,base[1]+mark[1]*z]};
 }
 // Keep one registration through a shot, including the screen position
 // from which F04 sends its existing packet. The held prop is inseparable
 // from the actor. Late arrivals wait until the next independent action.
 const firing=new WeakMap();
 function shoulder(a,bank,skin){
  if(!firing.has(a))firing.set(a,bank?.['rocketLauncher/Launch']?skin:null);
  if(firing.get(a)!==skin||!bank?.['rocketLauncher/Launch'])return null;
  if(a.t<a.wind){
   const k=Math.min(5,Math.floor(a.t*6/a.wind));
   return k<5?key('rocketLauncher/Raise',k):key('rocketLauncher/Launch',0);
  }
  const k=clamp(Math.floor((a.t-a.wind)*12/(a.span-a.wind)),11);
  return k<6?key('rocketLauncher/Launch',k+1):key('rocketLauncher/Lower',k-6);
 }
 const large=id=>id==='rocketLauncher'||heavy(id)||rotary(id);
 // Original 100 leads to 102, then 101 returns to carry. The burst
 // strip alternates six flashes and six dark cells. A shorter magazine
 // or the existing Shoot mode only exposes the available pulse pairs.
 function cluster(a,bank,skin){
  const name='minigun/Burst';
  if(!firing.has(a))firing.set(a,bank?.[name]?skin:null);
  if(firing.get(a)!==skin||!bank?.[name])return null;
  if(a.t<a.wind)return sample(bank,'minigun/Raise',a.t/a.wind);
  const count=2*Math.min(6,a.mode.shots);
  const age=a.t-a.wind+1e-7,span=a.span-a.wind;
  const beat=Math.min(.04,(span-.10)/count);
  if(beat<=0)return null;
  if(age<count*beat)return key(name,Math.floor(age/beat));
  return sample(bank,'minigun/Lower',(age-count*beat)/(span-count*beat));
 }
 function waist(a,bank,skin){
  const id=a.mode.weapon;
  const burst=heavy(id)&&id!=='flamer'&&a.mode.burst&&a.mode.shots>1;
  const strip='heavy'+(id==='flamer'?'/Flame':burst?'/Burst':'/Single');
  if(!firing.has(a))firing.set(a,bank?.[strip]?skin:null);
  if(firing.get(a)!==skin||!bank?.[strip])return null;
  if(a.t<a.wind)return sample(bank,'heavy/Raise',a.t/a.wind);
  const t=a.t-a.wind,span=a.span-a.wind;
  if(burst){
   // Keep all seven keys of 93 and all six keys of 91, including
   // both braced holds. In the 585ms window the third 40ms flash
   // straddles the 260ms cue. The first two start on their cues.
   const age=t+1e-7;
   if(age<.13)return key(strip,Math.floor(age/.065));
   if(age<.24)return key(strip,2+Math.floor((age-.13)/.055));
   const k=clamp(Math.floor((age-.24)/.04),8);
   return k<3?key(strip,k+4):key('heavy/Lower',k-3);
  }
  // The three luminous exposures of 94 occupy the original 260ms
  // packet interval. The last exposure has no flame.
  const beat=id==='flamer'?.26/3:.065;
  return t<4*beat?key(strip,Math.floor(t/beat)):
      sample(bank,'heavy/Lower',(t-4*beat)/(span-4*beat));
 }
 function streaming(a,skin=playerSkin()){
  return a.mode.weapon==='flamer'&&firing.get(a)===skin&&supported()&&
   !!ready.get(skin+'/heavy')?.['heavy/Flame'];
 }
 function jet(g,a,skin,row,pose,h,base){
  if(!streaming(a,skin))return;
  const shot=ready.get(skin+'/heavy')['heavy/Flame'];
  const [cell,,light,mark,grip,near]=shot.frames[Number(pose.split(':')[1])][row];
  if(!light)return;
  const size=h*((skin==='T51b'?164:170)/310)/cell[6];
  const x=mark[0]*size,y=mark[1]*size;
  const [tx,ty]=targetAimPoint(a.wall||a.target||activeTarget()||state.combat.foe,a.high,a.part);
  // Estimate distance along the projected bore using the shared
  // registered grip-to-vent length. Each close view is a new depth pass
  // of the same cloud, including the dark outer edge of strip 94.
  const d=Math.hypot(mark[0]-grip[0],mark[1]-grip[1]);
  const u=(mark[0]-grip[0])/d,v=(mark[1]-grip[1])/d;
  const range=Math.max(0,(tx-base[0]-x)*u+(ty-base[1]-y)*v)+(a.wall?0:.09*h);
  const metres=(shot.ventLength??1.129795)*range/(d*size);
  const which=metres<1.3?0:metres<2.55?1:metres<4?2:3;
  const volume=near?.[which]||light;
  // Retain the exact wall cut. Smoke can disperse around the target.
  const end=range+(!near||a.wall?0:.42*h);
  const endX=x+end*u,endY=y+end*v,limit=h*6;
  g.save();
  g.beginPath();
  g.moveTo(endX+v*limit,endY-u*limit);
  g.lineTo(endX-v*limit,endY+u*limit);
  g.lineTo(endX-(v+u)*limit,endY+(u-v)*limit);
  g.lineTo(endX+(v-u)*limit,endY-(u+v)*limit);
  g.closePath();g.clip();
  if(reduced)g.globalAlpha*=.28;
  blit(g,shot,volume,0,0,skin==='T51b'?h*164/170:h);
  g.restore();
 }
 function launcherPoint(skin,row,base,h){
  const pose=registry[skin]?.['rocketLauncher/Launch']?.frames?.[1]?.[row];
  if(!pose?.[3])return null;
  const [cell,,,mark]=pose,z=h*(skin==='T51b'?164:170)/310/cell[6];
  return [base[0]+mark[0]*z,base[1]+mark[1]*z];
 }
 function muzzle(a,skin,row,base){
  if(!supported())return null;
  if(a.mode.weapon==='rocketLauncher')return launcherPoint(skin,row,base,armorSize*(skin==='T51b'?1:.94));
  if(firing.get(a)!==skin)return null;
  const pose=ready.get(skin+'/heavy')?.['heavy/Flame']?.frames[0][row];
  if(!pose)return null;
  const [cell,,,mark]=pose,z=armorSize*(skin==='T51b'?164:.94*170)/310/cell[6];
  return [base[0]+mark[0]*z,base[1]+mark[1]*z];
 }
 // One approved six-heading strip stays available across outfit changes
 // and NPC turns, independently of the four resident equipment banks.
 const missile=registry.Vault?.['rocketLauncher/Launch'];
 let loadingMissile,missileImage;
 function missilePage(){
  return loadingMissile??=loadImage('Launcher projectile',missile.src,45000,{lowPriority:true}).then(image=>{
   if(image.naturalWidth!==missile.size[0]||image.naturalHeight!==missile.size[1])throw Error('Unexpected projectile size');
   missileImage=image;
   return image;
  }).catch(error=>{loadingMissile=null;throw error});
 }
 function readyRocket(){
  if(missile?.flight)return missilePage().catch(()=>null);
 }
 function rocket(g,row,u,v){
  if(!missileImage||!missile.flight[row])return false;
  const [[x,y,w,h,ox,oy,ppm]]=missile.flight[row];
  const z=armorSize*.94*170/310/ppm;
  g.drawImage(missileImage,x,y,w,h,u-ox*z,v-oy*z,w*z,h*z);
  return true;
 }
 // Party shots resolve at contact. Borrow only the contact and return
 // from the corresponding player strip. The original district or road
 // reply owns the clock and the lifetime, even if no plate is present.
 const replies=new WeakMap();
 function armedAlly(t){
  const id=t.weapon;
  return t===state.companion&&large(id)&&!!registry[t.skin]?.[group(id)+'/Idle'];
 }
 function closeAlly(t){
  if(t!==state.companion||!supported())return false;
  const id=t.weapon;
  if(id==='ripper')return !!registry[t.skin]?.['knife/Thrust'];
  return (id==='spear'||id==='sharpenedSpear')&&!!humanFrames[t.skin]?.['spear/Thrust'];
 }
 // The companion has no windup. Resolve the closest existing contact
 // once, using this actor's own projected tip and the target at impact.
 function steelReply(a,t,target){
  if(t.weapon==='ripper'){
   const clip=available(t.skin,t.weapon)?.['knife/Thrust'];
   if(clip)replies.set(a,{blade:clip.hit,skin:t.skin});
   return;
  }
  const reach=spearContact(t,target);
  if(reach)replies.set(a,{reach,skin:t.skin});
 }
 function spearContact(t,target){
  const [x,y]=targetAimPoint(target),scale=armorSize*(t.scale||.9)/232.5;
  let gap=Infinity,reach;
  for(const name of ['spear/Thrust','spear/Low','spear/Near']){
   const r=humanFrames[t.skin][name]?.[3]?.[t.dir];
   if(!r)continue;
   const distance=Math.hypot(Math.round(t.x)+r[7]*scale-x,Math.round(t.y)+r[8]*scale-y);
   if(distance<gap){gap=distance;reach=name}
  }
  return reach;
 }
 function noteReply(a,target,shots){
  const t=a?.attacker;
  if(!t||a.weapon!==t.weapon||reduced||!supported())return;
  if(a.kind==='npcPunch'&&closeAlly(t))return steelReply(a,t,target);
  if(!armedAlly(t))return;
  const id=t.weapon,bank=available(t.skin,id);
  if(!bank)return;
  const fire=rotary(id)?'minigun/Burst':id==='flamer'?'heavy/Flame':heavy(id)?
   (shots>1?'heavy/Burst':'heavy/Single'):'rocketLauncher/Launch';
  // Strip 110 opens with one pre-contact key. All waist attacks
  // open on the contact itself. Keep the relative exposure table.
  const cells=[];
  for(const name of [fire,group(id)+'/Lower']){
   bank[name].ms.forEach((ms,i)=>{
    if(name==='minigun/Burst'&&i>=2*shots)return;
    if(name!=='rocketLauncher/Launch'||i)cells.push([key(name,i),ms]);
   });
  }
  // The party volley has only .41 seconds after contact. At the
  // five-round cap, fitting the slower return first skips a flash
  // at 25 Hz. Give the alternating pairs through the last flash two
  // exposures each, then one each to the dark key and four lowers.
  // Only relative weights change. The action owns the deadline.
  if(rotary(id)&&shots===5&&cells.length===14){
   cells.forEach((cell,i)=>{cell[1]=i<9?2:1});
  }
  const ms=cells.reduce((n,c)=>n+c[1],0);
  const shot={mode:{weapon:id,shots},target,skin:t.skin,cells,ms};
  firing.set(shot,t.skin);
  replies.set(a,shot);
 }
 function ally(t,a){
  if(t.dead||t.downed||t.ko||t.prone||t.attackPose||!supported())return null;
  const id=t.weapon,skin=t.skin,shot=replies.get(a);
  if(closeAlly(t)){
   const active=shot?.skin===skin&&!reduced&&!t.movingPose&&a.weapon===id&&a.t>=a.wind&&a.t<a.span;
   const phase=active?(a.t-a.wind)/(a.span-a.wind):0;
   if(id!=='ripper'){
    if(active&&shot.reach)return shot.reach+':'+(3+Math.min(5,Math.floor(6*phase)));
    return null;
   }
   const take=available(skin,id)?.['knife/Thrust'];
   if(!take)return null;
   const name=t.movingPose?'knife/Walk':'knife/Thrust';
   const first=active?shot.blade:0;
   const i=t.movingPose?(t.movingPose-1)%8:active?
    first+Math.min(take.frames.length-first-1,Math.floor((take.frames.length-first)*phase)):0;
   activate(skin,name);
   return key(name,i);
  }
  if(!armedAlly(t)||!available(skin,id))return null;
  let pose;
  if(t.movingPose)pose=key(group(id)+'/Walk',(t.movingPose-1)%8);
  else if(shot&&shot.skin===skin&&shot.mode.weapon===id&&!reduced&&a.t>=a.wind&&a.t<a.span){
   let age=shot.ms*(a.t-a.wind)/(a.span-a.wind);
   for(const [cell,ms] of shot.cells)if((age-=ms)<0){pose=cell;break}
  }
  if(!pose)pose=key(group(id)+'/Idle',0);
  activate(skin,pose.slice(1).split(':')[0]);
  return pose;
 }
 function allyLight(g,t,a,pose,row,h,x,y){
  const shot=replies.get(a),skin=t.skin;
  if(!shot?.mode||reduced||!humanLayers[skin].lights[pose]?.[row])return;
  g.save();g.translate(x,y);
  if(pose.startsWith('@heavy/Flame:'))jet(g,shot,skin,row,pose,h,[x,y]);
  else if(pose.startsWith('@rocketLauncher/Launch:')||
    ((pose.startsWith('@heavy/')||pose.startsWith('@minigun/Burst:'))&&Number(pose.split(':')[1])<2*shot.mode.shots)){
   discharge(g,skin,row,pose,h);
  }
  g.restore();
 }
 function gear(bank,id,phase,u){
  const name=phase==='Equip'&&bank?.['huntingRifle/Draw']?'huntingRifle/Draw':group(id)+'/'+phase;
  return bank?.[name]?sample(bank,name,u):null;
 }
 // Use the original alert and recoil clocks. Latch the page choice for
 // each appearance of a weapon so a delayed decode never restarts a draw.
 const guards=new WeakMap(),recoveries=new WeakMap();
 function guardArm(t,id,phase,u,action){
  if(reduced||!t.isNpc||!id||!supported()||t.dead||t.ko||t.prone)return null;
  const skin=t.skin,weapon=group(id),clip=weapon+'/'+phase;
  if(!registry[skin]?.[clip]||!(weapon==='huntingRifle'||weapon==='smg10'))return null;
  if(action&&(action!==state.combat.action||action.result?.fumble))return null;
  const bank=available(skin,id),tag=skin+'/'+clip;
  const held=action?recoveries:guards,owner=action||t;
  let use=held.get(owner);
  if(!use||use.tag!==tag||use.u>u+1e-6){
   use={tag,loaded:!!bank?.[clip]};held.set(owner,use);
  }
  use.u=u;
  if(!bank||!use.loaded||!bank[clip])return null;
  activate(skin,clip);
  return sample(bank,clip,u);
 }
 function swap(skin,g){
  if(g.next)prepare(skin,g.next);
  if(g.elapsed<g.out)return gear(available(skin,g.was),g.was,'Unequip',g.elapsed/g.out);
  return g.next?gear(available(skin,g.next),g.next,'Equip',(g.elapsed-g.out)/(g.duration-g.out)):null;
 }
 // Use the same registered held pose in the inventory's six fixed
 // views. A loose knife toss is not part of the Ripper's idle.
 // Undefined keeps F04 for a native, unsupported or unavailable class.
 // Null means its plate is loading. Keep an empty hand until it arrives.
 function portrait(skin,id,repaint){
  if(!id||!supported()||!registry[skin])return;
  const name=portraitPose(id);
  if(!name||!registry[skin][name])return;
  const loading=prepare(skin,id);
  if(loading){
   loading.then(repaint);
   return null;
  }
  if(ready.get(skin+'/'+group(id))?.[name])return key(name,0);
 }
 function gearFrame(g){
  // roll18 normally paints a six-cell draw every 80ms. Some classic
  // strips have more keys inside the very same 480ms inventory gate.
  return supported()?swap(playerSkin(),g):null;
 }
 let quiet=null;
 function rest(skin,id,bank){
  const name=id==='smg10'?'smg10/Inspect':group(id)==='spear'?'spear/Idle':large(id)?group(id)+'/Idle':null;
  if(!name||!bank[name]){quiet=null;return null}
  // Use the game's existing long-arm idle period. Only enter on the
  // first key, so an interruption cannot strand a magazine in flight.
  const period=.115*98,cycle=Math.floor(now/period),t=(now-cycle*period)*1000;
  const ms=bank[name].ms;
  if(t<ms[0])quiet={owner:state,skin,id,cycle};
  if(quiet?.owner!==state||quiet.skin!==skin||quiet.id!==id||quiet.cycle!==cycle)return null;
  let end=0;
  for(let i=0;i<ms.length;i++){
   end+=ms[i];
   if(t<end)return key(name,i);
  }
  return null;
 }
 // Reference block 0. Only a real human idle cue may interrupt the
 // silent schedule. The existing audio system still chooses its sound,
 // random interval and proximity check without any extra random calls.
 let observed=null;
 function humanIdle(){
  if(observed?.actor===player&&observed.owner===state)observed.cue=now;
 }
 function lookout(skin,gesture=null){
  if(state.room||state.ending||!window.castMotion?.surveyClock?.()&&!registry[skin]?.['free/Survey'])return null;
  if(!observed||observed.owner!==state||observed.actor!==player||
      observed.skin!==skin||observed.gesture!==gesture||now<observed.last||now-observed.last>.35){
   observed={owner:state,actor:player,skin,gesture,due:now+14,cue:null,start:null};
  }
  const s=observed;
  s.last=now;
  const issueClock=window.castMotion?.surveyClock?.();
  const bank=issueClock?null:available(skin,'free');
  const ms=gesture?.ms||issueClock||bank?.['free/Survey']?.ms;
  if(s.cue!==null||(!(audio?.enabled&&audio?.ctx)&&now>=s.due)){
   if(s.start===null&&ms)s.start=now;
   s.cue=null;
   s.due=now+14;
  }
  if(!ms||s.start===null)return null;
  let t=(now-s.start)*1000;
  for(let i=0;i<ms.length;i++){
   t-=ms[i];
   if(t<0)return key(gesture?.name||'free/Survey',i);
  }
  s.start=null;
  return null;
 }
 function select(p,c,plain,g,m){
  if(window.castMotion?.surveyClock?.()){
   // The issue suit resolves its own frames. Pass through only the
   // interaction counter and the shared occasional-idle schedule.
   if(!reduced&&!p.moving&&!plain&&!c.active&&!c.action&&!g&&!m){
    if(unarmed(handAction(state)))return lookout(playerSkin())??0;
    const held=window.castMotion.heldGesture?.();
    if(held)return lookout(playerSkin(),held)??0;
   }
   observed=null;
   return m?.pose??plain;
  }
  const melee=maleMotion.classPose?.(p,c,plain,g,m,true);
  if(melee!=null)return melee;
  const pose=choose(p,c,plain,g,m);
  if(pose?.[0]==='@'&&!(pose.startsWith('@free/Survey:')&&window.castMotion?.surveyClock?.()))activate(playerSkin(),pose.slice(1).split(':')[0]);
  return pose;
 }
 // An incoming blow uses the exact playerCell result. The two older
 // reaction banks have different numbers of keys and repeated holds.
 // If the first impact lacks a plate, keep the accepted fallback for
 // that entire response. Damage and direction still belong to F04.
 const received=new WeakMap();
 // Four fitted players normally collapse 0 1 2 3 4 5 to two
 // repeated cells and rest. Read the original 15 Hz index before
 // that reduction. Residents still have their own shorter responses.
 function equippedHit(p,c,skin,id,bank,plain){
  const a=c.action,name=group(id)+'/Reel';
  if(reduced||!registry[skin][name])return impactPose(a,bank,skin,id,plain);
  const rear=a.reaction==='hit2',i=poseFor(p,c)-(rear?52:46);
  if(i<0||i>5)return null;
  const tag=skin+'/'+name;
  if(!received.has(a))received.set(a,bank?.[name]?tag:null);
  if(received.get(a)!==tag||!bank?.[name])return null;
  if(i<5)return key(name,i+(rear?5:0));
  if(maleMotion.authored(id))return maleMotion.idle(id,0);
  return key(id==='ripper'?'knife/Thrust':group(id)+'/Idle',0);
 }
 function impactPose(a,bank,skin,id,plain){
  const clip=group(id)+'/React',i=plain-200;
  if(i<0||!Number.isInteger(i))return null;
  const tag=skin+'/'+clip;
  if(!received.has(a))received.set(a,bank?.[clip]?.frames[i]?tag:null);
  return received.get(a)===tag&&bank?.[clip]?.frames[i]?key(clip,i):null;
 }
 // An enemy can attack a companion without entering npcShoot. It resolves
 // instantly and schedules a wait. The wait is the only clock here. Its
 // identity also drops the response on interruption, load or a new turn.
 const exchanges=new WeakMap(),returns=new WeakMap();
 const exchangeSkin=skin=>['Vault','Combat','Metal','Leather','Jacket'].includes(skin);
 function watchPartner(t){
  if(!t||t.dead||t.downed||reduced||!supported()||!exchangeSkin(t.skin))return;
  if(t.weapon&&!(t.id==='bex'&&t.weapon==='pistol'))prepare(t.skin,t.weapon);
 }
 function exchange(a,source,target,id,result){
  if(a?.kind!=='wait'||reduced||!supported()||target!==state.companion)return;
  // The field tactics controller already owns the gunner there.
  const shoot=!window.mapperSession?.tactics&&!result.fumble&&goods[id]?.weapon?.capacity&&
    id===source.weapon&&maleMotion.authored(id)&&maleMotion.equipped(source);
  // An equipped shooter can be the next recipient. Preload its own
  // reaction during this wait, leaving the inventory and slot unchanged.
  if(shoot&&exchangeSkin(source.skin))prepare(source.skin,id);
  if(result.hit&&result.damage>0&&target.downed)maleMotion.beginFall(a,target);
  const hurt=result.hit&&result.damage>0&&target.hp>0&&exchangeSkin(target.skin);
  // The direct unarmed route has the same punch or sting cue and
  // contact as an npcPunch, but the hit is already resolved. Only
  // show the existing contact and recovery during this wait.
  const sting=source.skin==='Radscorpion';
  const close=!id&&!source.weapon&&source.isNpc&&!result.fumble&&
    (sting||exchangeSkin(source.skin)&&art.strikes?.[source.skin]);
  const strike=close?{kind:'npcPunch',attacker:source,radSting:sting,wind:.26,span:.76}:null;
  // The city actors own separate rendered attacks. A direct strike
  // against a companion skips the usual npcShoot / npcPunch windup.
  let city=null;
  if(!window.mapperSession?.tactics&&source.isNpc&&!result.fumble&&cityCast.has(source.skin)){
   const clip=!id&&!source.weapon?'punch':id==='pistol'&&id===source.weapon?'shoot':null;
   if(clip&&cityFrames[source.skin][clip]){
    city=clip==='shoot'?{kind:'npcShoot',wind:.32,span:.88}:{kind:'npcPunch',wind:.26,span:.76};
    city.attacker=source;
    city.weapon=source.weapon;
   }
  }
  // On the road the tactics controller owns firearm volleys. A spear
  // spends AP immediately without a volley. Use the post-contact part
  // of the scout's own .30 to .90 attack on that same wait clock.
  const reach=window.mapperSession?.tactics&&source.isNpc&&!result.fumble&&
   id===source.weapon&&(id==='spear'||id==='sharpenedSpear')&&maleMotion.equipped(source)&&
   spearContact(source,target);
  if(!shoot&&!hurt&&!strike&&!city&&!reach)return;
  const incoming=toward(source.x-target.x,source.y-target.y);
  const shot=reach?{attacker:source,kind:'npcPunch',weapon:id,wind:.3,span:.9,contact:true,fieldReach:reach}:
   shoot?{attacker:source,kind:'npcShoot',weapon:id,wind:.2,span:.61,contact:true}:null;
  exchanges.set(a,{shot,strike,city,target,id:target.weapon,skin:target.skin,
    reaction:hurt?counterReaction(true,target.dir??2,incoming):null});
 }
 function answer(t){
  const wait=state.combat.action,shot=exchanges.get(wait)?.shot;
  if(!shot||shot.attacker!==t||shot.weapon!==t.weapon||t.dead||t.prone||t.downed||t.ko||
     t.attackPose||t.movingPose||reduced||!inBattle()||!supported()||
     !maleMotion.equipped(t)||wait.t>=shot.span-shot.wind)return null;
  shot.t=shot.wind+wait.t;
  return shot;
 }
 function cityAttack(t){
  const wait=state.combat.action,city=exchanges.get(wait)?.city;
  if(!city||city.attacker!==t||city.weapon!==t.weapon||t.dead||t.prone||t.downed||t.ko||
     t.attackPose||t.movingPose||reduced||!inBattle()||!supported()||
     wait.t>=city.span-city.wind)return null;
  city.t=city.wind+wait.t;
  return city;
 }
 function partnerStrike(t){
  const wait=state.combat.action,strike=exchanges.get(wait)?.strike;
  if(!strike||strike.attacker!==t||t.dead||t.prone||t.downed||t.ko||t.weapon||
     t.attackPose||t.movingPose||reduced||!inBattle()||!supported()||
     wait.t>=strike.span-strike.wind)return null;
  strike.t=strike.wind+wait.t;
  return strike;
 }
 function replyTo(t,cp){
  const a=state.combat.action;
  // The dedicated pistol action does not create a regional volley.
  // Only its own confirmed impact may use the remaining hit clock.
  if(window.mapperSession?.tactics&&a?.kind==='bexFire'&&a.mark===t&&a.attacker===cp&&
     cp===state.companion&&cp.id==='bex'&&cp.weapon==='pistol'&&!a.reload&&a.contact)return a;
  return window.mapperSession?.tactics?.reply(cp)||partyShot(cp);
 }
 function noteImpact(t,cp,reply){
  if(!reply)reply=replyTo(t,cp);
  if(!reply||reduced||!supported()||!(t.hp>0)||!t.isNpc||!exchangeSkin(t.skin)||
     !maleMotion.authored(t.weapon)||!maleMotion.equipped(t))return;
  const hit=counterReaction(true,t.dir??2,toward(cp.x-t.x,cp.y-t.y));
  returns.set(t,{cp,reply,hit,id:t.weapon,skin:t.skin});
 }
 function returnHit(t){
  const mark=returns.get(t);
  if(!mark)return null;
  const {cp,reply,hit,id,skin}=mark;
  if(!(t.hitT>0)||!inBattle()||cp!==state.companion||id!==t.weapon||skin!==t.skin||
     replyTo(t,cp)!==reply){
   returns.delete(t);
   return null;
  }
  if(reduced||t.dead||t.downed||t.ko||t.prone||t.movingPose||t.attackPose||
     !maleMotion.equipped(t)||!supported()||window.mapperSession?.tactics?.reply(t))return null;
  const i=clipFrame(hit,1-t.hitT/.28),plain=playerCell(skin,i);
  // The final hit key is already at rest. Hold the same fixed anchor
  // through that exposure instead of falling back to an impact shake.
  if(plain===0)return received.get(mark)&&available(skin,id)?maleMotion.idle(id,0):null;
  if(humanFrames[skin]?.[group(id)+'/React'])return maleMotion.recoil(id,plain);
  const pose=impactPose(mark,available(skin,id),skin,id,plain);
  if(pose)activate(skin,pose.slice(1).split(':')[0]);
  return pose;
 }
 function partnerHit(t){
  if(t!==state.companion)return returnHit(t);
  const a=state.combat.action,r=exchanges.get(a);
  const age=r?a.t-(a.rocketAt??0):0;
  if(!r?.reaction||t!==r.target||t!==state.companion||age>=.28||t.skin!==r.skin||
     t.weapon!==r.id||t.dead||t.prone||t.downed||t.ko||t.movingPose||t.attackPose||
     reduced||!inBattle()||!supported())return null;
  const skin=t.skin,id=t.weapon,i=clipFrame(r.reaction,age/.28),plain=playerCell(skin,i);
  // Trix's dedicated pistol is holstered until her own turn.
  if(!id||t.id==='bex'&&id==='pistol')return art.reactions?.[skin]?plain:null;
  if(plain===0)return null;
  if(humanFrames[skin]?.[group(id)+'/React'])return maleMotion.recoil(id,plain);
  const pose=impactPose(a,available(skin,id),skin,id,plain);
  if(pose)activate(skin,pose.slice(1).split(':')[0]);
  return pose;
 }
 const workerHands=new WeakMap();
 function civilian(t){
  if(reduced||t.skin!=='Peasant'||t.weapon||t.dead||t.movingPose||t.ko||
     t.hitT>0||t.prone||t.downed||!registry.Peasant?.['free/Punch'])return null;
  const a=state.combat.action,bank=available(t.skin,'free');
  let name,i;
  if(a?.attacker===t&&a.kind==='npcPunch'&&!a.weapon&&a.wind>0&&a.span>a.wind){
   if(!workerHands.has(a))workerHands.set(a,!!bank&&a.t<a.wind);
   if(!workerHands.get(a)||!bank)return null;
   name='free/Punch';
   i=a.t<a.wind?Math.floor(4*a.t/a.wind):
     4+clamp(Math.floor(7*(a.t-a.wind)/(a.span-a.wind)),6);
  }else{
   if(!bank?.['free/Survey'])return null;
   i=window.fieldMotion?.resting(t,12);
   if(!Number.isInteger(i))return null;
   name='free/Survey';
  }
  activate(t.skin,name);
  return key(name,i);
 }
 function defend(t,a){
  // Request the target's outfit during the existing windup. The outcome
  // and direction only become eligible when the real blow actually lands.
  const skin=t.skin,worker=skin==='Peasant',empty=worker&&!t.weapon;
  const id=empty?'free':t.weapon;
  const name=group(id),eligible=unarmed(a.kind)&&!a.mode?.weapon&&!a.wall;
  // Preserve the dedicated F04 volley until its own appearance ends.
  if(t===state.companion||window.mapperSession?.tactics?.reply(t)||!(t.hp>0))return null;
  if(!empty&&(!maleMotion.equipped(t)||!maleMotion.authored(id)))return null;
  if(empty&&t.movingPose&&t.escape?.time!==0)return null;
  const takes=registry[skin];
  if(!takes?.[name+'/React']&&!(eligible&&takes?.[name+'/Dodge']))return null;
  const bank=available(skin,id);
  // Only unarmed combat resolves a miss early. Use the existing half
  // second interval shared by the player and unarmed district actors.
  if(eligible&&a.pending?.hit===false&&!a.pending.fumble){
   const elapsed=a.t-a.wind+.125;
   if(elapsed<0||elapsed>=.5)return null;
   const tag=skin+'/'+name+'/Dodge';
   if(!received.has(a))received.set(a,bank?.[name+'/Dodge']?tag:null);
   return received.get(a)===tag?gear(bank,id,'Dodge',elapsed/.5):null;
  }
  if(!a.contact||!a.result?.hit||!(t.hitT>0))return null;
  const hit=counterReaction(true,t.dir??2,toward(player.x-t.x,player.y-t.y));
  // The civilian has all six exposures on each side, independent
  // of the shorter armored table. Keep a queued escape's real facing.
  const index=clipFrame(hit,1-t.hitT/.28);
  const plain=worker?200+index-46:playerCell(skin,index);
  if(plain===0&&received.get(a)&&bank)return maleMotion.idle(id,0);
  return impactPose(a,bank,skin,id,plain);
 }
 // Follow the same numerical combat indices as poseFor. Resolve the
 // bank at the first visible key and stay with that choice until the
 // action ends. A cold page must never replace a punch halfway through.
 const emptyHands=new WeakMap();
 function unarmedPose(skin,p,c){
  if(reduced||p.moving||!unarmed(handAction(state)))return null;
  if(!registry[skin]['free/Punch']&&!registry[skin]['free/Hit1'])return null;
  const bank=available(skin,'free');
  const a=c.action;
  if(!a||!c.active||a.mode?.weapon)return null;
  const cell=poseFor(p,c);
  let name,first;
  if(a.kind==='punch'&&cell>=9&&cell<=18){name='free/Punch';first=9}
  else if(a.kind==='kick'&&cell>=19&&cell<=34){name='free/Kick';first=19}
  else if(a.reaction==='dodge'&&cell>=38&&cell<=45){name='free/Dodge';first=38}
  else if(a.reaction==='hit1'&&cell>=46&&cell<=51){name='free/Hit1';first=46}
  else if(a.reaction==='hit2'&&cell>=52&&cell<=57){name='free/Hit2';first=52}
  else return null;
  if(!emptyHands.has(a))emptyHands.set(a,bank?.[name]?skin:null);
  if(emptyHands.get(a)!==skin||!bank?.[name])return null;
  return key(name,cell-first);
 }
 // Just like the native district pages, let the existing bounded cache
 // decode the held weapon's stow strip before the player swaps hands.
 // No await in the draw path. A cold page still paints at full resolution.
 const cachedStow=new WeakMap();
 function prepareStow(bank,id){
  const cache=window.mapperSession?.bitmaps;
  if(!cache||!bank||!id)return;
  const take=bank[group(id)+'/Unequip'];
  if(!take||cachedStow.get(take)===cache)return;
  cachedStow.set(take,cache);
  cache.warm([[take.image]],()=>window.mapperSession?.bitmaps===cache).catch(()=>{});
 }
 function choose(p,c,plain,g,m){
  if(aim&&(window.mapperSession||aim.id!==handAction(state)||aim.skin!==playerSkin()))releaseAim();
  const canRest=!reduced&&!p.moving&&!plain&&!c.active&&!c.action&&!g&&!m&&supported();
  if(!canRest)quiet=null;
  const empty=canRest&&!c.death&&c.turn!=='down'&&unarmed(handAction(state));
  if(!empty)observed=null;
  if(c.death||c.turn==='down'||c.action?.kind==='down'||!supported())return null;
  const skin=playerSkin();
  if(!registry[skin])return null;
  if(empty){quiet=null;return lookout(skin)}
  if(g?.gear)return swap(skin,g);
  if(m){
   const t=m.clock-m.step;
   if(!m.lead||t<0)return null;
   const slot=available(skin,m.weapon);
   if(t<m.lead)return gear(slot,m.weapon,'Unequip',t/m.lead);
   const tail=t-m.lead-m.frames/11;
   return tail>=0&&tail<m.lead?gear(slot,m.weapon,'Equip',tail/m.lead):null;
  }
  const bare=unarmedPose(skin,p,c);
  if(bare!==null)return bare;
  const a=c.action;
  const id=a?.mode?.weapon||maleMotion.held();
  const bank=available(skin,id);
  if(!a&&!p.moving)prepareStow(bank,id);
  // Row 56 leads with the weapon-side knee. The existing tip selector
  // and game clock choose the attack. Never switch the lead mid-strike.
  if(a?.thrustClip&&a.motion&&a.mode?.thrust&&!a.mode.throwing&&group(id)==='spear'){
   const pose=maleMotion.actionPose(a),name='spear/'+a.thrustClip;
   if(!thrusts.has(a))thrusts.set(a,bank?.[name]?skin:null);
   return thrusts.get(a)===skin&&bank?.[name]&&pose?.startsWith(name+':')?'@'+pose:null;
  }
  if(a?.mode?.throwing&&goods[id]?.weapon?.spearFlight&&a.motion?.release){
   if(!casting(a,bank,skin))return null;
   // Keys 0–7 show the implement. Key 8 is the first open hand.
   const release=a.motion.release;
   const i=a.t<release?Math.min(7,Math.floor(8*a.t/release)):
      8+clamp(Math.floor(7*(a.t-release)/(a.span-release)),6);
   return key('spear/Cast',i);
  }
  if(a?.kind==='pistol'&&a.mode?.weapon==='rocketLauncher'&&!a.motion){
   return shoulder(a,bank,skin);
  }
  if(a?.kind==='pistol'&&rotary(a.mode?.weapon)&&!a.motion)return cluster(a,bank,skin);
  if(a?.kind==='pistol'&&heavy(a.mode?.weapon)&&!a.motion)return waist(a,bank,skin);
  if(!p.moving&&a?.contact&&(a.reaction==='hit1'||a.reaction==='hit2')&&maleMotion.held()===id){
   const pose=equippedHit(p,c,skin,id,bank,plain);
   if(pose!==null)return pose;
  }
  const down=lower(bank,skin,a);
  if(down!==null)return down;
  if(!bank){quiet=null;return null}
  // Block 10, twelve unarmed exposures. The hand opens on key 4.
  // F04 resolves the item, blast and damage later, at its own .32 mark.
  // A throwing spear has a different release and never uses these poses.
  if(thrown.has(id)&&a?.kind==='punch'&&a.mode?.throwing&&!a.motion&&
     goods[id]?.weapon?.throwOnly&&bank['free/Throw']){
   return sample(bank,'free/Throw',a.t/a.span);
  }
  if(canRest){
   if(bank['pistol/Brow']){
    // Let the original 105ms idle clock and landing gate choose the key.
    // Keep the existing neutral frames at both ends of the wipe.
    const base=maleMotion.restPose(id);
    if(typeof base==='string'&&base.startsWith('pistol/Idle:')){
     const i=Number(base.split(':')[1]);
     if(i>0&&i<10)return key('pistol/Brow',i);
    }
   }
   const idle=rest(skin,id,bank);if(idle)return idle;
  }
  // The reaction is chosen by counterReaction. Keep the established F04
  // start 125 ms before a missed strike and its half-second window.
  if(a?.reaction==='dodge'&&a.t>=a.wind-.125&&!p.moving){
   return gear(bank,id,'Dodge',(a.t-a.wind+.125)/.5);
  }
  if(large(id)&&bank[group(id)+'/Idle']&&maleMotion.held()===id){
   if(p.moving)return p.running?null:key(group(id)+'/Walk',Math.floor(p.phase*(armorSize===96?16:8))%8);
   return plain?null:key(group(id)+'/Idle',0);
  }
  if(bank['knife/Thrust'])return blade(bank,p,c,plain);
  return shot(bank,a);
 }
 function draw(g,skin,row,pose,x,y,h,layer=0){
  const [clip,i]=pose.split(':'),take=activate(skin,clip.slice(1));
  const bank=humanLayers[skin];
  const rowset=layer?(Number(layer)===1?bank.shadows:bank.lights)[pose]:humanFrames[skin][clip][i];
  if(!rowset)return false;
  const [page,u,v,w,a,ox,oy,scale]=rowset[row];
  if(page!==take.page)throw Error('Lost equipment registration');
  const z=h/232.5*(layer?scale:skin==='Vault'?2/3:1);
  if(g.canvas&&window.mapperSession?.bitmaps?.blit(
     g,take.image,u,v,w,a,x-ox*z,y-oy*z,w*z,a*z))return true;
  const source=aim?.bitmap&&aim.image===take.image?aim.bitmap:take.image;
  g.drawImage(source,u,v,w,a,x-ox*z,y-oy*z,w*z,a*z);
  return true;
 }
 function blit(g,take,r,x,y,h){
  const [u,v,w,a,ox,oy,ppm]=r,z=h*(170/310)/ppm;
  if(g.canvas&&window.mapperSession?.bitmaps?.blit(
     g,take.image,u,v,w,a,x-ox*z,y-oy*z,w*z,a*z))return true;
  const source=aim?.bitmap&&aim.image===take.image?aim.bitmap:take.image;
  g.drawImage(source,u,v,w,a,x-ox*z,y-oy*z,w*z,a*z);
 }
 function discharge(g,skin,row,pose,h){
  g.save();
  if(reduced)g.globalAlpha*=.28;
  draw(g,skin,row,pose,0,0,h,2);
  g.restore();
 }
 // Once a legal approach is complete, reuse the registered gate
 // interaction. The mapper still resolves keys, collisions and contents.
 // An unsupported fixture, outfit or UI path keeps its original handling.
 // Use the existing gate hand exposure only at an actual approach.
 // Internal dialogue calls, lockouts and map crossings bypass this path.
 const fixtures={
  vcMaintenance:{maintTerminal:'use'},
  vcVault8:{vault8MedLocker:'use'},
  vcDowntown:{patronRegistry:'use'},
  vcCouncilChamber:{chamberRelay:'use'},
  stacksTenements:{cellarHatch:'pickup'},
  vcPerimeterRidge:{ridgeWaybill:'pickup'},
  vcOverflowCistern:{connarFootlocker:'pickup'},
  outerCourtyard:{stampPress:'use'}
 };
 function districtReach(skin,item){
  if(item.kind!=='prop'||item.zoneId!==window.ACTIVE_ZONE_ID||state.story?.imprisoned||
     state.poison>0||reduced||inBattle()||state.room||state.ending||modal.open||
     player.moving||!supported()||!registry[skin]||!art.interactions?.[skin])return false;
  const zone=fixtures[item.zoneId];
  if(!zone||!Object.hasOwn(zone,item.id))return false;
  const prop=window.SERVANTS_ZONES[item.zoneId]?.zoneProps?.[item.id];
  if(!prop?.anchor||player.cell!==nearest(...prop.anchor)||prop.hiddenWhen?.())return false;
  const owner=state,cell=player.cell;
  return playMotion37(zone[item.id],()=>{
   if(state===owner&&item.zoneId===window.ACTIVE_ZONE_ID&&player.cell===cell&&
      !state.ending&&!modal.open&&!prop.hiddenWhen?.()){
    window.runZoneAction(item.zoneId,item.id,item);
   }
  });
 }
 function reach(m,item){
  const session=window.mapperSession,skin=playerSkin();
  if(!m)return districtReach(skin,item);
  if(!session||session.zone?.mapper!==m||!m.interact||!item.goal||item.kind==='actor'||
     reduced||inBattle()||state.room||state.ending||modal.open||player.moving||
     !supported()||!registry[skin]||!art.interactions?.[skin])return false;
  const o=m.scene.ids.get(item.subject)?.o;
  if(!o||o.trap||o.action||(!o.door&&!o.container))return false;
  if((o.door?.locked||!o.door&&o.lock&&!session.area.unlocked[o.id])&&
     !(o.lock?.key&&session.visit.tokens[o.lock.key]))return false;
  const high=!!o.door||['locker','green-locker','files'].includes(o.proto);
  if(!high&&!['trunk','toolchest','army-issue-strongbox'].includes(o.proto))return false;
  return playMotion37(high?'use':'pickup',()=>{
   if(window.mapperSession===session&&session.zone.mapper===m&&m.closeTo(item,player))m.use(item.id,item);
  });
 }
 return Object.freeze({guardArm,civilian,exchange,answer,cityAttack,partnerStrike,noteImpact,partnerHit,watchPartner,defend,armedAlly,closeAlly,noteReply,ally,allyLight,reach,prepare,portrait,native,carried,select,draw,discharge,gearFrame,projectile,muzzle,launcherPoint,readyRocket,rocket,humanIdle,streaming,jet});
}
