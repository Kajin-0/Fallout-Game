'use strict';
// Replay the earlier three physical endings on the original registrations.
// Compare the selected keys as well as the resolved primary shot.
const {field}=require('../coverage/field.cjs'),{driver}=require('../coverage/qa_fatal.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const actors=['Vault','Combat','Metal','Leather','Jacket','Peasant','Vault13Female'];
field(async({page,save,args})=>{
 const [prev='base',skins=actors.join(',')]=args;
 const control=prev==='base'?null:JSON.parse(fs.readFileSync(prev));
 await page.evaluate(driver);
 const rows=[];
 for(const skin of skins.split(',')){
  const strikes=[
   ['pistol','Chunk',1,21],
   ['m60','Ripped',0,skin==='Peasant'?22:skin==='Vault13Female'?20:21],
   ['rocketLauncher','Explode',0,skin==='Vault'?18:16]
  ];
  for(const [id,key,first,last]of strikes)for(const d of Array.from(process.env.DIRS||'012345',Number)){
   const input={skin,id,d,hz:25,record:false,direct:id!=='pistol',volley:id==='m60'};
   const row=await page.evaluate(async x=>{
    await detonateCase(x);
    for(let i=0;i<85;i++)eventFrame();
    return eventResult();
   },input);
   const {rules,ending,poses,plates}=row;
   const index=rows.length;
   rows.push(row);save('traces.json',rows);
   console.log(index,skin,id,d,ending,rules.hit?.damage,poses.length);
   assert(rules.hit.hit&&!rules.hit.fumble&&rules.hit.damage>=rules.start[0]);
   assert.equal(rules.end[0],0);assert.equal(rules.end[1],true);
   assert.equal(ending,key);
   assert.deepEqual(poses.map(p=>p.slice(1)),Array.from({length:last-first+1},(_,k)=>[key,k+first,d]));
   if(row.reloaded){
    assert.deepEqual(row.reloaded,rules.end);
    assert.equal(row.reloadedPose,key);assert.deepEqual(row.reloadedFrame,[key,last,d]);
   }
   if(control){
    assert.deepEqual(rules,control[index].rules);
    assert.deepEqual(plates,control[index].plates);
    assert.deepEqual(poses,control[index].poses);
    assert.deepEqual(row.tiles,control[index].tiles);
   }
  }
 }
 if(control)assert.equal(control.length,rows.length);
 console.log('Passed',rows.length,'inherited deaths');
}).catch(e=>{console.error(e);process.exitCode=1});
