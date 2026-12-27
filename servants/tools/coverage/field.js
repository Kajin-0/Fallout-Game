'use strict';
// The private registration adds only artwork. All ages come from existing
// combat clocks. A missing plate keeps the previous presentation.
function fieldClips(data){
 const pending=new Map(),ready=new Map(),active=new Map(),rests=new Map();
 function load(take){
  if(!take)return;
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
 const prepare=()=>Promise.all([...Object.values(data.floors),...Object.values(data.lair||{}),data.roll].map(load));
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
 function supported(t){
  if(!t||t.isRat||t.isDog||t.prone||t.ko>0||Appearance.clean(t.appearance))return;
  return data.endings?.[t.skin];
 }
 function prime(t,id){
  if(!reduced&&t?.isNpc&&t.weapon&&!t.dead&&
     ['huntingRifle','smg10'].includes(maleMotion.family(t.weapon))){
   window.actorTakes?.prepare(t.skin,t.weapon);
  }
  if(goods[id]?.weapon?.throwOnly&&goods[id].weapon.energy==='explode')readyBlast();
  if(t?.roadDog){
   const watch=load(data.trail);
   return id==='rocketLauncher'?Promise.all([watch,readyBlast()]):watch;
  }
  if(id==='rocketLauncher')return readyBlast();
  if(!t?.isNpc||t.dead)return;
  const bank=supported(t);
  if(!bank||!['smg10','combatShotgun','huntingRifle'].includes(id))return;
  const jobs=[load(bank.Ripped)];
  if(hasTrait21('bloodyMess'))jobs.push(load(bank.Explode));
  return Promise.all(jobs);
 }
 function finish(t,a,hp){
  if(!t.dead||t.death||t.hp!==0||!t.isNpc)return;
  const bank=supported(t);
  if(!bank)return;
  const clip=maleMotion.shotOutcome(a,hp)?.clip,take=bank[clip];
  // No mid-fall swap if decoding misses the actual contact.
  if(!take||!ready.has(take))return;
  t.terminalPose=clip;
 }
 function takeFor(t){
  const key=t.terminalPose??t.death?.terminalPose;
  if(key==='Ripped'||key==='Explode')return supported(t)?.[key];
 }
 function endTime(t){
  const take=takeFor(t);
  if(take)return .095*take.frames.length;
 }
 function layersAt(take,i,d){
  const last=take.frames.length-1;
  const id=i===last&&rests.get(take)?.[d];
  let image=id?.image||ready.get(take);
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
 function finalFrame(g,take,i,d,x,y,h){
  const result=layersAt(take,i,d);
  if(!result)return false;
  const {page:image,layers:pair}=result;
  for(const cell of [pair[1],pair[0]])draw(g,image,cell,Math.round(x),Math.round(y),h*170/310/cell[6]);
  return true;
 }
 function terminal(g,t,x,y,h,row){
  const take=takeFor(t);
  if(!take)return false;
  const last=take.frames.length-1;
  const i=reduced?last:Math.min(last,Math.max(0,Math.floor(((t.fallT??10)+1e-7)/.095)));
  return finalFrame(g,take,i,t.downDir??row,x,y,h);
 }
 const falls=new WeakMap(),prepared=new Map();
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
  if(clip==='idle'&&bank.Survey){
   const page=ready.get(bank.Survey);
   const key=page&&resting(t,bank.Survey.frames.length);
   if(Number.isInteger(key))return {page,layers:bank.Survey.frames[key][t.dir??2],pose:'Survey',key,floor:false};
  }
  if(!(t.dead||t.prone||t.ko||t.downed))return;
  const ending=t.dead&&takeFor(t);
  if(ending){
   const last=ending.frames.length-1;
   const key=reduced?last:Math.min(last,Math.max(0,Math.floor(((t.fallT??10)+1e-7)/.095)));
   const render=layersAt(ending,key,t.downDir??t.dir??2);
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
     t.dead&&!t.prone&&!t.ko?age/.68:1;
  }
  const take=bank[pose],page=ready.get(take);
  if(!page)return;
  const n=take.frames.length;
  const key=clampCity(reduced?1:u,n);
  const layers=take.frames[key][t.downDir??t.dir??2];
  const floor=t.dead&&(u>=1||reduced);
  return {page,layers,pose,key,floor,age:age-(t.prone||t.ko?0:.68)};
 }
 function clampCity(u,n){return Math.min(n-1,Math.max(0,Math.floor(u*n)))}
 // Match the existing .22 second displacement. Keep it scoped to the
 // attack that earned it. A replacement action, load or cancellation
 // cannot move a new target. Never shift the hex or rotate the actor.
 const pushes=new WeakMap();
 function pushed(a,t,to){
  if(reduced||!t.isNpc||t.isFoe||t.isRat||t.isDog||t.skin==='Radscorpion')return;
  const span=Math.min(.22,a.span-a.t);
  if(span>0)pushes.set(a,{t,x:t.x-to.x,y:t.y-to.y,start:a.t,span});
 }
 function displacement(t){
  const a=state.combat.action,p=pushes.get(a);
  if(!p||p.t!==t||t.dead||a.t<p.start||a.t>=p.start+p.span)return;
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
 // The packet in the staged launcher already supplies a resolved
 // destination. Keep its last point fixed even if the target moves.
 // The WeakMap owns presentation only, with no volley or saved state.
 const blasts=new WeakMap();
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
 function detonation(g,a,x,y,age){
  if(age<0||age>=.384||!data.impact||reduced||a.result?.fumble)return -1;
  const image=ready.get(data.impact);
  if(!image)return -1;
  const key=Math.min(7,Math.floor((age+1e-7)/.048));
  const r=data.impact.frames[key];
  draw(g,image,r,Math.round(x),Math.round(y),armorSize*.94*170/310/r[6]);
  return key;
 }
 function arrival(g,a,tx,ty,age,life){
  if(!data.impact||reduced||(!a.wall&&!a.result?.hit)||a.result?.fumble)return;
  let b=blasts.get(a);
  if(!b){
   b={tx,ty,end:life*.68};
   blasts.set(a,b);
  }
  if(age>=b.end)window.fieldMotion.detonation(g,a,b.tx,b.ty,age-b.end);
 }
 function afterFlight(g,a,age){
  const b=blasts.get(a);
  if(b)window.fieldMotion.detonation(g,a,b.tx,b.ty,age-b.end);
 }
 return {prepare,resting,spread,den,prime,finish,endTime,terminal,readyCity,knock,city,pushed,displacement,
         readyBlast,area,areaPlate,detonation,arrival,afterFlight,approach,trailFrame,rolling};
}
