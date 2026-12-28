'use strict';
// Real enemy turn. The main cases let the existing NPC rules roll the SMG
// attack. One-hit and surviving controls isolate the terminal boundary.
const fs=require('node:fs'),assert=require('node:assert/strict'),{field}=require('./field.cjs');
function encounter(){
 let run;
 const strike=makeImpact;
 makeImpact=function(a){
  if(!run)return strike(a);
  // Tie the 40 ms reaction callback to the same virtual clock as the shot.
  const native=window.setTimeout;
  window.setTimeout=(fn,ms,...args)=>{
   const tick=run.n+Math.ceil(ms*run.rules.hz/1000);
   run.rules.delays.push([run.n,ms,tick]);run.queue.push({tick,fn,args});
   return -1;
  };
  try{return strike(a)}finally{window.setTimeout=native}
 };
 const original=audio.play,draw=drawCast,body=castFrame,shade=maleMotion.shade;
 castFrame=function(g,skin,row,key,x,y,h,id){
  if(run&&g===ctx&&String(key).startsWith('body/Chunk:'))run.body=[skin,row,key,id];
  return body(...arguments);
 };
 maleMotion.shade=function(g,skin,row,key,h){
  const shown=shade(...arguments);
  if(run&&g===ctx&&shown&&String(key).startsWith('body/Chunk:'))run.shade=[skin,row,key];
  return shown;
 };
 audio.play=function(id,...args){
  if(run)run.rules.cues.push([run.n,id]);
  return original.call(this,id,...args);
 };
 drawCast=function(skin,row,pose,x,y,h,hero){
  if(hero&&run)run.paint=[skin,row,pose,x,y,h];
  return draw(...arguments);
 };
 if(window.castMotion){
  const hero=castMotion.hero,fall=castMotion.fallen;
  castMotion.hero=function(g,skin,d,key,x,y,h){
   const shown=hero(...arguments);
   if(run&&shown){
    run.paint=[skin,d,key,x,y,h];
    run.cast=[castMotion.current(),d,shown.pose+':'+shown.key,x,y,h];
   }
   return shown;
  };
  castMotion.fallen=function(g,clip,i,n,d,x,y,h){
   const shown=fall(...arguments);
   if(run&&shown)run.cast=[castMotion.current(),d,shown.pose+':'+shown.key,x,y,h];
   return shown;
  };
 }
 if(window.fieldMotion?.fallenPlayer){
  const show=fieldMotion.fallenPlayer;
  fieldMotion.fallenPlayer=function(g,skin,row,x,y,h){
   let calls=0;
   const paint=g.drawImage;
   g.drawImage=function(){calls++;return paint.apply(this,arguments)};
   const key=show(...arguments);
   g.drawImage=paint;
   if(run&&key){
    if(key.startsWith('body/Chunk:')&&!run.cast){
     const expected=[skin,row,key];
     if(JSON.stringify(run.body)!==JSON.stringify([...expected,state.appearance])||
        JSON.stringify(run.shade)!==JSON.stringify(expected)||run.paint?.[2]!==key)
       throw Error('Missing identity or shadow '+JSON.stringify([expected,run.body,run.shade]));
    }else if(calls!==2||run.paint)throw Error('Body/shadow count');
    run.paint=[skin,row,key,Math.round(x),Math.round(y),h];
   }
   return key;
  };
 }
 window.firingLine=async spec=>{
  run=null;Math.random=()=>.08;
  restart();hide();setSize(148);
  const {skin,d,hz,mode,capture}=spec;
  const armor=skin==='Vault'?null:skin==='T51b'?'power':skin.toLowerCase();
  if(armor)state.bag[armor]=1;
  wear(state,armor);
  if(playerSkin()!==skin)throw Error('armor');
  const fist=mode.startsWith('fist'),heavy=mode==='rifle'||mode==='shotgun';
  const critical=mode.startsWith('crit')||mode==='ordinary'||heavy||fist;
  const weapon=spec.weapon??(fist?null:heavy?(mode==='rifle'?'huntingRifle':'combatShotgun'):critical?'pistol223':'smg10');
  state.appearance=mode==='style'?'B':mode.startsWith('crit')?mode.slice(4):'';
  state.hp=mode==='survive'?70:1;
  state.traits=mode.startsWith('crit')||mode==='overkill'||mode==='fist'?['bloodyMess']:[];
  const c=state.combat,e=getNpcCombatant('keeper','processingGate');
  const cell=cells.find(v=>v.y===player.y&&v.x===player.x+(fist?84:336));
  Object.assign(e,{weapon,skill:120,cell,x:cell.x,y:cell.y,hostile:true,moved:true,dir:4});
  syncNpcVisual(e);
  player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
  if(!startCombat(false,e))throw Error('No combat');
  if(mode!=='cold')await window.fieldMotion?.preparePlayer?.(weapon);
  Object.assign(c,{turn:'enemy',activeEnemy:e,enemyQueue:[e],attacks:0,enemyAP:8});
  const rules={...spec,cues:[],steps:[],delays:[]};delete rules.capture;
  const result={rules,poses:[]};
  run={rules,n:0,queue:[]};
  // Give the real damage dice a high roll so the SMG clears the suit DT.
  const dice=[.05,critical?.01:.20,spec.damageRoll??.99,.05,.99,.05,.99];
  Math.random=()=>dice.shift()??.08;
  npcEnemyAction(e);
  Math.random=()=>.08;
  const a=c.action;
  if(a.kind!==(fist?'npcPunch':'npcShoot'))throw Error(a.kind);
  if(mode==='single')a.pending={hit:true,damage:4,hits:1,critical:false};
  rules.roll=a.pending;
  let prior;
  now=4;previous=4000;
  window.sampleVolley=()=>{
   const n=run.n++;
   for(const e of run.queue)if(e.tick===run.n)e.fn(...e.args);
   run.paint=run.body=run.shade=run.cast=null;
   paintAt(n,hz);
   if(!run.paint&&modal.open&&c.turn==='down')renderScene16();
   if(!run.paint)throw Error('No player body on '+n);
   if(window.castMotion?.current()&&!run.cast)throw Error('Missing chosen cast on '+n);
   const [actor,dir,key,x,y,h]=run.cast||run.paint;
   if(result.poses.at(-1)?.[2]!==key)result.poses.push([n,dir,key,x,y,h,actor]);
   const v=[state.hp,c.ap,c.enemyAP,c.turn,c.action?.kind,c.action?.span,!!modal.open,e.rounds,
            player.x,player.y,c.death?.clip,e.hp,state.xpEarned||0];
   if(a.contact&&rules.contact==null)rules.contact=n;
   if(JSON.stringify(v)!==prior){rules.steps.push([n,...v]);prior=JSON.stringify(v)}
   return capture?captureArea(player.x+116,player.y-66):null;
  };
  window.endVolley=()=>{
   rules.final=[state.hp,player.x,player.y,state.armor,modal.open,c.turn];
   if(modal.open&&c.turn==='down'){
    document.querySelector('#modal .choices button').click();
    run.paint=null;renderScene16();
    rules.retry=[state.hp,state.armor,state.combat.turn,modal.open,run.paint?.[2]];
   }
   run=null;return JSON.parse(JSON.stringify(result));
  };
 };
}
module.exports={encounter};
if(require.main===module)field(async({page,still,save,args})=>{
 const base=args[0]&&JSON.parse(fs.readFileSync(args[0]));
 const {ACTORS='Combat,Metal,Leather,Jacket',DIRS='012345',RATES='25',CASES='live',CAPTURE}=process.env;
 const rows=[];
 await page.mouse.click(2,2);
 await page.evaluate(()=>audio.setEnabled(true));
 await page.evaluate(encounter);
 for(const skin of ACTORS.split(','))for(const d of [...DIRS].map(Number))
 for(const hz of RATES.split(',').map(Number))for(const mode of CASES.split(',')){
  const capture=CAPTURE==='1',spec={skin,d,hz,mode,capture};
  await page.evaluate(s=>firingLine(s),spec);
  const count=Math.ceil(hz*(mode==='survive'?.85:1.92));
  const name=skin+d+'-'+mode+'-'+hz;
  if(capture)for(let i=0;i<count;i++)still(name,i,await page.evaluate(()=>sampleVolley()));
  else await page.evaluate(n=>{while(n-->0)sampleVolley()},count);
  const row=await page.evaluate(()=>endVolley());
  rows.push(row);save('traces.json',rows);
  const {poses,rules}=row;
  if(mode!=='survive'){
   assert.equal(rules.final[0],0,name);assert.equal(rules.final[5],'down');
   assert.equal(rules.retry[3],false);
   const expected=mode.startsWith('crit')||mode==='fist'?'deathChunk':
    ['ordinary','fistPlain','rifle','shotgun'].includes(mode)?'defeat':'deathBurst';
   assert.deepEqual(rules.cues.filter(c=>/^(death|defeat)/.test(c[1])).map(c=>c[1]),[expected]);
  }
  if(mode==='live')assert(rules.roll.hits>=2&&rules.roll.damage>0);
  if(base)assert.deepEqual(rules,base[rows.length-1].rules,name);
  const native=poses.filter(p=>String(p[2]).startsWith('body/Chunk:'));
  if(base&&(mode.startsWith('crit')||mode==='fist')){
   assert(rules.roll.critical&&rules.roll.damage>0);
   assert.equal(native[0]?.[0],rules.contact,name);
   assert.deepEqual(native.map(p=>p[2]),Array.from({length:21},(_,i)=>'body/Chunk:'+(i+1)),name);
   assert(native.every(p=>p[1]===d&&p[6]===skin),name);
   assert.equal(poses.at(-1)[2],'body/Chunk:21');
  }else assert.equal(native.length,0,name);
  const fragments=poses.filter(p=>String(p[2]).startsWith('body/Explode:'));
  if(mode==='overkill'){
   assert(rules.roll.hits>=3&&rules.roll.damage>=11,name);
   if(base){
    assert.equal(fragments[0]?.[0],rules.contact,name);
    assert.deepEqual(fragments.map(p=>p[2]),Array.from({length:17},(_,i)=>'body/Explode:'+i),name);
    assert(fragments.every(p=>p[1]===d&&p[6]===skin),name);
    assert.equal(poses.at(-1)[2],'body/Explode:16');
   }else assert.equal(fragments.length,0,name);
  }else assert.equal(fragments.length,0,name);
  const chosen=poses.filter(p=>String(p[2]).startsWith('body/Ripped:'));
  if(['rifle','shotgun','fist','fistPlain'].includes(mode)){
   assert(rules.roll.critical&&rules.roll.damage>0&&rules.roll.hits===1,name);
  }
  if(base&&['live','rifle','shotgun'].includes(mode)&&skin!=='T51b'){
   assert.equal(chosen[0]?.[0],rules.contact,name);
   assert.deepEqual(chosen.map(p=>p[2]),Array.from({length:22},(_,i)=>'body/Ripped:'+i),name);
   assert(chosen.every(p=>p[1]===d&&p[6]===skin),name);
   assert.equal(poses.at(-1)[2],'body/Ripped:21');
  }else if(mode!=='cold')assert.equal(chosen.length,0,name);
 }
 if(base)assert.equal(rows.length,base.length);
 console.log(rows.length,base?'paired':'control','incoming volleys');
}).catch(e=>{console.error(e);process.exitCode=1});
