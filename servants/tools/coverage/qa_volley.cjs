'use strict';
// Use actual inventory, damage and voice selection for primary burst deaths.
const {field}=require('./field.cjs'),{driver}=require('./qa_fatal.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
field(async({page,still,save,args})=>{
 const [previous,types='vindicatorMinigun,m60',suits='Combat,Metal,Leather,Jacket,Vault,Peasant,Vault13Female']=args;
 const control=previous==='base'?null:JSON.parse(fs.readFileSync(previous));
 const record=process.env.CAPTURE==='1',hz=25,rows=[];
 await page.evaluate(driver);
 for(const id of types.split(','))for(const skin of suits.split(',')){
  const d=Number(process.env.DIR??rows.length%6);
  const spec={id,d,skin,hz,record,direct:true,volley:true};
  await page.evaluate(s=>detonateCase(s),spec);
  if(record)for(let n=0;n<75;n++)still(skin+d+id,n,await page.evaluate(()=>eventFrame()));
  else await page.evaluate(()=>{for(let n=0;n<75;n++)eventFrame()});
  const row=await page.evaluate(()=>eventResult()),i=rows.length;
  rows.push(row);save('traces.json',rows);
  const x=row.rules;
  console.log(skin,id,d,x.volley,x.hit?.hits,x.sounds.map(s=>s[1]).join(' '),row.ending,row.poses.length);
  assert(x.volley[0]&&x.volley[1]>=2);
  assert(x.hit?.hit&&!x.hit.fumble&&x.hit.hits>=2&&x.hit.damage>=x.start[0]);
  assert(x.end[0]===0&&x.end[1]);
  assert.deepEqual(x.sounds.filter(s=>s[1].startsWith('death')).map(s=>s[1]),['deathBurst']);
  if(row.reloaded)assert.deepEqual(row.reloaded,x.end);
  if(!control){
   assert.equal(row.ending,undefined);
   continue;
  }
  assert.deepEqual(x,control[i].rules);
  assert.equal(row.ending,'Ripped');
  const count=skin==='Vault13Female'?21:skin==='Peasant'?23:22;
  const indices=row.poses.filter(v=>v[1]==='Ripped'&&v[3]===d).map(v=>v[2]);
  assert.deepEqual([...new Set(indices)],Array.from({length:count},(_,j)=>j));
  assert.deepEqual(row.poses.at(-1).slice(1),['Ripped',count-1,d]);
  if(row.reloaded)assert.deepEqual(row.reloadedFrame,['Ripped',count-1,d]);
 }
 if(control)assert.equal(control.length,rows.length);
 console.log(rows.length,control?'paired':'control','settled burst outcomes');
}).catch(e=>{console.error(e);process.exitCode=1});
