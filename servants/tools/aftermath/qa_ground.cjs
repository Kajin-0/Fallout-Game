'use strict';
const {field}=require('../coverage/field.cjs'),{driver}=require('./qa_energy.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
field(async({page,save,args,still})=>{
 const [prior,actors='Vault,Combat,PrimitiveMale,LongHairJacket,PrimitiveFemale,Vault13Female']=args;
 const baseline=prior==='base',data=baseline?null:JSON.parse(fs.readFileSync(prior));
 const rows=[],hz=Number(process.env.HZ||25),record=process.env.CAPTURE==='1';
 await page.evaluate(driver);
 for(const skin of actors.split(','))for(const faceDown of [true,false])
  for(const d of Array.from(process.env.DIRS??'3',Number)){
   const spec={skin,d,hz,id:'smg10',mode:3,prone:true,faceDown,record};
   await page.evaluate(s=>startEnding(s),spec);
   const len=Math.ceil(hz*3.2);
   if(record)for(let n=0;n<len;n++)still(skin+'-'+Number(faceDown)+'-'+d,n,await page.evaluate(()=>advanceEnding()));
   else await page.evaluate(len=>{for(let n=0;n<len;n++)advanceEnding()},len);
   const row=await page.evaluate(()=>finishEnding()),i=rows.length;
   rows.push(row);save('traces.json',rows);
   const {keys,rules:q}=row;
   console.log(i,skin,d,faceDown,q.hit?.hits,keys.length,keys.at(-1)?.[1]?.name,row.sameRest);
   assert(q.hit?.hit&&q.hit.hits>=2&&q.end[1]&&q.end[0]===0);
   if(!data)continue;
   assert.deepEqual(q,data[i].rules);
   assert.equal(row.ending,undefined);
   assert.equal(row.downDir,d);
   assert.equal(row.front,faceDown);
   assert.equal(keys.length,1);
   const mark=keys[0][1];
   assert.equal(mark.d,d);
   assert.equal(mark.name,['Vault','Combat'].includes(skin)?
    faceDown?'body/Pool:0':'body/Supine:0':faceDown?'Forward':'Back');
   if(row.saved){assert.deepEqual(row.saved,q.end);assert(row.sameRest)}
  }
 console.log('pass',rows.length,'prone controls');
}).catch(e=>{console.error(e);process.exitCode=1});
