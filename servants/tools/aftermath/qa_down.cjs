'use strict';
// Actual scorpion AI picks the sting in even rounds. A critical sting
// uses the existing chest track. Test a rear claw and a miss as well.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('../coverage/field.cjs');
function setup(){
 const original=audio.play,normal=drawCast;
 let test;
 audio.play=function(k,...args){
  if(test)test.rules.sounds.push([test.n,k]);return original.call(this,k,...args);
 };
 const track=(d,k)=>{
  if(!test||test.poses.at(-1)?.[2]===k)return;
  test.poses.push([test.n,d,k]);
 };
 drawCast=function(s,d,k,x,y,h,hero){
  if(hero)track(d,k);
  return normal(...arguments);
 };
 if(window.castMotion){
  const hero=castMotion.hero;
  castMotion.hero=function(g,s,d){
   const used=hero(...arguments);
   if(test&&test.body){
    if(!used)throw Error('actor missing');
    track(d,used.pose+':'+used.key);
   }
   return used;
  };
 }
 window.beginTip=async({body,d,which,hz,record,dossier})=>{
  test=null;restart();hide();setSize(148);Appearance.apply('');unequip(state);
  if(body&&dossier){
   state.profile={...state.profile,sex:'female'};
   await castMotion.beginClaimant();
   if(castMotion.current()!==body)throw Error('Incorrect field bank');
  }else if(body)await castMotion.select(body,'');
  state.hp=1;
  const c=state.combat,e=c.foe;
  const opposite=which===1?(d+3)%6:d;
  const cell=player.cell.near.find(p=>toward(p.x-player.x,p.y-player.y)===opposite&&!traceWall(player,p));
  if(!cell)throw Error('No lane');
  Object.assign(e,{cell,x:cell.x,y:cell.y,hp:125,engaged:true});
  Object.assign(player,{dir:d<3?1:-1,row:d<3?d-1:4-d});
  Math.random=()=>.1;
  if(!startCombat(false,e))throw Error('Combat');
  Object.assign(c,{turn:'enemy',activeEnemy:e,enemyQueue:[e],attacks:0,enemyAP:4,round:which===0?2:1});
  now=4;previous=4000;
  const rules={d,which,hz,steps:[],sounds:[],timers:[]};
  test={body,rules,n:0,poses:[]};
  Math.random=()=>which===0?.01:which===3?.99:.23;
  enemyAction();
  const a=c.action;
  rules.attack=[a.kind,a.reaction,a.pending,a.wind,a.span,c.enemyAP];
  if(body)await castMotion.anticipate(a.kind);
  const q=[];let stamp;
  window.tipFrame=()=>{
   const n=test.n,native=window.setTimeout;
   window.setTimeout=(fn,t,...args)=>{
    if(t===45000)return native(fn,t,...args);
    rules.timers.push([n,t]);
    return -q.push([n+Math.ceil(t*hz/1000),fn,args]);
   };
   try{
    for(const [due,fn,args] of q)if(due===n)fn(...args);
    paintAt(n,hz);
    if(modal.open&&c.turn==='down')renderScene16();
   }finally{window.setTimeout=native}
   const mark=[state.hp,c.ap,c.enemyAP,c.turn,c.action?.kind,a.contact,modal.open,
      player.x,player.y,c.death?.clip,e.hp,state.poison];
   if(stamp!==JSON.stringify(mark)){stamp=JSON.stringify(mark);rules.steps.push([n,...mark])}
   test.n++;
   return record?captureArea(player.x,player.y-65):null;
  };
  window.endTip=()=>{
   rules.end=[state.hp,c.turn,c.death?.clip,c.death?.heading,modal.open];
   const result=test;test=null;return JSON.parse(JSON.stringify(result));
  };
 };
}
field(async({page,save,still,args})=>{
 const [previous,actors='VaultFemale',ids='0123']=args;
 const prior=previous==='base'?null:JSON.parse(fs.readFileSync(previous)),rows=[];
 const hz=Number(process.env.HZ||25),record=process.env.CAPTURE==='1';
 await page.evaluate(setup);
 for(const body of actors.split(','))for(const which of Array.from(ids,Number))
 for(const d of Array.from(process.env.DIRS??String(which+1),Number)){
  const spec={body:prior?body:null,d,which,hz,record,dossier:args[3]==='dossier'};
  await page.evaluate(s=>beginTip(s),spec);
  const count=Math.ceil((which===3?.63:3.05)*hz);
  if(record)for(let i=0;i<count;i++)still(body+'-'+which+'-'+d,i,await page.evaluate(()=>tipFrame()));
  else await page.evaluate(n=>{while(n-->0)tipFrame()},count);
  const row=await page.evaluate(()=>endTip());
  rows.push(row);save('traces.json',rows);
  const {poses,rules:q}=row,expected=['Chest','Forward','Back',null][which];
  console.log(body,which,d,q.attack.slice(0,2),q.end,poses.length,poses.at(-1));
  if(expected){
   assert.equal(q.end[0],0);assert.equal(q.end[1],'down');
   assert.equal(q.end[2],expected);assert.equal(q.end[3],d);
  }else assert(q.end[0]>0&&!q.end[2]);
  if(!prior)continue;
  assert.deepEqual(q,prior.find(v=>v.rules.which===which&&v.rules.d===d).rules);
  assert(poses.length>=4&&poses.every(p=>p[1]===d));
  if(expected)assert(poses.some(p=>p[2].startsWith('body/'+expected+':')));
 }
 console.log('pass',rows.length,'claw and sting encounters');
}).catch(e=>{console.error(e);process.exitCode=1});
