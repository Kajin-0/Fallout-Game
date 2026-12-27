'use strict';
// Use the deployed resident, actual burst rolls and the original settlement.
// Only switch the pre-existing trait and facing between cases.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('./field.cjs'),{install}=require('./qa_city.cjs');
field(async({page,save,still,args})=>{
 const capture=process.env.CAPTURE==='1',cold=process.env.COLD==='1';
 const dirs=process.env.DIRS||'012345',list=[];
 const before=args[0]&&JSON.parse(fs.readFileSync(args[0]));
 await page.evaluate(install);
 const hz=Number(process.env.HZ||25);
 for(const d of [...dirs].map(Number))for(const trait of [false,true]){
  const clip=trait?'Explode':'Ripped';
  await page.evaluate(params=>runWardrobe(params),{d,hz,burst:true,live:false,rear:false,capture,trait,cold});
  if(capture){
   for(let n=0;n<4*hz;n++){
    const x=await page.evaluate(()=>runStep());
    still(clip+d,n,x.picture);if(x.done)break;
   }
  }else await page.evaluate(()=>{while(!runStep().done){}});
  const r=await page.evaluate(()=>JSON.parse(JSON.stringify(probe.out)));
  const n=list.length;
  list.push(r);save('traces.json',list);
  console.log(d,clip,r.hit?.join('/'),r.result.join('/'),r.cells.length,r.cells.at(-1)?.slice(0,4));
  assert(r.result[2]&&r.hit[0]&&r.hit[1]>=3&&r.hit[2]>=11&&!r.hit[3]);
  if(before){
   for(const k of ['hit','states','action','sounds','timers','result','xy'])assert.deepEqual(r[k],before[n][k]);
   const observed=r.cells.filter(v=>v[1]===clip);
   const count=trait?17:21;
   assert.deepEqual(observed.map(v=>v[2]),Array.from({length:count},(_,i)=>i));
   assert(observed.every(v=>v[3]===d&&!v[4]));
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
