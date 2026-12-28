'use strict';
// Deterministic source replay at single millisecond resolution. The browser
// inventory test checks the page, origin, look and layer for these keys.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const engine=path.resolve(__dirname,'../engine');
const read=file=>fs.readFileSync(path.join(engine,file+'.js'),'utf8');
const figures=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):read('frames');
const modules=read('modules');
const within=(start,end)=>modules.slice(modules.indexOf(start),modules.indexOf(end,modules.indexOf(start)));
const source=figures+'\n'+read('male')+'\n'+within('const high18=','function flash18(')+
  within('function step20(','function reach20(')+'\n';
const context={
  location:{protocol:'file:',search:'?motionLab'},window:{},URLSearchParams,URL,
  document:{baseURI:'file:///',documentElement:{style:{setProperty(){}}}},
  player:{x:220,y:340,row:0,dir:1},state:{combat:{}},armorSize:148,now:0,reduced:false,
  audio:{play(){}},handAction:()=>context.weapon,armed18:()=>!!context.weapon,
  playerSkin:()=>context.skin,dist:(x,y)=>Math.hypot(x,2.31*y),heading:(d,r)=>d>0?1+r:4-r,
  duelOffset:()=>0,facing:()=>1,inBattle:()=>false,ready:true,modal:{open:false},
  syncAttackMode(){},renderScene16(){},gate18:null,motion20:null,limit:(x,a,b)=>Math.max(a,Math.min(x,b)),
  hasTrait21:()=>false
};
vm.createContext(context);
vm.runInContext(source+';Object.assign(globalThis,{maleMotion,humanFrames,runCells,phases22,walkArc22,knuckles22,shot26,step20})',context);
const {player,state,maleMotion:m,humanFrames:h,runCells:r,phases22:p,walkArc22:arcs,shot26,step20}=context;
let steps=0,cases=0,contacts=0;
const series=(ms,get)=>{
  const samples=[];
  for(let i=0;i<ms;i++){
    const label=get(i);
    if(label!==samples.at(-1))samples.push(label);
  }
  return samples;
};
const equal=(a,b)=>{assert.deepEqual(Array.from(a),Array.from(b));cases++};
const gear=['pistol','pistol223','plasmaPistol','huntingRifle','combatShotgun','laserRifle','smg10','spear'];
for(const skin of Object.keys(arcs)){
 context.skin=skin;
 const check=k=>{
   steps++;
   if(typeof k==='number')return k;
   const [s,i]=k.split(':'),f=s.endsWith('/Run')?r[skin][s.slice(0,-4)]:h[skin][s];
   assert(f?.[i]?.length===6,skin+' '+k);
   return k;
 };
 const strikes=[109,110,111,'body/Drive:0',112,'body/Drive:1','body/Drive:2',113,'body/Drive:3',114,115,116,117,118];
 equal(series(667,t=>check(m.actionPose({kind:'punch',t:t/1000}))),strikes);
 const enemy=t=>m.npcPose({kind:'npcPunch',span:.56,wind:.22,t});
 equal(series(560,t=>check(enemy(t/1000))),strikes);
 for(const u of [-.003,0,.003]){
   assert.equal(m.punch(.3+u),113);assert.equal(enemy(.22+u),113);
 }
 contacts+=2;
 for(const delay of [0,.008,.031,.062,.075]){
   const t=.22+delay;
   assert.equal(m.npcPose({kind:'npcPunch',span:.56,wind:.22,t,impactFrame:t}),113);
   contacts++;
 }
 for(const height of [96,148,214])for(let i=0;i<6;i++){
   context.armorSize=height;
   player.dir=i<3?1:-1;player.row=i<3?i-1:4-i;
   const [u,v]=context.knuckles22[skin][i],s=height*(skin==='T51b'?1:.94)/232.5;
   equal(m.punchPoint(),[Math.round(player.x)+u*s,Math.round(player.y)+v*s]);
 }
 player.dir=1;player.row=0;
 for(const height of [96,148,214])for(const scale of [.87,.91,1.025]){
   context.armorSize=height;
   const k={scale,skin},a=arcs[skin].free;
   const px=height*scale*(skin==='T51b'?123:127.5)/232.5;
   const seq=Array.from({length:16},(_,j)=>m.walkPose(skin,null,j));
   for(let lap=0;lap<3;lap++){
     equal(a.slice(0,16).map(x=>check(m.npcStep(k,(x+lap*a[16])*px))),seq);
   }
 }
 context.armorSize=148;
 for(const id of gear){
  context.weapon=id;
  const w=m.family(id),d=m.duration(id);
  const opening=series(d,t=>check(m.swap({was:null,next:id,out:0,elapsed:t})));
  const closing=series(d,t=>check(m.swap({was:id,next:null,out:d,elapsed:t})));
  equal(opening,p[w+'/Equip']);equal(closing,opening.slice().reverse());
  if(m.pistol(id)){
   const order=p['pistol/Idle'];
   equal(series(1156,t=>check(m.idle(id,t/1000))),[...order.slice(0,-1),order[0]]);
   for(const high of [false,true]){
    const s=high?shot26.high:shot26.low,a={high,mode:{weapon:id}};
    const fire=series(s.end,ms=>{a.t=ms/1000;return check(context.shotPose26(a))});
    equal(fire,p[high?'pistol/High':'pistol/Low']);
    for(let i=0;i<s.ms.length;i++){
      a.t=s.ms[i]/1000;assert.equal(context.shotPose26(a),m.frame(id,high?'High':'Low',i));
    }
    contacts++;
   }
  }else if(w==='huntingRifle'){
   equal(series(15*115,t=>check(m.idle(id,t/1000))),p['huntingRifle/Idle']);
  }
  if(!m.pistol(id))for(const high of [false,true])for(const shots of [1,3,10]){
    const mode={weapon:id,shots,throwing:id==='spear'&&high};
    const motion=m.timing(mode,high),a={mode,motion,t:0,wind:motion.wind,high,thrustClip:'Thrust'};
    const keys=series(Math.round(motion.span*1000),ms=>{a.t=ms/1000;return check(m.actionPose(a))});
    if(id==='spear'){
     equal(keys,p['spear/'+(mode.throwing?'Throw':'Thrust')]);
     if(!mode.throwing){
      assert.equal(motion.wind,.300);assert.equal(motion.span,.900);
      for(const clip of ['Thrust','Low','Near']){
       a.thrustClip=clip;
       equal(series(900,ms=>{a.t=ms/1000;return check(m.actionPose(a))}),p['spear/'+clip]);
       const beats=[0,.072,.154,.300,.392,.506,.628,.714,.800];
       for(const [i,t] of beats.entries()){
        a.t=t;assert.equal(check(m.actionPose(a)),m.frame(id,clip,i));
       }
       a.t=.299;assert.notEqual(check(m.actionPose(a)),m.frame(id,clip,3));
       a.t=.300;assert.equal(check(m.actionPose(a)),m.frame(id,clip,3));contacts++;
      }
     }
    }
    if(id!=='spear'){
     const raise=p[w+'/Raise'+(high?'High':'')];
     equal(keys.slice(0,raise.length),raise);
     equal(keys.slice(-raise.length),raise.slice().reverse());
     for(const [i,t]of motion.pulses.entries()){
      a.t=a.wind+t;
      const shot=m.frame(id,'Fire'+(high?'High':''),2*i+(w==='smg10'?1:0));
      assert.equal(m.actionPose(a),shot);
      assert(Math.abs(m.emit(a))<1e-5);contacts++;
     }
    }
  }
  if(id!=='spear'){
    const a={weapon:id,t:.24,kind:'npcShoot',wind:.24,span:.62};
    assert.equal(check(m.npcPose(a)),m.npcShot(id));
    for(const delay of [0,.008,.031,.062,.075]){
      const t=a.wind+delay;
      assert.equal(check(m.npcPose({...a,t,impactFrame:t})),m.npcShot(id));contacts++;
    }
    series(620,t=>{a.t=t/1000;return check(m.npcPose(a))});
    for(let dir=0;dir<6;dir++){
      const u=m.npcMuzzle({x:0,y:0,skin,scale:.9,dir},id);
      assert(u.every(Number.isFinite));
    }
  }
 }
 for(const first of [400,409]){
  for(const weapon of [null,'pistol','laserRifle','spear']){
   const lead=m.duration(weapon)/1000,at=first===400?4:5;
   let count=0;
   const take=context.motion20={owner:state,lead,at,step:0,weapon,clock:0,first,frames:first===400?9:11,
    commit(){assert(!count++);assert(Math.abs(take.clock-lead-at/11)<.0011)}};
   const trace=series(Math.ceil((lead*2+take.frames/11)*1000),()=>{step20(.001);return check(take.pose)});
   assert.equal(count,1);contacts++;
   assert.equal(trace.filter(k=>String(k).startsWith('body/')).length,first===400?8:4);
   context.motion20=null;
  }
 }
 for(const clip of ['Back','Forward','Chest','Chunk','Climb']){
  m.reset();context.weapon=null;
  const lab=context.window.GateMotionLab;
  assert(lab.play(clip,skin,1));
  const samples=series(m.demo.sequence.length*95,t=>{m.demo.t=t/1000;return check(lab.sample().pose)});
  for(const k of clip==='Climb'?['LadderIn','LadderOut']:clip==='Forward'?['Forward','RiseChest']:clip==='Back'?['Back','RiseBack']:[clip]){
   const order=p['body/'+k];
   const start=samples.indexOf(order[0]);
   assert(start>=0);equal(samples.slice(start,start+order.length),order);
  }
  lab.stop();
 }
 for(const [clip,wind,first]of [['Chest',.25,3],['Chunk',.25,1]]){
   const count=h[skin]['body/'+clip].length;
   const attack={kind:clip==='Chest'?'sting':'claw',wind,pending:{hit:true,damage:15,critical:true},t:0};
   state.combat.death=null;state.hp=10;
   const sample=series(250,t=>{attack.t=t/1000;return m.actionPose(attack)});
   const order=p['body/'+clip];
   equal(sample.filter(Boolean),order.slice(0,order.indexOf('body/'+clip+':'+first)));
   state.combat.death={first,count,clip};
   const fall=series(95*(count-first),t=>{attack.t=wind+t/1000;return check(m.actionPose(attack))});
   equal(fall,order.slice(order.indexOf('body/'+clip+':'+first)));
   state.combat.death=null;
 }
 for(const size of [96,148,214])for(const id of [null,...gear]){
   m.reset();context.armorSize=size;context.weapon=id;context.now=0;
   player.moving=player.running=false;player.phase=0;m.beginStep();player.moving=true;
   const arc=arcs[skin][m.family(id)||'free'],ppm=size*(skin==='T51b'?123:.94*127.5)/232.5;
   const seen=new Set();
   // One pixel or less per step. The support interval's world motion
   // must equal the calibrated travel, regardless of display scale.
   let last;
   for(let x=0;x<3*arc.at(-1)*ppm;x+=.75){
    m.runStep(.75,0);context.now+=.75*.32/84;player.phase=(context.now/.64)%1;
    const key=check(m.carry(player,id));
    const [dx,dy]=m.stance(skin,1,key,size);
    assert([dx,dy].every(Number.isFinite)&&Math.abs(dx)<.12*ppm);
    if(context.now>.28){
      const k=Array.from({length:16},(_,i)=>m.walkPose(skin,id,i)).indexOf(key);
      assert(k>=0);seen.add(k);
      const stop=x+dx;
      if(last){
       const travel=(arc[k]-arc[last.k]+(k<last.k?arc.at(-1):0))*ppm;
       assert(Math.abs(stop-last.stop-travel)<.0001,[skin,id,last.k,k]);
      }
      last={k,stop};
    }
   }
   assert.equal(seen.size,16);
   m.finishStep();player.moving=false;
   if(m.authored(id)){
    const stop=series(240,()=>{const v=check(m.restPose(id));context.now+=.001;return v});
    assert.equal(stop.length,m.family(id)==='huntingRifle'?8:4);
   }
   m.cancelRoute();
 }
 console.log(skin,steps,'samples',cases,'schedules',contacts,'contacts');
}
console.log('PASS on original action clocks, registration, steps, aliases and handoffs');
