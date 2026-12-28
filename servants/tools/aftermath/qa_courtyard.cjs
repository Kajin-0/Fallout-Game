'use strict';
// The normal dog already lands as a still. Confirm one and only one
// exposed ground pose, the same shot result, bounds and saved actor.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {field}=require('../coverage/field.cjs'),{driver}=require('./qa_energy.cjs');
const routes=[
 ['laserRifle','Chopped'],['rocketLauncher','Explode'],['pistol'],['smg10'],
 ['laserRifle',undefined,150],['laserRifle',undefined,1,.99],['plasmaPistol']
];
field(async({page,save,still,args})=>{
 const [previous,ids='0123456']=args;
 const base=previous==='base'?null:JSON.parse(fs.readFileSync(previous));
 const record=process.env.CAPTURE==='1',hz=25,rows=[];
 await page.evaluate(driver);
 for(const k of Array.from(ids,Number))for(const d of Array.from(process.env.DIRS||'1',Number)){
  const [id,expected,hp=1,roll=.2]=routes[k];
  const spec={skin:'Dog',id,hz,record,d,hp,roll,mode:id==='smg10'?3:0};
  await page.evaluate(s=>startEnding(s),spec);
  if(record){
   for(let n=0;n<86;n++)still('Dog-'+k+'-'+d,n,await page.evaluate(()=>advanceEnding()));
  }else await page.evaluate(()=>{for(let i=0;i<86;i++)advanceEnding()});
  const item=await page.evaluate(()=>{
   // Witnesses often remain hostile. Record their response, then
   // close only the test encounter for a separate slot round trip.
   const hostiles=getLivingHostiles().map(t=>t.id);
   if(inBattle()&&yardDog.here().dead){
    if(state.combat.action||state.combat.turn!=='player')throw Error('Unsettled shot');
    leaveBattle('Test save fixture');
   }
   const bounds=yardDog.bounds(),result=finishEnding();
   return {...result,bounds,hostiles};
  });
  const {keys,rules:q,bounds}=item;
  console.log(k,id,d,q.end[0],q.end[1],q.hit?.damage,item.ending,keys.length,item.sameRest);
  const i=rows.length;
  rows.push(item);save('traces.json',rows);
  if(base){
   assert.deepEqual(q,base[i].rules);
   assert.deepEqual(bounds,base[i].bounds);
   assert.deepEqual(item.hostiles,base[i].hostiles);
  }
  assert.equal(item.ending,base?expected:undefined);
  if(expected){
   assert(q.hit?.hit&&q.end[0]===0&&q.end[1]&&q.cues.some(pair=>pair[1]==='impact'));
   if(!record){
    assert.deepEqual(item.saved,q.end);
    assert.equal(item.savedPose,item.ending);
   }
   if(base){
    assert.equal(keys.length,1);
    const p=keys[0][1];
    assert.deepEqual([p.d,p.pose,p.key],[d,expected,0]);
    assert.deepEqual(p.rects.map(c=>c[6]),[160,80]);
    if(!record)assert(item.sameRest);
   }
  }else{
   assert.equal(keys.length,0);
   if(hp>1||roll>.9)assert(q.end[0]>0);
  }
 }
 console.log('Pass courtyard',rows.length);
}).catch(e=>{console.error(e);process.exitCode=1});
