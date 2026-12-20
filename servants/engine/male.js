'use strict';
// Standard Human Male. Each sprite stores its own offset from one world-space
// origin. The marker after the rectangle is either a muzzle or the spear tip.
const maleMotion = (() => {
 const sheets=[], rifles=new Set(['huntingRifle','combatShotgun','laserRifle']);
 const sidearms=new Set(['pistol','pistol223','plasmaPistol']);
 const pistol=id=>sidearms.has(id);
 const authored=id=>pistol(id)||rifles.has(id)||id==='smg10'||id==='spear';
 const held=()=>armed18()?handAction(state):null;
 // Only the carried silhouette is shared. Combat continues to use the item ID.
 const family=id=>rifles.has(id)?'huntingRifle':id;
 const frame=(id,k,i)=>family(id)+'/'+k+':'+i;
 let landing=null,carryKey=null;
 function carry(p,id){
  const i=Math.floor(p.phase*(armorSize===96?16:8))%8;
  if(p===player){
   carryKey={actor:p,id,i,at:now};
   landing=null;
  }
  return walk(id,i);
 }
 function finishStep(){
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
 function interrupt(){landing=carryKey=null}
 const body=(k,i)=>frame('body',k,i);
 function rect(skin,row,pose){
  const [k,i]=pose.split(':');
  return humanFrames[skin][k][i][row];
 }
 async function load(){
  await Promise.all(humanSheets.map(async(src,i)=>{sheets[i]=await loadImage('Human motion '+i,src,45000)}));
 }
 // Apply the same stance correction to the actor and its cached shadow.
 // Bound small-scale offsets when a full hex exceeds the displayed stride.
 function stance(skin,row,pose,h){
  const [step,dx,dy]=humanPlants[skin][row][+pose.split(':')[1]];
  const travel=armorSize===96?step/8:step/4;
  const x=dx*h/232.5-travel*[42,84,42,-42,-84,-42][row];
  const y=dy*h/232.5-travel*[-40,0,40,40,0,-40][row];
  const f=Math.min(1,h*.043/Math.max(.001,Math.hypot(x,y)));
  return [x*f,y*f];
 }
 function draw(g,skin,row,pose,x,y,h){
  const [page,u,v,w,a,ox,oy]=rect(skin,row,pose),s=h/232.5;
  if(pose==='body/Pool:0'){
   g.save();g.translate(x,y);
   const angle=[-1.05,0,1.05,2.09,Math.PI,4.19][row];
   g.scale(1,.383);g.rotate(angle);g.fillStyle='#490809db';
   g.beginPath();g.ellipse(42*s,0,115*s,74*s,0,0,Math.PI*2);g.fill();
   for(let j=0;j<19;j++){
    const t=j*2.39;g.beginPath();g.ellipse((41+100*Math.cos(t))*s,63*Math.sin(t)*s,(7+j%6*4)*s,(5+j%5*3)*s,t,0,Math.PI*2);g.fill();
   }
   g.restore();
  }
  g.drawImage(sheets[page],u,v,w,a,x-ox*s,y-oy*s,w*s,a*s);
 }
 const duration=id=>id?(id==='spear'?800:480):0;
 const equip=(id,i)=>authored(id)?frame(id,'Equip',i):gunPose18('Equip',i);
 const walk=(id,i)=>authored(id)?frame(id,'Walk',i):gunPose18('Walk',i);
 function idle(id,clock=now){
  if(!authored(id))return gunPose18('Idle',0);
  if(id==='spear')return frame(id,'Ready',0);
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
  if(!authored(id)||pistol(id))return null;
  if(id==='spear')return mode.throwing?{wind:.68,span:1.055,release:.45}:{wind:.3,span:.9};
  const sm=id==='smg10',raise=sm?4:5,step=high?.085:.076;
  const gap=sm?.055:.13,shots=mode.shots,groups=Math.min(3,shots);
  const wind=raise*step+(sm?.068:0);
  const pulses=Array.from({length:groups},(_,j)=>Math.floor(j*shots/groups)*gap);
  const tail=Math.max(.136,shots*gap);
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
  if(id==='spear'){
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
  if(!a.motion?.pulses)return a.t-a.wind;
  if(a.result?.fumble||a.t-a.wind>=a.motion.tail)return Infinity;
  const [,age,width]=segment(a);
  return age<Math.min(.066,width*.56)?age:Infinity;
 }
 // Select a real, rigid grip and lunge at commit. Hex range, hit rolls and
 // target remain unchanged. Account for projected depth and adjacent duel spacing.
 function thrustClip(high){
  const f=state.combat.foe;
  const x=f.x+facing()*duelOffset(),y=f.y-armorSize*(high?.54:.23);
  const distance=k=>{
   const [u,v]=point(null,frame('spear',k,3));
   return Math.hypot(x-u,y-v);
  };
  return ['Thrust','Low','Near'].sort((a,b)=>distance(a)-distance(b))[0];
 }
 function origin(){
  return [Math.round(player.x-facing()*duelOffset()),Math.round(player.y)];
 }
 function point(a,pose=attack(a),at=7){
  const skin=playerSkin(),row=heading(player.dir,player.row);
  const data=rect(skin,row,pose),s=armorSize*(skin==='T51b'?1:.94)/232.5;
  const [x,y]=origin();return [x+data[at]*s,y+data[at+1]*s];
 }
 // The held spear is part of the mesh bake. Only after release is the free
 // projectile drawn here, anchored to both measured endpoints of the last grip.
 function flight(a){
  if(!a?.mode?.throwing||!a.motion||a.t<a.motion.release||a.contact)return;
  const z=frame('spear','Throw',4),tip=point(a,z);
  const f=state.combat.foe,t=(a.t-a.motion.release)/(a.wind-a.motion.release);
  const tx=f.x+facing()*duelOffset(),ty=f.y-armorSize*(a.high?.54:.23);
  const row=heading(player.dir,player.row);
  const [u,v,w,h,px,py]=spearFlight[row];
  const s=armorSize*(playerSkin()==='T51b'?164/170:.94)/232.5;
  ctx.save();ctx.translate(tip[0]+(tx-tip[0])*t,tip[1]+(ty-tip[1])*t-armorSize*.18*Math.sin(t*Math.PI));
  ctx.rotate(facing()*t*.21);
  ctx.drawImage(sheets.at(-1),u,v,w,h,-px*s,-py*s,w*s,h*s);
  ctx.restore();
 }
 function actionPose(a){
  if(a?.kind==='down'||state.combat.turn==='down'){
   const front=state.combat.faceDown;
   if(!a)return body(front?'Prone':'Supine',0);
   const count=front?6:10;
   return body(front?'Forward':'Back',Math.min(count-1,Math.floor(count*a.t/a.span)));
  }
  if(a?.motion)return attack(a);
  return null;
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
 return {load,draw,stance,family,carry,finishStep,interrupt,restPose,pistol,stage,thrustClip,held,duration,frame,authored,walk,equip,idle,swap,timing,attack,emit,point,flight,actionPose,reset,sample,tick,get demo(){return demo}};
})();
