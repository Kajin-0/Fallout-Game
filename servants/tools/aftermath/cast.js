'use strict';
// Optional targets share the original combat, movement and interaction
// clocks. Only final presentation is selected here. Never mutate a victim,
// inventory, action, save, map or player. Characters retain their own pages.
function registeredCast(data){
 const bodies={...data.cast},images=new Map(),jobs=new Map(),bad=new Set();
 const clothes=new WeakMap(),rows=new Map(),pinned=new Set();
 let selected='',pixels=0;
 // Extended equipment shares native grip classes. The original ID stays
 // on the weapon, projectile, combat roll, ammunition and sound.
 const family=id=>id&&goods[id]?.weapon&&!unarmed(id)
  ?window.servantsHeldFamily(id)??maleMotion.family(id):'free';
 const clamp=(i,n)=>Math.max(0,Math.min(n-1,Math.floor(i+1e-7)));
 const baseline=f=>f==='knife'?'knife/Thrust':f+'/Idle';
 const own=actor=>Object.hasOwn(bodies,actor);
 const issue='VaultFemale',pages=new Map();
 // VF02 is an atomic upgrade of the blue issue suit. Old banks and other
 // outfits retain their own selectors. Reject mixed or stale registration.
 if(data.issueStandard){
  if(data.issueStandard!=='vf01-p06-r05')throw Error('Unknown issue rig');
  for(const [name,take] of Object.entries(bodies[issue])){
   if(take.source?.[0]!==133||take.frames.some(row=>row.length!==6))
    throw Error('Invalid issue source '+name);
   if(take.unfinished&&name.startsWith('body/')&&take.views===6)continue;
   if(take.contact!==undefined&&(name!=='free/Kick'||take.source[1]!==9||
       take.frames.length!==16||take.contact!==6))throw Error('Invalid issue event');
   if(take.stride){
    const [pitch,marks]=take.stride;
    if(name!=='free/Run'||take.source[1]!==11||take.frames.length!==10||
       !Number.isFinite(pitch)||pitch<=0||marks.length!==10||
       !marks.every((m,i)=>m===null||Number.isFinite(m[0])&&
        marks[(i-Math.floor(m[0])+10)%10]&&m[1].length===6&&
        m[1].every(p=>p.length===2&&p.every(Number.isFinite))))
     throw Error('Invalid issue stride');
   }
   if(take.standard!==data.issueStandard||!/^[a-f0-9]{64}$/.test(take.sha256)||
      !take.src.endsWith('-'+take.sha256.slice(0,16)+'.webp'))
    throw Error('Unverified issue page '+name);
  }
 }
 // This authored add-on has its own signed bank. It is not a sheet
 // 133 strip and must not replace any of the registered issue motions.
 const exchange=maleMotion.modeled?.VaultFemale?.['stick/Reload'];
 if(exchange&&bodies[issue]?.['stick/Idle'])bodies[issue]={...bodies[issue],'stick/Reload':exchange};
 function owner(take){
  if(!take||(!take.source&&!take.unfinished))return take;
  if(!pages.has(take.src))pages.set(take.src,take);
  return pages.get(take.src);
 }
 function bank(actor,skin){
  if(actor===issue){
   if(skin===undefined)skin=state?.armor?playerSkin():'Vault';
   return data.issueOutfits?.[skin]||bodies[actor];
  }
  if(!own(actor))return;
  if(!rows.has(actor)){
   const all={...bodies[actor]};
   // Complete the two male transfer sets without replacing registered
   // takes or writing to the separate issue wardrobe.
   if(actor==='LongHairJacket'||actor==='PrimitiveMale'){
    for(const [key,take] of Object.entries(maleMotion.modeled?.[actor]||{}))all[key]??=take;
   }
   for(const source of [data.city?.[actor],data.endings?.[actor]]){
    for(const [k,take] of Object.entries(source||{})){
     all[(k==='Survey'?'free/':'body/')+k]??=take;
    }
   }
   rows.set(actor,all);
  }
  return rows.get(actor);
 }
 function touch(take){
  take=owner(take);
  const img=images.get(take);
  if(img){images.delete(take);images.set(take,img)}
  return img;
 }
 // Short bounded cache for changing hands. Do not pin all outfits in
 // either campaign. A plate is unavailable until its dimensions agree.
 function load(take){
  take=owner(take);
  if(!take||touch(take)||bad.has(take))return;
  if(!jobs.has(take)){
   const promise=loadImage('Cast '+take.src,take.src,45000,{lowPriority:true}).then(img=>{
    if(img.naturalWidth!==take.size[0]||img.naturalHeight!==take.size[1])throw Error('Mismatched cast page');
    images.set(take,img);
    // onload can leave the first step paying for the entire WebP
    // decode. Share the district's native crop cache for just these
    // two cycles. A cold or evicted page still uses its original blit.
    if(take===bank(issue)?.['free/Walk']||take===bank(issue)?.['free/Run']){
     const pages=window.mapperSession?.bitmaps||window.mapperDistrict?.pages;
     pages?.warm([[img]],()=>images.has(take)&&current()===issue).catch(()=>{});
    }
    pixels+=take.size[0]*take.size[1];
    while(pixels>104857600&&images.size>1){
     const old=[...images.keys()].find(page=>!pinned.has(page)&&page!==issueIdle);
     if(!old)break;
     pixels-=old.size[0]*old.size[1];images.delete(old);
    }
   }).catch(()=>bad.add(take)).finally(()=>jobs.delete(take));
   jobs.set(take,promise);
  }
  return jobs.get(take);
 }
 function warm(actor,id,core=false){
  const b=bank(actor);if(!b)return;
  const f=family(id);
  const floor=actor===issue&&data.issueStandard&&b===bodies[issue];
  const want=Object.entries(b).filter(([key])=>key.startsWith(f+'/')||core&&
   floor&&key.startsWith('body/')||core&&
   (/^free\//.test(key)||/^body\/(Back|Forward)$/.test(key)));
  if(core){
   pinned.clear();
   for(const [key,take] of want)if(['free/Idle','free/Walk','free/Run','body/Back','body/Forward',
    baseline(f),f+'/Walk'].includes(key))pinned.add(owner(take));
  }
  return Promise.all(want.map(([,take])=>load(take)));
 }
 const pending=new Map();
 function resident(t){
  if(!own(t.skin)||t.skin==='VaultFemale'||Appearance.clean(t.appearance)||t.dead||t.downed||t.prone)return;
  const f=t.weapon&&family(t.weapon);
  const list=['free/Idle','free/Walk','free/Punch','free/Hit1','free/Hit2','free/Dodge'];
  if(t.skin==='Vault13Female')list.length=0; // already has its own punch and replies
  if(f&&f!=='free')list.push(...['Idle','Walk','High','Fire','Single','React','Dodge','Equip','Unequip','Draw','Raise','Lower'].map(k=>f+'/'+k));
  if(['hammer','stick','knife'].includes(f))list.push(...['Slash','Thrust','Throw','Reload'].map(k=>f+'/'+k));
  const id=t.skin+'/'+(f||'');
  if(!pending.has(id)){
   const b=bank(t.skin);
   pending.set(id,Promise.all(list.map(k=>load(b[k]))).finally(()=>pending.delete(id)));
  }
  return pending.get(id);
 }
 function cell(actor,name,key,d,skin){
  const take=bank(actor,skin)?.[name];
  if(!take)return;
  const i=clamp(key,take.frames.length);
  const page=touch(take);
  if(!page){load(take);return}
  return {page,layers:take.frames[i][d],point:take.point?.[i]?.[d],pose:name,key:i,d,floor:false,source:take.source,unfinished:!!take.unfinished};
 }
 function phase(actor,key,u,d){
  const n=bank(actor)?.[key]?.frames.length;
  if(n)return cell(actor,key,u*n,d);
 }
 function marked(actor,key,t,wind,span,hit,d){
  const n=bank(actor)?.[key]?.frames.length;
  if(!n)return;
  const k=t<wind?clamp(t*hit/wind,hit):hit+clamp((t-wind)*(n-hit)/(span-wind),n-hit);
  return cell(actor,key,k,d);
 }
 function direction(actor,key,raw,d){
  const take=bank(actor)?.[key];if(!take)return;
  const ix=take.order;
  if(!ix)return cell(actor,key,raw,d);
  // The transfer may contain held keys or fewer source columns. Keep
  // source order. A master phase is never an in-between body pose.
  let i=0;
  for(let k=1;k<ix.length&&ix[k]<=raw;k++)i=k;
  return cell(actor,key,i,d);
 }
 function dress(t,dt){
  if(!own(t.skin)||Appearance.clean(t.appearance)||t.dead||t.prone||t.downed)return;
  if(!t.weapon){clothes.delete(t);return}
  const active=t.hostile&&inBattle()&&!t.ko;
  const old=clothes.get(t);
  if(active&&old?.id!==t.weapon)resident(t);
  const from=old?.id===t.weapon?old.amount:0;
  const amount=active?Math.min(.36,from+dt):Math.max(0,from-dt);
  if(amount)clothes.set(t,{id:t.weapon,amount,active});
  else clothes.delete(t);
 }
 function hurt(actor,f,rear,u,d){
  if(f!=='free'&&bank(actor)[f+'/React'])
   return cell(actor,f+'/React',(rear?6:0)+clamp(6*u,6),d);
  return phase(actor,rear?'free/Hit2':'free/Hit1',u,d);
 }
 // Keep the city's regular stride and stored movement pose untouched.
 // Select the run only for an actual escape. The location, AP and
 // travelling clock belong to the original move.
 const retreats=new WeakSet(),runs=new WeakMap();
 function escaping(t){
  if(!own(t.skin)||t.slow||t.prone||t.ko||t.downed||t.dead||Appearance.clean(t.appearance))return;
  const k='free/Run';
  return bank(t.skin)?.[k]?k:null;
 }
 // Flight always uses the fitted body's own free run, even with a drawn item.
 const fitted=new Set(['Vault','Jacket','Leather','Metal','Combat','Peasant','T51b']);
 const steps=new WeakMap();
 function fleeing(t,a,u,distance){
  if(t.roadDog)return yardDog.flight(t,a,u,distance,retreats.has(a)||t.escape?.seg===a);
  if(!fitted.has(t.skin))return;
  if((!retreats.has(a)&&t.escape?.seg!==a)||t.dead||t.ko||t.prone||
     t.slow||t.downed||t===state.companion){steps.delete(t);return}
  const last=steps.get(t);
  const cycle=10*runPace[t.skin]*armorSize*(t.scale||.92)*127.5/232.5;
  const step=distance/cycle,prior=last?.a===a?last.u:0;
  const phase=((last?.phase??.1)+Math.max(0,u-prior)*step)%1;
  const i=Math.round(phase*20);
  const hold=u===0?0:limit((i/20-phase)/Math.max(.001,step),-u,1-u);
  steps.set(t,{a,u,phase,i:i%20,x:(a.to.x-a.from.x)*hold,y:(a.to.y-a.from.y)*hold});
 }
 function flight(t,pose){
  const v=steps.get(t);
  const boundary=v?.u===0;
  if(!v||(!t.movingPose&&!boundary)||t.hitT>0||t.attackPose||t.prone||t.dead||t.ko||t.downed||
     (v.a!==state.combat.action&&v.a!==t.escape?.seg))return;
  // A held walk, idle or gear overlay cannot cover the first escape step.
  // Preserve combat responses and genuine action poses.
  if(typeof pose==='string'){
   if(!/^@?[a-zA-Z0-9]+\/(Walk|Idle|Ready|Equip|Draw|Unequip):\d+$/.test(pose))return;
  }else if(!(pose>0&&pose<=16)&&pose!==0)return;
  const skin=t.skin,k='free/Run:'+v.i;
  if(!runCells[skin]?.free?.[v.i]||
     Appearance.clean(t.appearance)&&identityIndex[skin]?.[k]?.length!==12)return;
  if(!maleMotion.runningPages(skin).every(Boolean))return;
  return {pose:k,x:v.x,y:v.y};
 }
 function shelter(t,action){
  // A rejected step can already have advanced the queue to another
  // actor or a wait. Only a retained movement owns a run overlay.
  if(action&&(!action.from||!action.to||action.attacker&&action.attacker!==t))return;
  if(t.roadDog||fitted.has(t.skin)){
   if(action){
    retreats.add(action);
    // The movement counter is cleared between paid steps. Keep
    // the last native contact instead of drawing one idle frame.
    fleeing(t,action,0,0);
   }
   return;
  }
  const k=escaping(t);
  if(!k)return;
  if(action){
   retreats.add(action);
   travel(t,action,0,0);
  }
  return load(bank(t.skin)[k]);
 }
 function travel(t,a,u,length){
  if(!retreats.has(a)&&t.escape?.seg!==a){runs.delete(t);return}
  const k=escaping(t),old=runs.get(t);
  if(!k){runs.delete(t);return}
  const take=bank(t.skin)[k],same=old?.a===a;
  if(!touch(take))load(take);
  // Twenty main poses. No end or gather keys within the running loop.
  const cycle=10*runPace.Vault*ppm(t.skin,armorSize*t.scale);
  const step=length/Math.max(1,cycle);
  const phase=((old?.phase??.10)+(u-(same?old.u:0))*step)%1;
  const index=Math.round(phase*20);
  const hold=u===0?0:limit((index/20-phase)/Math.max(.001,step),-u,1-u);
  runs.set(t,{a,u,phase,k,index:index%20,
   travel:{x:(a.to.x-a.from.x)*hold,y:(a.to.y-a.from.y)*hold}});
 }
 // The Stacks runner can intervene against a wounded rat. Use the
 // standard low shot on the existing wind and let the paid cartridge
 // decide whether there is recoil. Cover can close during the aim.
 const fired=new WeakSet(),original=new WeakSet();
 function intervention(t){
  if(t.id==='vexStacks'&&t.skin==='LongHairJacket'&&t.weapon==='pistol'&&
     !reduced&&!Appearance.clean(t.appearance))return load(bank(t.skin)?.['pistol/Low']);
 }
 function released(a){fired.add(a)}
 function pest(s,a,d){
  const k='pistol/Low';
  if(original.has(a))return;
  if(!touch(bank(s)?.[k])){
   original.add(a);
   return;
  }
  const clock=shot26.low,point=clock.ms[clock.contact];
  const ms=a.t<a.wind?point*a.t/a.wind:
   point+(clock.end-point)*(a.t-a.wind)/(a.span-a.wind);
  let i=0;
  while(i+1<clock.ms.length&&ms+1e-6>=clock.ms[i+1])i++;
  if(i>=clock.contact&&!fired.has(a))i=i===clock.ms.length-1?0:clock.contact-1;
  return cell(s,k,i,d);
 }
 function city(t,clip){
  const s=t.skin;
  if(!own(s)||t.dead||t.prone||t.downed||t.ko||Appearance.clean(t.appearance))return;
  const d=t.dir??2,a=state.combat.action;
  const run=runs.get(t);
  if(run&&!t.attackPose&&!(t.hitT>0)&&(run.a===a||run.a===t.escape?.seg)&&
     ((clip==='walk'&&t.movingPose)||(clip==='idle'&&run.u===0))){
   const pose=cell(s,run.k,run.index,d);
   // A cold page falls through to the same resident's native empty hand.
   return pose?{...pose,travel:run.travel}:cell(s,'free/Idle',0,d);
  }
  if(reduced)return;
  const reply=window.actorTakes?.cityAttack?.(t),at=reply||a;
  const shot=(reply||t.attackPose)&&at?.attacker===t;
  const id=shot?at.weapon||t.weapon:t.weapon;
  const f=family(id),armed=f!=='free'&&bank(s)[f+'/Idle'];
  const garment=clothes.get(t);
  if(a?.batteryActor===t&&id==='cattleProd'&&bank(s)['stick/Reload'])
   return phase(s,'stick/Reload',a.t/a.span,d);
  if(shot){
   if(at.kind==='ratStrike'&&at.mark?.isRat&&id==='pistol'&&s==='LongHairJacket')
    return pest(s,at,d);
   if(at.kind==='npcPunch'){
    if(at.weapon&&['hammer','knife','stick'].includes(f)&&maleMotion.modeled?.[s]?.[f+'/Idle']){
     const key=f+'/'+maleMotion.meleeStrike(at),take=bank(s)[key];
     if(take)return marked(s,key,at.t,at.wind,at.span,take.contact??maleMotion.modeled[s][key].contact,d);
    }
    if(at.weapon&&f==='spear')return marked(s,'spear/Thrust',at.t,at.wind,at.span,3,d);
    if(!at.weapon&&s!=='Vault13Female')return marked(s,'free/Punch',at.t,at.wind,at.span,4,d);
    return;
   }
   if(at.kind==='npcShoot'&&armed){
    if(f==='pistol')return marked(s,'pistol/High',at.t,at.wind,at.span,3,d);
    if(f==='huntingRifle'||f==='smg10'){
     if(at.t<at.wind)return phase(s,f+'/Raise',at.t/at.wind,d);
     const u=(at.t-at.wind)/(at.span-at.wind);
     const single=bank(s)[f+'/Snap']?'Snap':'Single';
     const strip=at.weapon==='combatShotgun'||at.weapon==='smg10'?'Fire':single;
     return u<.56?phase(s,f+'/'+strip,u/.56,d):phase(s,f+'/Lower',(u-.56)/.44,d);
    }
   }
  }
  const carrying=armed&&(garment||t.hostile&&inBattle());
  if(t.hitT>0){
   if(!carrying&&s==='Vault13Female')return;
   const src=a?.attacker||player;
   const rear=counterReaction(true,d,toward(src.x-t.x,src.y-t.y))==='hit2';
   return hurt(s,carrying?f:'free',rear,1-t.hitT/.28,d);
  }
  if(a?.target===t&&a.foeDodgeSfx&&!a.wall&&
     (a.contact?!a.result?.hit:a.pending&&!a.pending.hit)&&a.t>=a.wind-.145&&a.t<a.wind+.355){
   if(!carrying&&s==='Vault13Female')return;
   return phase(s,(carrying?f:'free')+'/Dodge',(a.t-a.wind+.145)/.5,d);
  }
  if(!carrying){
   // Keep hit, weapon and special idle responses ahead of relaxed poses.
   if(s!=='PrimitiveMale'&&s!=='LongHairJacket')return;
   if(clip==='walk'&&t.movingPose)return cell(s,'free/Walk',t.movingPose-1,d);
   if(clip==='idle'&&!shot&&!t.attackPose)return cell(s,'free/Idle',0,d);
   return;
  }
  if(t.movingPose)return cell(s,f+'/Walk',t.movingPose-1,d);
  if(garment&&garment.amount<.36){
   const name=garment.active?(bank(s)[f+'/Draw']?'Draw':'Equip'):'Unequip';
   return phase(s,f+'/'+name,garment.active?garment.amount/.36:1-garment.amount/.36,d);
  }
  return cell(s,f+'/Idle',0,d);
 }
 // The installed blue suit is a different rig from the workwear resident.
 // Never infer a player from an NPC skin, the practice picker or a head.
 const issueIdle=owner(bodies[issue]?.['free/Idle']);
 // The occasional gesture uses the issue suit's own exposure table.
 // Sharing its atlas with the resting key keeps both available at launch.
 const surveyClock=()=>current()===issue?bank(issue)['free/Survey']?.ms:null;
 function heldGesture(){
  if(current()!==issue||!data.issueStandard||bank(issue)!==bodies[issue])return;
  const f=family(maleMotion.held());
  return f==='free'?null:bodies[issue][f+'/Idle']?.gesture;
 }
 const claimantReady=()=>images.has(issueIdle);
 const intake=()=>Promise.all([load(issueIdle),load(bodies[issue]?.['body/Back'])]);
 function current(){
  if(selected&&window.practiceIsolated===true&&state&&!state.armor&&!Appearance.clean(state.appearance))return selected;
  // The sealed powered chassis supplies its own complete six-way rig.
  return issueIdle&&femaleClaimant(state?.profile)&&state.armor!=='power'?issue:'';
 }
 function beginClaimant(){
  lastHand=undefined;
  return hand(maleMotion.held());
 }
 async function resumeClaimant(saved){
  if(!issueIdle||!femaleClaimant(saved.profile))return;
  await intake();
  if(!claimantReady())throw Error('Missing Vault 13 female issue suit.');
  if(saved.armor)await layers(goods[saved.armor]?.skin,family(saved.hands?.[saved.active]));
  lastHand=undefined;
 }
 function preview(g,row,x,y,h){
  const frame=cell(issue,'free/Idle',0,row,'Vault');
  if(!frame)return;
  const [sx,sy,w,height,ox,oy,p]=frame.layers[0],z=ppm(issue,h)/p;
  g.drawImage(frame.page,sx,sy,w,height,x-ox*z,y-oy*z,w*z,height*z);
 }
 // The record also drives Style's isolated clip preview. No combat clock
 // or live weapon state is needed to turn the character on paper.
 function record(g,row,index,x,y,h){
  const actor=current();if(actor!==issue)return;
  const [key,first]=index>=52?['Hit2',52]:index>=46?['Hit1',46]:index>=38?['Dodge',38]:
   index>=19?['Kick',19]:index>=9?['Punch',9]:index?['Walk',1]:['Idle',0];
  if(!index)outfit(g,row,x,y,h,playerSkin());
  else paint(g,actor,cell(actor,'free/'+key,index-first,row)||cell(actor,'free/Idle',0,row),x,y,h,false);
  return true;
 }
 async function select(actor,id){
  if(!window.practiceIsolated||!own(actor))throw Error('Unavailable cast');
  await warm(actor,id,true);
  const b=bank(actor);
  if(!touch(b['free/Idle'])||!touch(b['free/Walk'])||
    !touch(b['body/Back'])||!touch(b['body/Forward'])||
    id&&family(id)!=='free'&&!touch(b[baseline(family(id))]))throw Error('Incomplete cast');
  selected=actor;lastHand=id;
 }
 function gear(s,id,up,u,d){
  const f=family(id);
  return phase(s,f+'/'+(up?(bank(s)[f+'/Draw']?'Draw':'Equip'):'Unequip'),u,d);
 }
 // Travel is already integrated by the normal edge walker. Use only
 // its world delta here. No inference from camera motion or render ticks.
 const contacts=/* claimant contacts */{};
 let step;
 function endStride(){step=null}
 function advance(dx,dy){
  if(current()!==issue){endStride();return}
  const f=family(maleMotion.held());
  if(bank(issue)!==bodies[issue]||(!player.running&&f!=='free')){endStride();return}
  const key=player.running?'free/Run':'free/Walk';
  const arc=player.running?bodies[issue][key]?.stride:contacts[key],length=dist(dx,dy);
  if(!arc||!length){endStride();return}
  const [pitch,rows]=arc,metres=ppm(issue,armorSize*.94);
  if(!step||step.player!==player||step.arc!==arc)
   step={player,arc,key,t:rows.length===20?2:0};
  step.t+=length/(metres*pitch);
  step.x=dx/length;step.y=dy/length;
 }
 // The measured stride belongs to this take. A resumed mid-edge draw
 // can precede the first delta, in which case the phase still selects Run.
 function issueRun(d){
  if(step?.player===player&&step.key==='free/Run'&&bank(issue)===bodies[issue])
   return strideFrame(d);
  return phase(issue,'free/Run',player.phase%1,d);
 }
 function strideFrame(d){
  const [pitch,rows]=step.arc,n=rows.length;
  const k=Math.round(step.t),index=k%n;
  const frame=cell(issue,step.key,index,d);
  if(!frame)return;
  const mark=rows[index];
  if(!mark||Math.sign(step.x)!==(d<3?1:-1))return frame;
  // Hold the projected native sole on one patch of floor across every
  // exposure of this plant. The sprite and shadow move together. The
  // root, footstep cues, action points and selected facing never move.
  const [age,points]=mark,base=rows[(index-Math.floor(age)+n)%n][1][d];
  const travel=(Math.floor(age)+step.t-k)*pitch;
  frame.support=[base[0]-points[d][0]-travel*step.x,base[1]-points[d][1]-travel*step.y];
  return frame;
 }
 // Presentation on the shared event clock. Never index a donor performance.
 // Original sprite bridges already include their own discharge pixels.
 function shotName(f,a){
  if(f==='rocketLauncher')return 'Launch';
  if(f==='heavy'&&a.mode.weapon==='flamer')return 'Flame';
  if(f==='minigun'||a.mode.burst&&f!=='pistol')return 'Burst';
  return 'Single';
 }
 function issuePose(raw,plain,d){
  const b=bank(issue),c=state.combat,a=c.action,id=maleMotion.held(),f=family(id);
  const cellAt=(name,k=0)=>cell(issue,name,k,d);
  const sample=(name,u)=>phase(issue,name,u,d);
  const rest=()=>cellAt(f+'/Idle')||cellAt('free/Idle');
  if(c.death||c.turn==='down'||a?.kind==='down'||plain===37){
   const clip=c.death?.clip||(c.faceDown?'Forward':'Back');
   const end=clip==='Forward'?'FrontPool':clip==='Back'?'Supine':'';
   const age=a?.kind==='down'?a.t:a?Math.max(0,a.t-a.wind):Infinity;
   const u=age/Math.max(.001,c.death?.duration||a?.span||1);
   if(end&&u>=1)return cellAt('body/'+end);
   const k='body/'+clip;
   return terminal(issue,k,u*(b[k]?.frames.length||1),d);
  }
  if(gate18?.gear){
   const g=gate18;
   if(g.elapsed<g.out)return gear(issue,g.was,false,g.elapsed/g.out,d);
   if(g.next)return gear(issue,g.next,true,(g.elapsed-g.out)/(g.duration-g.out),d);
  }
  if(motion20){
   const m=motion20,t=m.clock-m.step;
   if(t<0)return rest();
   if(t<m.lead)return gear(issue,m.weapon,false,t/m.lead,d);
   const u=(t-m.lead)*11/m.frames;
   if(u<1)return sample(m.frames===9?'free/Pickup':'free/Use',u);
   if(m.lead)return gear(issue,m.weapon,true,(t-m.lead-m.frames/11)/m.lead,d);
   return rest();
  }
  if(a?.reaction&&plain>=38&&plain<58){
   if(plain<46)return sample(b[f+'/Dodge']?f+'/Dodge':'free/Dodge',(plain-38)/8);
   return sample(plain>=52?'free/Hit2':'free/Hit1',((plain-46)%6)/6);
  }
  if(id==='cattleProd'&&b['stick/Reload']){
   const u=maleMotion.batteryPhase(id,a);
   if(u!=null)return sample('stick/Reload',u);
  }
  if(a?.kind==='reload'&&f!=='free'){
   // No verified reload strip. Use the matching weapon's lower/equip
   // actions, or SMG magazine inspection, without a second ammo event.
   const u=a.t/a.span;
   if(f==='smg10')return sample('smg10/Idle',u);
   return sample(f+(u<.5?'/Unequip':'/Equip'),u<.5?2*u:2*u-1);
  }
  if(a?.mode?.weapon&&a.mode.throwing){
   const type=family(a.mode.weapon);
   const k=type==='spear'?'spear/Throw':type==='knife'?'knife/Throw':'free/Throw';
   return marked(issue,k,a.t,a.motion?.release||a.wind,a.span,type==='spear'?8:4,d);
  }
  if(a?.kind==='pistol'&&a.mode?.weapon){
   const type=family(a.mode.weapon);
   const stem=type+'/';
   const shot=stem+shotName(type,a);
   if(b[shot]){
    if(a.t<a.wind)return sample(stem+'Raise',a.t/a.wind);
    const age=a.t-a.wind,hold=Math.max(a.energyHold||0,(a.span-a.wind)*.56);
    if(age<hold||!b[stem+'Lower'])return sample(shot,age/hold);
    return sample(stem+'Lower',(age-hold)/Math.max(.001,a.span-a.wind-hold));
   }
  }
  if(a?.mode?.thrust&&f==='stick'&&b['stick/Slash']){
   const swing=a.mode.swing??goods[id]?.verb==='SWING';
   return marked(issue,swing?'stick/Slash':'stick/Thrust',a.t,a.wind,a.span,swing?7:4,d);
  }
  if(a?.mode?.swing&&f==='knife'&&b['knife/Slash'])
   return marked(issue,'knife/Slash',a.t,a.wind,a.span,5,d);
  if(a?.mode?.thrust&&b[f+'/Thrust'])
   return marked(issue,f+'/Thrust',a.t,a.wind,a.span,f==='knife'?4:3,d);
  if(a&&plain>=9&&plain<19){
   if(f==='knife')return marked(issue,'knife/Slash',a.t,a.wind,a.span,5,d);
   return marked(issue,'free/Punch',a.t,a.wind,a.span,3,d);
  }
  if(a&&plain>=19&&plain<35)return marked(issue,'free/Kick',a.t,a.wind,a.span,b['free/Kick']?.contact??7,d);
  if(player.moving){
   if(f==='free'&&!player.running&&step?.player===player&&step.key==='free/Walk'&&b===bodies[issue])return strideFrame(d);
   if(player.running)return issueRun(d)||cellAt('free/Idle');
   return sample(f+'/Walk',(player.phase*(armorSize===96?2:1))%1);
  }
  if(typeof raw==='string'&&raw.startsWith('@'+f+'/Idle:')&&heldGesture()&&!c.active&&!a)
   return cellAt(f+'/Idle',Number(raw.split(':')[1]));
  if(typeof raw==='string'&&raw.startsWith('@free/Survey:'))
   return cellAt('free/Survey',Number(raw.split(':')[1]));
  return rest();
 }

 function locate(s,raw,plain,d){
  // The claimant's run has its own length and timing. Never index
  // her plates with a male key or use a held fallback while streaming.
  if(typeof raw==='string'&&raw.includes('/Run:')){
   if(player.moving&&player.running){
    if(s===issue)return issueRun(d);
    return direction(s,'free/Run',Number(raw.split(':')[1]),d);
   }
   return cell(s,'free/Idle',0,d);
  }
  if(s===issue)return issuePose(raw,plain,d);
  const b=bank(s),a=state.combat.action;
  const item=maleMotion.held(),f=family(item);

  const text=typeof raw==='string'?raw.replace(/^(?:@|melee\/)/,''):'';
  let [name,i]=text.split(':');i=Number(i);
  if(name.startsWith('body/')){
   if(name==='body/Prone'||name==='body/Pool'||name==='body/Supine'){
    const onBack=name==='body/Supine';
    return cell(s,onBack?'body/Back':'body/Forward',Infinity,d);
   }
   if(b[name]){
    const last=humanFrames.Vault[name]?.length;
    const rawIndex=last&&last!==b[name].frames.length?i*(b[name].frames.length-1)/(last-1):i;
    return terminal(s,name,rawIndex,d);
   }
  }
  if(gate18?.gear){
   const g=gate18;
   if(g.elapsed<g.out)return gear(s,g.was,false,g.elapsed/g.out,d);
   if(g.next)return gear(s,g.next,true,(g.elapsed-g.out)/(g.duration-g.out),d);
  }
  if(motion20){
   const m=motion20,t=m.clock-m.step;
   if(t>=0&&t<m.lead)return gear(s,m.weapon,false,t/m.lead,d);
   const tail=t-m.lead-m.frames/11;
   if(tail>=0&&tail<m.lead)return gear(s,m.weapon,true,tail/m.lead,d);
   if(raw>=400&&raw<420)return cell(s,raw<409?'free/Pickup':'free/Use',raw-(raw<409?400:409),d);
  }
  if(item==='cattleProd'&&b['stick/Reload']){
   const u=maleMotion.batteryPhase(item,a);
   if(u!=null)return phase(s,'stick/Reload',u,d);
  }
  // PlayerCell compresses the dodge to eight legacy slots. A transferred
  // knife dodge has nine keys. Sample the paid reaction like the player.
  if(a?.reaction==='dodge'&&maleMotion.modeled?.[s]?.[f+'/Dodge']&&b[f+'/Dodge'])
   return phase(s,f+'/Dodge',(a.t-a.wind+.125)/.5,d);
  if(a?.reaction&&plain>=38&&plain<58){
   if(plain<46)return phase(s,b[f+'/Dodge']?f+'/Dodge':'free/Dodge',(plain-38)/8,d);
   return hurt(s,f,plain>=52,((plain-46)%6)/6,d);
  }
  if(a?.mode?.weapon&&a.mode.throwing&&!a.motion&&goods[a.mode.weapon]?.weapon?.throwOnly)
   return phase(s,'free/Throw',a.t/a.span,d);
  if(a?.mode?.weapon&&a.kind==='punch'&&(goods[a.mode.weapon]?.weapon?.secondary||
     (a.mode.weapon==='crowbar'&&b['stick/Slash']))){
   const type=family(a.mode.weapon);
   const strike=a.mode.throwing?'Throw':a.mode.swing?'Slash':'Thrust';
   const key=type+'/'+strike;
   if(b[key])return marked(s,key,a.t,a.wind,a.span,b[key].contact??maleMotion.modeled?.[s]?.[key]?.contact??(strike==='Throw'?4:5),d);
   return cell(s,b[baseline(type)]?baseline(type):'free/Idle',0,d);
  }
  if(a?.mode?.weapon==='ripper'&&a.kind==='punch'&&a.mode.thrust)
   return marked(s,'knife/Thrust',a.t,a.wind,a.span,4,d);
  if(a?.mode?.throwing&&a.motion?.release){
   const full=!!b['spear/Cast'];
   return marked(s,full?'spear/Cast':'spear/Throw',a.t,a.motion.release,a.span,full?8:5,d);
  }
  if(a?.mode?.thrust&&a.motion){
   const k='spear/'+a.thrustClip;
   return marked(s,b[k]?k:'spear/Thrust',a.t,a.wind,a.span,3,d);
  }
  if(plain>=9&&plain<19)return marked(s,'free/Punch',a.t,a.wind,a.span,
    s==='Vault13Female'?3:4,d);
  if(plain>=19&&plain<35)return marked(s,'free/Kick',a.t,a.wind,a.span,7,d);
  if(player.moving){
   if(player.running)return phase(s,'free/Run',player.phase%1,d);
   return phase(s,b[f+'/Walk']?f+'/Walk':'free/Walk',(player.phase*(armorSize===96?2:1))%1,d);
  }
  if(name){
   if(name==='pistol/Brow')name='pistol/Idle';
   if(name==='smg10/SnapHigh'&&!b[name])name='smg10/Snap';
   if(name==='smg10/Snap'&&!b[name])name='smg10/Single';
   if(name.endsWith('/FireHigh')&&!b[name])name=name.slice(0,-4);
   if(name.endsWith('/RaiseHigh')&&!b[name])name=name.slice(0,-4);
   if(name==='huntingRifle/Fire'&&a?.mode?.shots===1&&!a.high&&a.motion?.pulses){
    const age=a.t-a.wind;
    return phase(s,'huntingRifle/Single',age/(a.motion.tail+.22),d);
   }
   if(b[name])return direction(s,name,i,d);
  }
  return cell(s,b[baseline(f)]?baseline(f):'free/Idle',0,d);
 }
 // Until this specific suit is modeled, use its complete original
 // female figure. Never superimpose old fitted panels on a new pose.
 function layers(skin,group='free'){
  const b=data.issueOutfits?.[skin];if(!b)return;
  const pending=['free/Idle',group+'/Idle','body/Back'].map(key=>load(b[key])).filter(Boolean);
  if(pending.length)return Promise.all(pending);
 }
 const requested=new WeakMap();
 function outfit(g,d,x,y,h,skin){
  const token={};
  requested.set(g,token);
  const redraw=()=>{
   if(requested.get(g)!==token)return;
   const frame=cell(issue,'free/Idle',0,d,skin)||cell(issue,'free/Idle',0,d,'Vault');
   if(!frame)return;
   g.clearRect(0,0,g.canvas.width,g.canvas.height);
   paint(g,issue,frame,x,y,h,false);
  };
  layers(skin)?.then(redraw);
  redraw();
 }
 const ppm=(actor,h)=>153*castHeight(actor==='VaultFemale'?'Vault13Female':actor,h)/284;
 function paint(g,actor,frame,x,y,h,shadow=true){
  const scale=ppm(actor,h);
  function layer(r){
   const [sx,sy,w,height,ox,oy,p]=r,z=scale/p;
   combatPages.blit(g,frame.page,sx,sy,w,height,x-ox*z,y-oy*z,w*z,height*z);
  }
  if(shadow)window.actorGround2274(g,()=>layer(frame.layers[1]));
  layer(frame.layers[0]);
 }
 // Discharge is the installed light or flame layer. Change only its
 // origin, from the original held socket to the new projected socket.
 function light(g,a,raw,frame,h){
  if(!a?.contact||a.result?.fumble||a.kind!=='pistol')return;
  if(typeof raw!=='string'){
   if(!frame.point)return;
   raw=frame.pose+':'+frame.key;
  }
  const [name,j]=raw.split(':');
  // Optional @ cells are registered by actorTakes.select on the worn
  // outfit. Its flash and the offset we subtract must share that owner.
  const skin=playerSkin();
  const source=raw[0]==='@'&&window.actorTakes?.native(skin,raw)?name.slice(1):name;
  const c=humanFrames[skin]?.[source]?.[Number(j)]?.[frame.d];
  const point=frame.point,scale=ppm(current(),h);
  g.save();
  if(point&&Number.isFinite(c?.[7])&&Number.isFinite(c[8])){
   g.translate(point[0]*scale-c[7]*h/232.5,point[1]*scale-c[8]*h/232.5);
  }
  maleMotion.discharge(g,skin,frame.d,raw,h,a);
  g.restore();
 }
 let lastHand,lastOutfit;
 function hand(id){
  const s=current();
  const skin=s===issue?playerSkin():null;
  if(!s||id===lastHand&&skin===lastOutfit)return;
  lastHand=id;lastOutfit=skin;
  const armor=s===issue&&layers(playerSkin(),family(id));
  return Promise.all([warm(s,id,true),armor]);
 }
 function hero(g,skin,d,raw,x,y,h,plain){
  const s=current();
  if(!s)return;
  hand(gate18?.next||maleMotion.held());
  const f=family(maleMotion.held());
  const running=player.moving&&player.running||typeof raw==='string'&&raw.includes('/Run:');
  const frame=locate(s,raw,plain,d)||(!running&&cell(s,s===issue?f+'/Idle':baseline(f),0,d))||
    cell(s,'free/Idle',0,d)||cell(s,'free/Idle',0,d,'Vault');
  if(!frame)return s===issue;
  const b=state.combat;
  const rest=raw==='body/Supine:0'||raw==='body/Pool:0';
  if(rest&&state.hp===0){
   const stain=raw==='body/Pool:0'?raw:'wound';
   maleMotion.ground(g,s,d,stain,x,y,ppm(s,h)*232.5/127.5);
  }
  if(frame.support){
   const z=ppm(s,h);
   x+=frame.support[0]*z;y+=frame.support[1]*z;
  }
  g.save();g.translate(Math.round(x),Math.round(y));
  if(state.sneak)g.globalAlpha=.62;
  paint(g,s,frame,0,0,h);
  if(s!==issue)light(g,b.action,raw,frame,h);
  g.restore();
  return frame;
 }
 function inventory(g,row,x,y,h,id){
  const s=current();if(!s)return;
  const f=family(id);
  const frame=cell(s,s===issue?f+'/Idle':baseline(f),0,row)||cell(s,'free/Idle',0,row)||
    cell(s,'free/Idle',0,row,'Vault');
  if(!frame)return s===issue;
  paint(g,s,frame,x,y,h,false);
  return true;
 }
 function point(a,d,xy){
  const s=current();if(!s||!a?.mode?.weapon)return;
  const f=family(a.mode.weapon);
  if(s===issue){
   const release=a.mode.throwing&&bank(s)[f+'/Throw']?.release;
   const take=bank(s)[f+'/'+shotName(f,a)],tip=release?.[d]||take?.point?.[0]?.[d];
   if(!tip)return xy;
   const scale=ppm(s,armorSize*.94);
   return [xy[0]+tip[0]*scale,xy[1]+tip[1]*scale];
  }
  let key,i=0;
  if(f==='rocketLauncher'){key=f+'/Launch';i=1}
  else if(f==='heavy')key=f+'/'+(a.mode.weapon==='flamer'?'Flame':a.mode.burst?'Burst':'Single');
  else if(f==='pistol'){key=f+'/'+(a.high?'High':'Low');i=a.high?3:2}
  else if(f==='smg10'){
   key=f+'/'+(a.mode.burst?'Fire':'Snap')+(a.high?'High':'');
   i=1;
  }else if(f==='huntingRifle'){
   key=f+'/'+(a.high?'FireHigh':a.mode.burst?'Fire':'Single');
  }else if(f==='minigun')key=f+'/Burst';
  else if(f==='spear'){
   if(a.mode.throwing){
    const cast=!!bank(s)['spear/Cast'];key=cast?'spear/Cast':'spear/Throw';i=cast?7:4;
   }else{key=bank(s)['spear/'+a.thrustClip]?'spear/'+a.thrustClip:'spear/Thrust';i=3}
  }
  const mark=bank(s)[key]?.point?.[i]?.[d];if(!mark)return;
  const size=ppm(s,armorSize*.94);
  return [xy[0]+size*mark[0],xy[1]+size*mark[1]];
 }
 // A decode miss must never reveal a different identity or leave
 // the actor upright. Latch the matching ground sector through retry.
 const fallback=new WeakSet();
 function terminal(s,name,i,d){
  const battle=state.combat;
  if(s===issue){
   const b=bank(s);
   if(!b[name])name=battle.faceDown?'body/Forward':'body/Back';
   const end=name==='body/Back'?'Supine':name==='body/Forward'?'Prone':'';
   if(end&&i>=b[name].frames.length-1)return cell(s,'body/'+end,0,d);
   return cell(s,name,i,d)||cell(s,'body/Prone',0,d,'Vault');
  }
  const ready=!fallback.has(battle)&&cell(s,name,i,d);
  if(ready||state.hp!==0)return ready;
  fallback.add(battle);
  const sector=battle.faceDown?'body/Forward':'body/Back';
  const n=bank(s)[name]?.frames.length||1;
  return phase(s,sector,n===1?1:i/(n-1),d);
 }
 function fallen(g,clip,i,n,d,x,y,h){
  const s=current();if(!s)return;
  const key=s===issue&&!bank(s)['body/'+clip]?'body/Forward':'body/'+clip;
  const count=bank(s)[key]?.frames.length||1;
  const frame=terminal(s,key,n===1?count-1:Math.floor(i*count/n),d);
  if(!frame)return;
  paint(g,s,frame,x,y,h);
  return frame;
 }
 function anticipate(id){
  const s=current();if(!s)return;
  if(s===issue)layers(playerSkin(),'body');
  const names=id==='claw'||id==='sting'?['Chunk','Chest']:
   {laser:['Chopped'],fire:['Crispyfall','Burnout'],plasma:['Crispyfall','Meltdown'],
   electrical:['ElectricFall','ElectricAsh']}[goods[id]?.weapon?.energy];
  const wanted=names||(['smg10','combatShotgun','huntingRifle'].includes(id)?['Ripped','Explode','Chunk']:['Chunk']);
  return Promise.all(wanted.map(name=>load(bank(s)['body/'+name])));
 }
 return {select,current,surveyClock,heldGesture,layers,outfit,family,advance,endStride,intake,claimantReady,beginClaimant,resumeClaimant,preview,record,hand,hero,point,fallen,anticipate,inventory,shelter,travel,fleeing,flight,dress,city,resident,intervention,released,
  lookup:cell,prepare:warm,keys:s=>Object.keys(bank(s)||{}),usage:()=>({pages:images.size,pixels,failed:bad.size})};
}
