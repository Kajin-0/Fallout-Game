'use strict';
// Real primary and secondary damage, pressure and timed explosives on
// three independently registered resident bodies.
const {field}=require('../coverage/field.cjs');
const {driver}=require('../coverage/qa_fatal.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const residents=['PrimitiveMale','LongHairJacket','PrimitiveFemale'];
const list=[
 ['pistol','Chunk'],['m60','Ripped',true],['rocketLauncher','Explode',true],
 ['mine','Explode'],['dynamite','Explode'],['fragGrenade','Explode'],
 ['fragGrenade','Explode',true],['rocketLauncher',undefined]
];
function comparable(facts){
 const q=structuredClone(facts);
 // A freshly registered fall acquires a corpse facing. Compare it
 // independently against the actual direction below.
 q.end.splice(5,2);
 for(const row of q.moments)row.splice(15,2);
 return q;
}
field(async({page,save,args,still})=>{
 const [previous,ids='01234567',skins=residents.join(',')]=args;
 const control=previous==='base'?null:JSON.parse(fs.readFileSync(previous));
 const record=process.env.CAPTURE==='1',rows=[],hz=Number(process.env.HZ||25);
 await page.evaluate(driver);
 for(const skin of skins.split(','))for(const idx of Array.from(ids,Number)){
  const [id,expected,direct=false]=list[idx];
  for(const d of Array.from(process.env.DIRS??String(rows.length%6),Number)){
   const i=rows.length,spec={id,skin,d,hz,record,direct,volley:id==='m60'};
   await page.evaluate(s=>detonateCase(s),spec);
   const len=Math.ceil(hz*(id==='dynamite'?5:3.35));
   if(record)for(let n=0;n<len;n++)still(skin+'-'+idx+'-'+d,n,await page.evaluate(()=>eventFrame()));
   else await page.evaluate(count=>{for(let i=0;i<count;i++)eventFrame()},len);
   const row=await page.evaluate(()=>eventResult());
   rows.push(row);save('traces.json',rows);
   const {rules:q,ending,poses}=row;
   console.log(i,skin,id,d,expected,ending,q.end.slice(0,2),poses.length,q.sounds.map(a=>a[1]));
   if(!expected){
    // Adjacent to an existing direct rocket impact. Splash in this
    // ruleset belongs to thrown AoE, never award a kill from proximity.
    assert(q.end[0]===1&&!q.end[1]);
    assert.equal(ending,undefined);
    if(control)assert.deepEqual(q,control[i].rules);
    continue;
   }
   assert(q.end[0]===0&&q.end[1]);
   if(direct||id==='pistol')assert(q.hit?.hit&&!q.hit.fumble&&q.hit.damage>=q.start[0]);
   if(id==='m60')assert(q.hit.hits>=2&&q.volley[0]);
   if(!control){assert.equal(ending,undefined);continue}
   assert.deepEqual(comparable(q),comparable(control[i].rules));
   assert.equal(ending,expected);
   const female=skin==='PrimitiveFemale';
   const count=expected==='Ripped'?(female?21:22):expected==='Explode'?(female?17:19):22;
   const first=Number(expected==='Chunk');
   const keys=poses.filter(v=>v[1]===expected&&v[3]===d).map(v=>v[2]);
   assert.deepEqual([...new Set(keys)],Array.from({length:count-first},(_,k)=>k+first));
   assert.deepEqual(poses.at(-1).slice(1),[expected,count-1,d]);
   assert.deepEqual(row.plates,control[i].plates);
  }
 }
 if(control)assert.equal(control.length,rows.length);
 console.log(rows.length,control?'matched':'baseline','resident endings');
}).catch(e=>{console.error(e);process.exitCode=1});
