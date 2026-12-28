'use strict';
// Verify terminal appearance after the save restores the world. The physical
// tests also exercise native atlases that have no external page to reload.
const {field}=require('../coverage/field.cjs');
const {actors,driver}=require('./qa_energy.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
const impacts=[
 {id:'pistol',mess:true,roll:.008,expected:'Chunk'},
 {id:'m60',mode:3,expected:'Ripped'},
 {id:'rocketLauncher',expected:'Explode'}
];
field(async({page,save,args})=>{
 const [prev='base',skins=actors.join(',')]=args;
 const control=prev==='base'?null:JSON.parse(fs.readFileSync(prev));
 const shots=[];
 await page.evaluate(driver);
 for(const skin of skins.split(','))for(const impact of impacts){
  for(const d of Array.from(process.env.DIRS||'012345',Number)){
   const spec={skin,d,...impact,hz:25,record:false};
   const q=await page.evaluate(async input=>{
    await startEnding(input);
    for(let f=0;f<85;f++)advanceEnding();
    return finishEnding();
   },spec);
   const {rules,ending,keys,saved,savedPose,sameRest}=q;
   const i=shots.length;
   shots.push(q);
   if(i%6===5)save('traces.json',shots);
   console.log(i,skin,impact.id,d,ending,keys.length,sameRest);
   assert(rules.hit.hit&&!rules.hit.fumble&&rules.hit.damage>=rules.start[1]);
   assert.equal(rules.end[0],0);
   assert.equal(rules.end[1],true);
   assert.deepEqual(saved,rules.end);
   assert.equal(ending,savedPose);
   assert.equal(sameRest,true);
   if(control){
    assert.deepEqual(control[i].spec,spec);
    assert.deepEqual(control[i].rules,rules);
    assert.equal(ending,impact.expected);
    assert.equal(q.downDir,d);
    assert(keys.length>=16&&keys.every(([,p])=>p.d===d&&p.rects.length===2));
    if(control[i].ending)assert.deepEqual(keys,control[i].keys);
   }
  }
 }
 if(control)assert.equal(control.length,shots.length);
 save('traces.json',shots);
 console.log('Passed',shots.length,'save slots');
}).catch(e=>{console.error(e);process.exitCode=1});
