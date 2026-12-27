'use strict';
const {field}=require('./field.cjs'),{setup}=require('./qa_terminal.cjs');
const assert=require('node:assert/strict');
// The first burst on a cold outfit. Do not await any optional plate here.
// Allow only the existing real-time attack interval to fetch the page.
field(async({page,save})=>{
 await page.evaluate(setup);
 const samples=[];
 for(const [i,skin] of ['Combat','Jacket','Leather','Metal'].entries()){
  const row=await page.evaluate(async({skin,i})=>{
   const load=loadImage,requests=[];
   let start=performance.now();
   loadImage=async function(name,...args){
    const before=performance.now();
    const im=await load(name,...args);
    if(name.startsWith('Contact '))requests.push([name,before-start,performance.now()-start]);
    return im;
   };
   const options={skin,hz:25,d:1,fall:'smg10',roll:true,traits:i%2?['bloodyMess']:[]};
   terminalCase(options);
   const t=getNpcCombatant('clerk','processingGate');
   const t0=performance.now();
   let at=null;
   try{
    for(let n=0;n<72;n++){
     const due=t0+n*40-performance.now();
     if(due>0)await new Promise(done=>setTimeout(done,due));
     terminalStep(false);
     if(t.dead&&!at)at=performance.now()-start;
    }
    const x=terminalEnd(false);
    return {skin,requests,wind:x.rules.start[0],at,clip:x.outcome[4],keys:x.motion.length,
            raw:x.received,traits:options.traits};
   }finally{loadImage=load}
  },{skin,i});
  samples.push(row);save('cold.json',samples);
 }
 for(const r of samples)assert.equal(r.clip,r.traits.length?'Explode':'Ripped',r.skin+' missed decode');
 console.log(samples.length,'first shots with no decode wait');
}).catch(e=>{console.error(e);process.exitCode=1});
