'use strict';
// The same knockdown and defeat controls as the city test, observed via
// the registered native plate drawer instead of cityCast.
const {install}=require('../coverage/qa_city.cjs'),{field}=require('../coverage/field.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
field(async({page,args,still,save})=>{
 const [base,id='courtyardTrader']=args;
 const prior=base==='base'?null:JSON.parse(fs.readFileSync(base));
 const rows=[],capture=process.env.CAPTURE==='1',hz=Number(process.env.HZ||25);
 await page.evaluate(install);
 await page.evaluate(()=>{
  const draw=castFrame;
  castFrame=function(g,skin,d,k,x,y,h,who){
   const r=window.probe;
   if(r&&skin==='Peasant'&&g===ctx&&String(k).startsWith('body/')&&who===r.t.appearance){
    const [name,i]=k.slice(5).split(':');
    r.paint=[name,+i,d,identityIndex.Peasant[k]?.[2*d]??null];
   }
   return draw(...arguments);
  };
 });
 for(const d of Array.from(process.env.DIRS||'012345',Number))
 for(const rear of [false,true])for(const live of [false,true]){
  const s={d,hz,rear,live,capture,resident:[id,'outerCourtyard','Peasant']};
  await page.evaluate(p=>runWardrobe(p),s);
  // Prepare possible witnesses before the paired simulation. This keeps
  // wall-clock art decoding outside the combat timer without dropping events.
  await page.evaluate(()=>Promise.all(getZoneHumanCombatants().map(t=>window.castMotion?.shelter(t))));
  const name=[d,rear?'rear':'front',live?'up':'down'].join('-');
  if(capture){
   for(let i=0;i<4*hz;i++){
    const x=await page.evaluate(()=>runStep());
    still(name,i,x.picture);if(x.done)break;
   }
  }else await page.evaluate(()=>{while(!runStep().done){}});
  const entry=await page.evaluate(()=>JSON.parse(JSON.stringify(probe.out)));
  const {cells,result}=entry;
  const ix=rows.length;rows.push(entry);save('traces.json',rows);
  console.log(name,result.join(','),cells.length,[...new Set(cells.map(v=>v[1]))]);
  const fall=rear?'Forward':'Back',rise=rear?'RiseChest':'RiseBack';
  assert.equal(result[2],!live);assert.equal(result[3],live);
  assert(cells.filter(v=>v[1]===fall).length>2);
  if(live)assert(cells.filter(v=>v[1]===rise).length>=6);
  if(!prior){assert(cells.every(v=>v[4]===null));continue}
  assert(cells.every(v=>v[3]===d&&Number.isInteger(v[4])));
  const unwrap=o=>({...o,cells:o.cells.map(v=>v.slice(0,4))});
  assert.deepEqual(unwrap(entry),unwrap(prior[ix]));
 }
 console.log('pass',rows.length,'native falls and recovery');
}).catch(e=>{console.error(e);process.exitCode=1});
