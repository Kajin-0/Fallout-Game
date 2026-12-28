'use strict';
// Initial placement and deterministic dice only. Check the actual main
// roll independently of collateral fire. The secondary roll has its own
// armor, distance, line of sight, previous health and inventory.
const {field}=require('../coverage/field.cjs');
const {driver}=require('./qa_energy.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const attacks=[
 ['molotov','Crispyfall',{}],
 ['molotov','Burnout',{mess:true}],
 ['molotov','Crispyfall',{splash:true}],
 ['molotov','Burnout',{splash:true,mess:true}],
 ['plasmaGrenade',null,{}],
 ['molotov',null,{hp:180}],
 ['molotov',null,{prone:true}],
 ['molotov',null,{roll:.99}],
 ['throwingSpear','Chest',{mess:true}],
 ['throwingSpear',null,{}]
];
field(async({page,args,save,still})=>{
 const [prior,skins='PrimitiveMale,LongHairJacket,PrimitiveFemale',selection='0123456789']=args;
 const record=process.env.CAPTURE==='1',hz=Number(process.env.HZ||25);
 const paired=prior==='base'?null:JSON.parse(fs.readFileSync(prior)),rows=[];
 await page.evaluate(driver);
 for(const skin of skins.split(','))for(const k of Array.from(selection,Number)){
  const [id,goal,flags]=attacks[k];
  for(const d of Array.from(process.env.DIRS??String(rows.length%6),Number)){
   const spec={skin,id,d,record,hz,...flags},n=rows.length;
   await page.evaluate(s=>startEnding(s),spec);
   const frames=Math.ceil(hz*3.25);
   if(record)for(let i=0;i<frames;i++)still(skin+'-'+k+'-'+d,i,await page.evaluate(()=>advanceEnding()));
   else await page.evaluate(m=>{while(m-->0)advanceEnding()},frames);
   const row=await page.evaluate(()=>finishEnding());
   rows.push(row);save('traces.json',rows);
   const {rules:q,ending,keys}=row;
   console.log(n,skin,k,d,id,q.hit?.damage,q.end.slice(0,2),ending,keys.length,q.cues.map(a=>a[1]).join(' '));
   if(paired)assert.deepEqual(q,paired[n].rules);
   if(row.saved)assert.deepEqual(row.saved,q.end);
   assert.equal(ending,paired?goal??undefined:undefined);
   if(goal){
    assert.equal(q.end[0],0);assert(q.end[1]);
    assert(q.hit.hit&&!q.hit.fumble);
    if(spec.splash)assert(q.moments.at(-1).at(-1)>0);
    if(paired){
     assert(keys.length>=8&&keys.every(([,p])=>p.d===d));
     if(row.saved){assert(row.sameRest);assert.equal(row.savedPose,ending)}
    }
   }
   if(k===5)assert(q.end[0]>0&&!q.end[1]);
   if(k===7)assert(!q.hit.hit);
   if(k===4||k===9)assert(q.end[1]);
  }
 }
 if(paired)assert.equal(rows.length,paired.length);
 console.log('pass',rows.length,'primary, secondary and control throws');
}).catch(e=>{console.error(e);process.exitCode=1});
