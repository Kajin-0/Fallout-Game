'use strict';
// Local deterministic fixture. No query string, animation commands or assigned combat outcomes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const file=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
const film=process.argv.includes('--film'),pixels=process.argv.includes('--pixels');
fs.mkdirSync(out,{recursive:true});
const privateSFX=process.argv.includes('--private-sfx');
function harness({pixels,reference,privateSFX}){
 const check=(ok,why)=>{if(!ok)throw Error(why)};
 check(!window.GateMotionLab&&!maleMotion.demo&&!location.search,'normal game only');
 const next=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>f===frame?0:next(f);
 const draw=drawCast,paint=ctx.drawImage.bind(ctx),cue=audio.play.bind(audio);
 const counter=rollCounter,impact=makeImpact,enemy=enemyAction;
 const random=Math.random;
 let log,mode,armed=false,observed,light,stain,shadow,expected,refs;
 const imageIds=new Map();
 const buffer=document.createElement('canvas'),g=buffer.getContext('2d',{willReadFrequently:true});
 const stamps=[];
 const known=(im,id)=>{
  if(!imageIds.has(id)){
   check(im.complete&&im.src.includes(humanSheets[id]),'unmatched page '+id);
   imageIds.set(id,im);
  }
  return im===imageIds.get(id);
 };
 const coords=(a,b)=>b&&b.slice(1,5).every((v,i)=>v===a[i]);
 audio.play=(id,...args)=>{if(armed)log.sounds.push(id);return cue(id,...args)};
 enemyAction=()=>{if(armed)log.actions++;return enemy()};
 rollCounter=kind=>{
  if(!armed)return counter(kind);
  // Allow the first claw to miss if the fixture is testing the sting.
  const vals=kind===mode.kind?[.01,mode.crit?.01:.65,mode.block?0:.79]:[.999];
  const save=Math.random;
  let n=0;
  Math.random=()=>vals[n++]??.69;
  try{const result=counter(kind);log.rolls.push({kind,n,...result});return result}
  finally{Math.random=save}
 };
 makeImpact=a=>{
  if(!armed)return impact(a);
  const c=state.combat,before=state.hp,foe=c.foe.hp,save=Math.random;
  const list=mode.bad==='jam'?[.995,.99,.1]:mode.bad==='misfire'?[.995,.99,.89]:mode.bad==='miss'?[.995,.01]:null;
  if(mode.id)Math.random=()=>list?.shift()??(mode.bad==='miss'?.953:.21);
  try{
   const r=impact(a);
   log.impacts.push({kind:a.kind,before,after:state.hp,foe,left:c.foe.hp,at:a.t,wind:a.wind,...a.result});
   if(c.death){
    check(!log.lethal&&Object.isFrozen(c.death),'crossing');
    log.lethal=c.death;
   }
   return r;
  }finally{Math.random=save}
 };
 let active=null;
 ctx.drawImage=(img,...a)=>{
  if(active){
   const {skin,row,pose,h,base,aux}=active;
   const ground=humanGround[pose]??(pose==='body/Supine:0'&&state.combat.death?humanGround.wound:null);
   if(ground&&known(img,humanSheets.length-2)){
    check(ground[row].slice(0,4).every((v,j)=>v===a[j]),'stain rectangle');
    stain=true;
   }
   if(coords(a,aux.shadows[pose]?.[row])&&known(img,aux.shadows[pose][row][0]))shadow=true;
   if(coords(a,aux.lights[pose]?.[row])&&known(img,aux.lights[pose][row][0])){
    check(!light,'double flash');light=pose;
   }
   if(coords(a,base)&&known(img,base[0])){
    active.painted=true;
    // Independent replay from the reference reel rectangles over the actual
    // scene immediately before the actor. Compare the finished canvas pixels.
    if(pixels&&mode.pixel&&pose.includes('/Fire')&&!stamps.some(v=>v.pose===pose&&v.row===row)){
     const [key,i]=pose.split(':'),r=reference.table[key][i][row];
     check(skin==='Vault'&&coords(a,r),'film plate');
     const t=ctx.getTransform(),s=h/232.5*2/3;
     buffer.width=ctx.canvas.width;buffer.height=ctx.canvas.height;
     g.drawImage(ctx.canvas,0,0);g.setTransform(t);
     active.compare={s,t,r,lit:reference.lights[pose]?.[row]};
    }
   }
   if(active.compare){
    const {s,r,lit}=active.compare;
    const rec=light?lit:r;
    check(rec&&coords(a,rec),'reel cell mismatch '+pose);
    g.drawImage(img,...rec.slice(1,5),-rec[5]*s,-rec[6]*s,rec[3]*s,rec[4]*s);
   }
  }
  return paint(img,...a);
 };
 drawCast=(...args)=>{
  if(!armed||!args[6])return draw(...args);
  const [skin,row,pose,x,y,h]=args;
  observed=[skin,row,pose];light=null;shadow=stain=false;
  if(typeof pose!=='string')return draw(...args);
  const [k,i]=pose.split(':');
  active={skin,row,pose,h,base:humanFrames[skin][k][i][row],aux:humanLayers[skin]};
  try{
   const res=draw(...args);
   check(active.painted,'actor did not paint '+pose);
   if(active.aux.shadows[pose])check(shadow,'missing shadow '+pose);
   if(active.compare){
    const {t,lit}=active.compare;
    check(!!light===!!lit,'lit key '+pose);
    const bounds=[Math.round(t.e)-250,Math.round(t.f)-285,500,315];
    const a=ctx.getImageData(...bounds).data,b=g.getImageData(...bounds).data;
    let total=0,worst=0;
    for(let j=0;j<a.length;j++){const v=Math.abs(a[j]-b[j]);total+=v;worst=Math.max(v,worst)}
    stamps.push({pose,row,lit:!!light,channels:a.length,total,worst});
    check(total/a.length<.05,'composite error '+pose+' '+total/a.length);
   }
   return res;
  }finally{active=null}
 };
 window.testStart=spec=>{
  armed=false;mode=spec;Math.random=()=>.61;restart();setSize(214);
  if(spec.armor){state.bag[spec.armor]=1;wear(state,spec.armor)}
  else wear(state,null);
  state.hp=spec.hp??(spec.id?65:1);state.poison=spec.poison?2:0;state.poisonSeconds=spec.poison?5:0;
  if(spec.trait)state.traits=['bloodyMess'];
  const c=state.combat,id=spec.id;
  if(id){
   state.bag[id]=1;state.active=0;check(equip(state,id,0),'equip');
   const mag=weaponState();mag.rounds=spec.dry?0:goods[id].weapon.capacity;mag.gunMode=spec.selector||0;
  }
  const dist=id?4:1;
  const cell=cells.find(t=>t.y===player.y&&t.x===player.x+84*dist);
  check(cell&&!!findPath(player.cell,cell).length,'target');
  Object.assign(c.foe,{engaged:true,x:cell.x,y:cell.y,cell});
  if(id)c.foe.hp=spec.kill?1:1500;
  const d=spec.d??1;player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
  renderSlot();check(startCombat(false,c.foe)&&c.turn==='player','combat entry');
  log={spec,actions:0,impacts:[],rolls:[],sounds:[],sequence:[],lights:[],pools:[],steps:0,armor:state.armor,initial:state.hp,rounds:id?weaponState().rounds:null};
  armed=true;
  if(id){attackTarget();if(spec.selector===1)document.querySelector('[data-part="tail"]').click()}
  else endTurn();
  observed=null;renderScene16();previous=performance.now();
  window.lastResult=log;
 };
 window.testStep=dt=>{
  const c=state.combat;
  light=null;stain=shadow=false;
  frame(previous+dt*1000);
  const pose=observed?.[2];
  log.steps++;
  if(log.sequence.at(-1)!==pose)log.sequence.push(pose);
  if(light&&log.lastLight!==light)log.lights.push(light);
  log.lastLight=light;
  if(stain&&log.pools.at(-1)!==pose)log.pools.push(pose);
  if(c.death){
   check(c.death===log.lethal&&!state.hp&&observed[0]===c.death.skin&&observed[1]===c.death.heading,'locked death');
   check(String(pose).startsWith('body/'),'return to idle');
   if(!log.first){log.first=[log.steps,pose];log.enemyStop=log.actions}
   check(log.actions===log.enemyStop,'additional enemy turn');
  }
  if(modal.open&&c.turn==='down')log.modal=[pose,stain];
  const done=modal.open||!!(mode.id&&mode.bad==='misfire'&&c.turn==='enemy')||(!c.action&&c.turn!=='enemy'&&(!mode.kill||!c.active));
  return {pose,light,stain,done,turn:c.turn,hp:state.hp,modal:modal.open,heading:observed[1],skin:observed[0]};
 };
 window.testPause=()=>{
  const c=state.combat,a=c.action,t=a.t;
  Object.defineProperty(document,'hidden',{value:true,configurable:true});
  frame(previous+12000);delete document.hidden;
  check(t===a.t&&a===c.action,'hidden advance');
  modal.showModal();frame(previous+8000);modal.close();
  check(t===a.t&&a===c.action,'modal advance');
  log.paused=true;
 };
 window.testEnd=()=>{
  // The terminal routes have distinct cues. Require the single exact one.
  const terminal={Chest:'deathHole',Chunk:'deathChunk',Forward:'deathForward',Back:'defeat'}
  const heard=log.sounds.filter(x=>Object.values(terminal).includes(x)||x==='deathExplode'||x==='deathBurst')
  const c=state.combat,defeat=heard.length;
  log.hp=state.hp;log.ap=c.ap;
  if(mode.clip||mode.poison){
   check(c.turn==='down'&&modal.open&&!c.action&&defeat===1&&heard[0]===(mode.poison?'defeat':terminal[mode.clip]),'defeat '+JSON.stringify(log));
   const death=c.death;
   if(mode.poison)check(!death&&!log.pools.length,'poison');
   else{
    check(death.clip===mode.clip&&death.kind===mode.kind&&death.trait===!!mode.trait&&death.critical===!!mode.crit,'route '+JSON.stringify(log));
    check(log.first[1]==='body/'+death.clip+':'+death.first,'first damaged key');
    const list=log.sequence.filter(v=>String(v).startsWith('body/'+death.clip+':'));
    check(list.length===death.count&&list.every((v,i)=>v.endsWith(':'+i)),'cadence '+list);
    check(log.modal[1]&&log.pools.length===({Chest:5,Chunk:6}[death.clip]||1),'stain '+JSON.stringify(log));
    check(log.impacts.filter(v=>v.before>0&&v.after===0).length===1,'HP');
    check(log.rolls.length===log.impacts.length&&log.rolls.every(v=>v.n===(v.hit?3:1)),'roll count');
   }
   const final=observed.join('|');
   renderScene16();check(observed.join('|')===final&&!!stain===!!death,'under modal');
   const ck=c.checkpoint;
   document.querySelector('#modal .choices button').click();renderScene16();
   check(!modal.open&&!state.combat.death&&state.hp===ck.hp&&state.armor===ck.armor&&state.poison===ck.poison&&!stain&&!String(observed[2]).startsWith('body/'),'retry');
   check(JSON.stringify(state.bag)===JSON.stringify(ck.bag)&&state.combat.turn==='player','checkpoint');
   log.retry=observed;
  }else if(mode.id){
   log.endRounds=weaponState().rounds;
   if(mode.dry)check(!log.impacts.length&&!log.lights.length&&log.sounds.includes('dryFire'),'dry');
   else{
    const r=log.impacts[0];
    check(log.impacts.length===1&&!defeat,'single resolution '+JSON.stringify(log));
    if(mode.bad)check(mode.bad==='miss'?!r.hit&&!r.fumble:r.fumble===mode.bad,'roll '+JSON.stringify(log));
    const mag=goods[mode.id].weapon;
    const shots=mode.selector===3?Math.min(log.rounds,mag.burst):1;
    if(!r.fumble){
     if(privateSFX&&mode.selector===3){
      const sfx=weaponSfx2274(mode.id);
      check(sfx.burst===({smg10:'smgBurst',combatShotgun:'shotgunBurst'})[mode.id]&&audio.bank.clips.has(sfx.burst),'private burst recording');
      check(log.endRounds===log.rounds-shots&&log.sounds.filter(x=>x===sfx.burst).length===1&&!log.sounds.includes(sfx.fire),'ammo / single burst recording');
     }else check(log.endRounds===log.rounds-shots&&log.sounds.filter(x=>x===weaponSfx2274(mode.id).fire).length===shots,'ammo / cues');
     check(log.ap===10-(mode.selector===3||mode.selector===1?6:5)||mode.kill,'AP');
    }
    const count=r.fumble||mag.energy?0:Math.min(shots,3);
    check(log.lights.length===count,'pulse groups '+JSON.stringify(log));
    if(mode.kill)check(!c.active&&!c.foe.hp&&c.foe.loot.tail,'creature loot');
   }
  }else{
   check(!c.death&&!defeat&&!log.pools.length&&state.hp>0,'survival');
   const a=log.impacts[0];
   check(mode.block?a.hit&&!a.damage:mode.kind?a.damage>0:!a.hit,'control case');
  }
  armed=false;Math.random=random;
  return log;
 };
 window.pixelResults=stamps;
}
const falls=[
 {kind:'claw',clip:'Chunk',crit:true,d:5},
 {kind:'sting',clip:'Chest',crit:true,d:5},
 {kind:'claw',clip:'Forward',d:4},
 {kind:'claw',clip:'Back',d:1},
 {kind:'claw',clip:'Chunk',trait:true,armor:'jacket',d:0},
 {kind:'sting',clip:'Chest',trait:true,armor:'combat',d:2},
 {poison:true,d:3}
];
const bursts=[{id:'smg10',selector:3,pixel:true},{id:'combatShotgun',selector:3,pixel:true}];
const normal=[...falls,{hp:65,kind:'claw'},{hp:65},{hp:65,kind:'claw',block:true,armor:'power'},
 ...bursts,{id:'pistol'},{id:'pistol223',selector:1},{id:'huntingRifle',selector:1},{id:'smg10',bad:'miss'},
 {id:'pistol',bad:'jam'},{id:'smg10',bad:'misfire',selector:3},{id:'pistol',dry:true},
 {id:'plasmaPistol'},{id:'laserRifle'},{id:'huntingRifle',kill:true}];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 const results=[],errors=[],frames=[];
 let pipe,closed;
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1536,height:896}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('network')});
  await p.goto(pathToFileURL(file).href,{timeout:100000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:80000});
  const read=key=>JSON.parse(fs.readFileSync(path.join(process.env.O,'Vault-'+key+'.json')));
  if(privateSFX)await require('./coverage/supplied.cjs').supplied(p);
  await p.evaluate(harness,{pixels,privateSFX,reference:pixels?{table:read('table'),lights:read('layers').lights}:null});
  await p.waitForTimeout(210);
  if(process.argv.includes('--resets')){
   const cases=await p.evaluate(()=>{
    const rows=[];
    for(const [i,armor] of [null,'jacket','leather','metal','combat','power'].entries()){
     restart();if(!saveSlot21(0,'Yard'))throw Error('checkpoint');
     testStart({kind:i%2?'sting':'claw',crit:true,armor,d:i});
     for(let j=0;j<120;j++){
      const r=testStep(1/15);
      if(r.modal)break;
     }
     const d=state.combat.death;
     if(!d||!modal.open||d.heading!==i)throw Error('missing lethal');
     const method=['restart','load','map'][i%3];
     if(method==='load'){
      if(!loadSlot21(0))throw Error('load');
     }else if(method==='map'){
      setArea(true);setArea(false);
     }else restart();
     if(state.combat.death||state.combat.action||state.combat.turn==='down')throw Error('retained presentation');
     rows.push({method,armor,clip:d.clip,heading:i});
    }
    const melee=(hp,hand)=>{
     restart();state.hp=hp;state.active=hand;
     const near=player.cell.near.find(t=>t.x>player.x);
     Object.assign(state.combat.foe,{cell:near,x:near.x,y:near.y});
     Math.random=()=>.14;startCombat();attackTarget();
     const c=state.combat,seq=[];
     for(let j=0;j<40&&(c.action||c.queue);j++){
      battleTick(.054);
      seq.push([c.action?.kind,c.action?.t,c.action?.contact,c.ap,c.foe.hp]);
     }
     if(!seq.length||!seq.some(v=>v[2])||c.foe.hp>=Rules.foeHP||c.death)throw Error('melee fixture');
     return seq;
    };
    for(const hand of [0,1]){
     const normal=melee(65,hand),low=melee(1,hand);
     if(JSON.stringify(normal)!==JSON.stringify(low))throw Error('outgoing HP affected attack timing');
     rows.push({melee:low,lowHpIdentical:true});
    }
    restart();
    return rows;
   });
   assert.deepEqual(errors,[]);
   fs.writeFileSync(path.join(out,'resets.json'),JSON.stringify(cases,null,2));
   console.log('PASS restart, load, map and low HP checks',cases.length);
   return;
  }
  const record=async(spec,info,n=1)=>{
   const buf=await p.screenshot({type:'jpeg',quality:97});
   for(let i=0;i<n;i++){
    frames.push({n:frames.length,event:spec.id||spec.clip||'Poison',...info});
    if(!pipe.stdin.write(buf))await once(pipe.stdin,'drain');
   }
  };
  if(film){
   pipe=spawn(process.env.FFMPEG,['-y','-loglevel','error','-f','image2pipe','-r','16','-vcodec','mjpeg','-i','-','-vcodec','libx264','-threads','3','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'game.mp4')],{stdio:['pipe','ignore','inherit']});
   closed=once(pipe,'close');
  }
  const runs=film?[[16,[...falls.slice(0,4),...bursts,{id:'pistol'},{id:'smg10',bad:'miss'}]]]:[[15,normal],[30,[...falls.slice(0,2),...bursts,{id:'pistol'}]],[60,[...falls.slice(0,2),...bursts,{id:'pistol'}]]];
  for(const [fps,specs] of runs)for(const spec of specs){
   console.log(fps,spec.clip||spec.id||'defense',spec.kind||spec.bad||'');
   await p.evaluate(s=>testStart(s),spec);
   const run=({fps,pause})=>{
    for(let i=0;i<fps*10;i++){
     const info=testStep(1/fps);
     if(pause&&i===fps+2)testPause();
     if(info.done)return testEnd();
    }
    throw Error('timeout '+JSON.stringify(window.lastResult));
   };
   if(!film)results.push({fps,...await p.evaluate(run,{fps,pause:spec.crit&&fps===15})});
   else{
    for(let i=0;i<175;i++){
     const info=await p.evaluate(()=>testStep(1/16));
     await record(spec,info,info.modal?9:1);
     if(info.done)break;
    }
    const res=await p.evaluate(()=>testEnd());
    results.push({fps,...res});
    if(res.retry)await record(spec,{event:'Retry',skin:res.retry[0],heading:res.retry[1],pose:res.retry[2]},8);
   }
  }
  if(film){
   pipe.stdin.end();assert.equal((await closed)[0],0);
   fs.writeFileSync(path.join(out,'game.json'),JSON.stringify(frames));
  }
  const pairs=await p.evaluate(()=>window.pixelResults);
  if(pixels)for(const id of ['smg10','huntingRifle']){
   const keys=pairs.filter(v=>v.lit&&v.pose.startsWith(id+'/Fire:')).map(r=>+r.pose.split(':')[1]);
   assert.deepEqual(keys,id==='smg10'?[1,3,5]:[0,2,4]);
   assert.ok(pairs.filter(v=>!v.lit&&v.pose.startsWith(id+'/Fire:')).length>=3);
  }
  if(!film){
   await p.emulateMedia({reducedMotion:'reduce'});
   await p.reload({timeout:100000});
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:80000});
   await p.evaluate(harness,{pixels:false,privateSFX});await p.waitForTimeout(200);
   for(const spec of [falls[0],falls[1],bursts[0]]){
    results.push({fps:15,reduced:true,...await p.evaluate(s=>{
     if(!reduced)throw Error('reduced motion not active');
     testStart(s);
     for(let i=0;i<100;i++)if(testStep(i%6?.075:.32).done)return testEnd();
     throw Error('slow playback');
    },spec)});
   }
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,film?'capture.json':'combat.json'),JSON.stringify({file:path.basename(file),results,pairs,errors},null,1));
  console.log('PASS live combat',results.length,'runs',pairs.length,'pixels compared',frames.length,'frames');
 }finally{pipe?.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
