'use strict';
// Repeat the same quiet, unarmed scene with the real district residents.
// No animation setter, combat, scripted rolls or simulated sound cues.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('./field.cjs');
function idleScene(){
 const blit=castFrame,draw=drawHumanCombatant,play=audio.play.bind(audio);
 let r,active=false;
 drawHumanCombatant=function(t,...args){
  const prev=active;active=r&&t===r.t;
  try{return draw(t,...args)}finally{active=prev}
 };
 castFrame=function(g,skin,d,key,x,y,h,id){
  if(active&&g===ctx&&key!==r.last){
   r.last=key;r.out.draws.push([r.n,d,key,id]);
  }
  return blit(...arguments)
 };
 audio.play=function(k,...args){if(r)r.out.sounds.push([r.n,k]);return play(k,...args)};
 if(window.fieldMotion){
  const city=fieldMotion.city;
  fieldMotion.city=function(t,...args){
   const p=city(t,...args);
   if(r&&r.t===t&&p&&p.key!==r.last){
    r.last=p.key;r.out.draws.push([r.n,t.dir??2,p.key]);
   }
   return p;
  };
 }
 window.makeScene=async({id,d,capture})=>{
  r=null;restart();hide();setSize(148);state.clockMin=810;
  travelToZone('outerCourtyard',[960,530],true);hide();
  const t=getNpcCombatant(id,'outerCourtyard');
  if(!t||!['Vault13Female','Peasant'].includes(t.skin)||t.weapon||inBattle())throw Error('Wrong resident '+id);
  t.dir=d;t.moved=true;
  syncNpcVisual(t);
  now=14-t.x*.03/1.55+14;
  if(t.skin==='Peasant')await window.actorTakes?.prepare('Peasant','free');
  else await window.fieldMotion?.readyCity(t.skin);
  const out={id,d,skin:t.skin,draws:[],sounds:[],states:[]};
  r={n:0,t,out};
  const before=now-.16;
  window.watchIdle=()=>{
   now=before+r.n/25;
   if(capture)renderScene16();
   else drawHumanCombatant(t,t.x,t.y,148*(t.scale||.9));
   const record=[t.x,t.y,t.hp,t.dir,t.dead,!!t.movingPose,!!t.attackPose,state.combat.ap];
   const token=JSON.stringify(record);
   if(r.token!==token){r.token=token;out.states.push([r.n,...record])}
   r.n++;
   if(capture)return captureArea(t.x,t.y-58);
  };
  window.quietLog=()=>JSON.parse(JSON.stringify(out));
 };
}
field(async({page,still,save,args})=>{
 const compare=args[0]&&JSON.parse(fs.readFileSync(args[0])),rows=[];
 const capture=process.env.CAPTURE==='1';
 await page.evaluate(idleScene);
 for(const id of ['caravanMira','yardRes1'])for(const d of [...(process.env.DIRS||'012345')].map(Number)){
  await page.evaluate(o=>makeScene(o),{id,d,capture});
  const size=id==='caravanMira'?18:12,count=Math.ceil(size*.115*25)+10;
  if(capture)for(let i=0;i<count;i++)still(id+d,i,await page.evaluate(()=>watchIdle()));
  else await page.evaluate(n=>{for(let i=0;i<n;i++)watchIdle()},count);
  const r=await page.evaluate(()=>quietLog()),before=compare?.[rows.length];
  rows.push(r);save('idle.json',rows);
  console.log(id,d,r.draws.length,r.sounds.length,r.states[0].slice(1,5));
  assert.deepEqual(r.sounds,[]);
  if(before){
   assert.deepEqual(r.states,before.states);
   const keys=r.draws.flatMap(v=>id==='caravanMira'?[v[2]]:
     String(v[2]).startsWith('@free/Survey:')?[+v[2].split(':')[1]]:[]);
   assert.deepEqual(keys,Array.from({length:size},(_,i)=>i));
   assert(r.draws.every(v=>v[1]===d));
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
