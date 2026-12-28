'use strict';
// A real member of the district nest. No swaps or human registration.
const {field}=require('../coverage/field.cjs'),{driver}=require('./qa_energy.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const cases=[
 ['plasmaPistol','Crispyfall',6],['pulsePistol','ElectricFall',7],['pulseRifle','ElectricAsh',6],
 ['smg10','Ripped',6],['rocketLauncher','Explode',6],
 ['pistol'],['laserRifle'],['plasmaPistol',undefined,0,195],['pulseRifle',undefined,0,1,.99]
];
field(async({page,save,args,still})=>{
 const [prior,which='012345678']=args;
 const data=prior==='base'?null:JSON.parse(fs.readFileSync(prior));
 const rows=[],hz=Number(process.env.HZ||25),record=process.env.CAPTURE==='1';
 await page.evaluate(driver);
 for(const k of Array.from(which,Number))for(const d of Array.from(process.env.DIRS||'1',Number)){
  const [id,expected,count,hp=1,roll=.2]=cases[k];
  const spec={skin:'Rat',id,mode:id==='smg10'?3:0,hz,record,d,hp,roll};
  await page.evaluate(s=>startEnding(s),spec);
  const len=Math.ceil(hz*3.3);
  if(record)for(let n=0;n<len;n++)still('Rat-'+k+'-'+d,n,await page.evaluate(()=>advanceEnding()));
  else await page.evaluate(len=>{for(let n=0;n<len;n++)advanceEnding()},len);
  const row=await page.evaluate(()=>finishEnding()),i=rows.length;
  rows.push(row);save('traces.json',rows);
  const {keys,rules:q}=row;
  console.log(i,id,d,q.hit?.damage,q.end[0],row.ending,keys.length,row.sameRest);
  if(data)assert.deepEqual(q,data[i].rules);
  assert.equal(row.ending,data?expected:undefined);
  if(expected){
   assert(q.hit?.hit&&q.end[1]&&q.end[0]===0&&q.cues.some(t=>t[1]==='impact'));
   if(data){
    assert.equal(keys.length,count);
    assert(keys.every(([,p],i)=>p.key===i&&p.d===d&&p.pose===expected));
    if(row.saved){assert(row.sameRest);assert.equal(row.savedPose,expected);assert.deepEqual(row.saved,q.end)}
   }
  }else if(hp>1||roll>.9)assert(q.end[0]>0);
 }
 console.log('pass',rows.length,'nest controls');
}).catch(e=>{console.error(e);process.exitCode=1});
