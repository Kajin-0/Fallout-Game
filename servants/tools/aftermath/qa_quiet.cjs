'use strict';
// Drive the existing idle gates on a quiet game clock. Do not inject a
// fidget, invent an audio cue or select an animation to make it appear.
const {field}=require('../coverage/field.cjs'),assert=require('node:assert/strict');
function observe(){
 const normal=castMotion.hero,city=fieldMotion.city,play=audio.play;
 let r;
 audio.play=function(k,...args){
  if(r)r.sounds.push([r.n,k]);
  return play.call(this,k,...args);
 };
 function sample(p){
  if(!p)return;
  if(p.pose!==r.prev||p.key!==r.last){
   r.frames.push([r.n,p.pose,p.key]);r.prev=p.pose;r.last=p.key;
  }
 }
 fieldMotion.city=function(t){
  const pose=city(...arguments);
  if(r&&t.id===r.who)sample(pose);
  return pose;
 };
 castMotion.hero=function(){
  const pose=normal(...arguments);
  if(r&&!r.who)sample(pose);
  return pose;
 };
 window.observeQuiet=async(actor,weapon,id,zone)=>{
  r=null;restart();hide();setSize(148);Appearance.apply('');
  let body=player;
  if(id){
   travelToZone(zone,[920,520],true);hide();renderScene16();
   body=getNpcCombatant(id,zone);
   if(body.skin!==actor)throw Error(id+' identity');
   await fieldMotion.readyCity(body.skin);await castMotion.resident(body);
  }else{
   state.active=0;unequip(state);
   if(weapon){state.bag[weapon]=1;if(!equip(state,weapon,0))throw Error('Hand')}
   await actorTakes.prepare('Vault',weapon||'free');
   await castMotion.select(actor,weapon);
  }
  if(inBattle()||player.moving)throw Error('Scene not quiet');
  const facts=()=>[body.x,body.y,body.hp,state.hp,state.combat.ap,handAction(state),body.weapon];
  r={n:0,actor,weapon,who:id,start:facts(),frames:[],sounds:[]};
  const begin=id?28-body.x*.03/1.55-.08:weapon?.115*98-.08:2;
  const count=(id||weapon?4:18)*25;
  for(let n=0;n<count;n++){
   r.n=n;now=begin+n/25;
   if(id)drawHumanCombatant(body,body.x,body.y,148*body.scale);
   else unit(player,0);
  }
  const out={...r,end:facts()};r=null;return out;
 };
}
field(async({page,args,save})=>{
 const [type='hands',cast='PrimitiveMale,LongHairJacket,VaultFemale,PrimitiveFemale,Vault13Female']=args;
 const rows=[];
 await page.evaluate(()=>document.querySelector('#practicePanel')?.remove());
 await page.evaluate(observe);
 const cases=type==='hands'?cast.split(',').flatMap(a=>[[a,''],[a,'smg10']]):[
  ['PrimitiveMale','','ricoStacks','stacksTenements'],
  ['PrimitiveFemale','','barracksServant','outerCourtyard'],
  ['Vault13Female','','caravanMira','outerCourtyard'],
  ['LongHairJacket','','vexStacks','stacksTenements']
 ];
 for(const entry of cases){
  const out=await page.evaluate(c=>observeQuiet(...c),entry);
  rows.push(out);save('traces.json',rows);
  const k=entry[1]?'smg10/Inspect':'free/Survey';
  const poses=out.frames.filter(a=>a[1]===k||a[1]==='Survey');
  console.log(entry.join(' '),poses.length,out.frames.slice(0,3),out.sounds);
  assert.deepEqual(out.start,out.end);assert.deepEqual(out.sounds,[]);
  if(entry[2]==='vexStacks'){assert(out.start.at(-1));assert(!poses.length);continue}
  assert(poses.length>=6);
  assert.equal(poses[0][2],0);
  for(let i=1;i<poses.length;i++)assert(poses[i][2]>poses[i-1][2]);
 }
 console.log('pass',rows.length,'silent idle windows');
}).catch(e=>{console.error(e);process.exitCode=1});
