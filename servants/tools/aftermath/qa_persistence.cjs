'use strict';
// Materialized corpse, one actual loot transfer, cross a map boundary,
// return and reload. Neither copy may mint loot or reset the ending.
const {field}=require('../coverage/field.cjs');
const {driver,cases,actors}=require('./qa_energy.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
field(async({page,save,args})=>{
 const [before]=args;
 const base=before==='base'?null:JSON.parse(fs.readFileSync(before)),traces=[];
 await page.evaluate(driver);
 for(const skin of actors){
  const i=traces.length,d=i%6,[id,mess,expected]=cases[i%7];
  const spec={skin,id,mess,d,hz:25,record:false};
  const record=await page.evaluate(async spec=>{
   await startEnding(spec);
   for(let i=0;i<92;i++)advanceEnding();
   const end=finishEnding();
   if(inBattle()||!end.saved)throw Error('Not a settled corpse');
   const yard=spec.skin==='Vault13Female';
   const area=yard?'outerCourtyard':'processingGate',id=yard?'caravanMira':'clerk';
   const victim=()=>state.npcCombat[npcKey(area,id)],item=yard?'soda':'shot';
   const check=()=>{
    const v=victim();
    if(!v?.dead||v.hp!==0)throw Error('Missing corpse');
    return [v.x,v.y,v.dir,v.hp,v.dead,v.loot[item]||0,state.bag[item]||0,v.caps||0,
       state.caps||0,state.xpEarned,state.combat.ap,v.xpGiven];
   };
   const pre=check(),t=victim();
   openNpcCorpseLoot(t);
   for(let i=0;i<85&&motion20;i++)step20(.04);
   const btn=document.querySelector('#modal .take');
   if(!btn||btn.disabled)throw Error('No loot control');
   btn.click();btn.click();
   const after=check();
   await new Promise(r=>setTimeout(r,290));
   if(modal.open)throw Error('Inventory did not close');
   const poses=[t.terminalPose];
   travelToZone(yard?'processingGate':'outerCourtyard',[960,530],true);hide();renderScene16();
   travelToZone(area,[960,530],true);hide();renderScene16();
   const returned=check();
   poses.push(victim().terminalPose);
   if(!saveSlot21(2,'Recovered')||!loadSlot21(2))throw Error('Save failed');
   hide();renderScene16();
   const restored=check();
   poses.push(victim().terminalPose);
   const v=victim();
   openNpcCorpseLoot(v);
   for(let i=0;i<85&&motion20;i++)step20(.04);
   const empty=document.querySelector('#modal .take');
   if(empty&&!empty.disabled)throw Error('Duplicate pickup');
   hide();
   return {pre,after,returned,restored,poses,keys:[end.ending,end.savedPose],heading:v.downDir,second:check()};
  },spec);
  traces.push({spec,record});save('loot.json',traces);
  console.log(skin,record.pre.slice(5,9),record.after.slice(5,9),record.poses);
  const {pre,after,returned,restored,second,poses,keys}=record;
  assert.equal(pre[5],1);assert.equal(after[5],0);assert.equal(after[6],pre[6]+1);
  assert.equal(after[8],pre[7]+pre[8]);
  assert.deepEqual(pre.slice(0,5),after.slice(0,5));
  for(const v of [returned,restored,second])assert.deepEqual(v,after);
  assert.deepEqual([...poses,...keys],Array(5).fill(base?expected:undefined));
  if(base)for(const k of ['pre','after','returned','restored','second'])assert.deepEqual(record[k],base[i].record[k]);
 }
 console.log('pass',traces.length,'one-time transfers and map round trips');
}).catch(e=>{console.error(e);process.exitCode=1});
