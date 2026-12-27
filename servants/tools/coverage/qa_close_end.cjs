'use strict';
// A confirmed Bloody Mess critical can already choose the Chunk cue in
// close combat. Match real unarmed and held-weapon strikes to that decision.
const {field}=require('./field.cjs'),{driver}=require('./qa_fatal.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
field(async({page,still,save,args})=>{
 const [previous,types='punch,kick,ripper,spear',suits='Combat,Vault,Vault13Female']=args;
 const control=previous==='base'?null:JSON.parse(fs.readFileSync(previous));
 const record=process.env.CAPTURE==='1',hz=25,rows=[];
 await page.evaluate(driver);
 for(const id of types.split(','))for(const skin of suits.split(',')){
  const d=Number(process.env.DIR??rows.length%6);
  const spec={id,d,skin,hz,record,direct:true,close:true};
  await page.evaluate(s=>detonateCase(s),spec);
  if(record)for(let n=0;n<75;n++)still(skin+d+id,n,await page.evaluate(()=>eventFrame()));
  else await page.evaluate(()=>{for(let n=0;n<75;n++)eventFrame()});
  const row=await page.evaluate(()=>eventResult()),i=rows.length;
  rows.push(row);save('traces.json',rows);
  const x=row.rules;
  console.log(skin,id,d,x.hit,x.sounds.map(s=>s[1]).join(' '),row.ending,row.poses.length);
  assert(x.hit?.hit&&x.hit.critical&&!x.hit.fumble&&x.hit.damage>=x.start[0]);
  assert(x.end[0]===0&&x.end[1]);
  assert.deepEqual(x.sounds.filter(s=>s[1].startsWith('death')).map(s=>s[1]),['deathChunk']);
  if(row.reloaded)assert.deepEqual(row.reloaded,x.end);
  if(!control){
   assert.equal(row.ending,undefined);
   continue;
  }
  assert.deepEqual(x,control[i].rules);
  assert.equal(row.ending,'Chunk');
  const indices=row.poses.filter(v=>v[1]==='Chunk'&&v[3]===d).map(v=>v[2]);
  assert.deepEqual([...new Set(indices)],Array.from({length:21},(_,j)=>j+1));
  assert.deepEqual(row.poses.at(-1).slice(1),['Chunk',21,d]);
  if(row.reloaded)assert.deepEqual(row.reloadedFrame,['Chunk',21,d]);
 }
 if(control)assert.equal(control.length,rows.length);
 console.log(rows.length,control?'paired':'control','close criticals');
}).catch(e=>{console.error(e);process.exitCode=1});
