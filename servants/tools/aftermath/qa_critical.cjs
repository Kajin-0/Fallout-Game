'use strict';
// The same lethal roll can also produce a fresh KO. Observe posture
// before impact and compare the aim, trauma, loot, dice and timing.
const {field}=require('../coverage/field.cjs'),{driver,actors}=require('./qa_energy.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
field(async({page,save,still,args})=>{
 const [compare,subjects=actors.join(','),kind='all',id='laserRifle']=args;
 assert(['laserRifle','huntingRifle'].includes(id));
 const prior=compare==='base'?null:JSON.parse(fs.readFileSync(compare));
 const record=process.env.CAPTURE==='1',hz=Number(process.env.HZ||25);
 await page.evaluate(driver);
 const rows=[];
 for(const skin of subjects.split(','))for(const event of (kind==='all'?['upright','survive','prone','asleep']:kind.split(','))){
  const spec={skin,id,d:3,mess:false,hp:event==='survive'?240:1,
   aimKO:true,prone:event==='prone',asleep:event==='asleep',record,hz};
  const length=Math.ceil(3.25*hz);
  await page.evaluate(s=>startEnding(s),spec);
  if(record)for(let i=0;i<length;i++)still(skin+'-'+event,i,await page.evaluate(()=>advanceEnding()));
  else await page.evaluate(n=>{for(let i=0;i<n;i++)advanceEnding()},length);
  const r=await page.evaluate(()=>finishEnding());
  const j=rows.length,q=r.rules;
  rows.push(r);save('traces.json',rows);
  console.log(skin,event,JSON.stringify(q.hit),q.action,r.ending,r.keys.length,r.sameRest);
  assert(q.action[4]&&q.hit.hit&&q.hit.critical&&q.hit.effect==='ko');
  assert(q.moments.some(x=>x.at(-3)===2&&x.at(-2)));
  assert.equal(q.end[1],event!=='survive');
  if(!prior)continue;
  assert.deepEqual(q,prior[j].rules);
  if(event==='upright'){
   const native=id==='huntingRifle'&&skin==='Vault';
   const clip=id==='huntingRifle'?'Ripped':'Chopped';
   if(native)assert.equal(r.native.clip,prior[j].native.clip);
   assert.equal(native?r.native.terminalPose:r.ending,clip);
   assert(r.keys.length>=10&&r.keys.every(x=>x[1].d===spec.d));
   if(!record){
    assert.deepEqual(r.saved,q.end);
    assert.equal(native?r.reloaded.terminalPose:r.savedPose,clip);assert(r.sameRest);
   }
  }else{
   assert.equal(r.ending,undefined);
   assert.deepEqual(r.keys,prior[j].keys);
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
