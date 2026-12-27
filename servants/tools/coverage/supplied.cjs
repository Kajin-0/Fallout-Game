'use strict';
const assert=require('node:assert/strict');

// Call only for the current regional private edition. The offline donor
// digest is checked by the packer before the browser can read either table.
async function supplied(page){
 const inventory=await page.evaluate(()=>{
  const check=(table,decoded)=>({
   source:Object.keys(table||{}).sort(),
   loaded:[...(decoded||[])].filter(([,clip])=>audio.bank.valid(clip)).map(([key])=>key).sort(),
   decoded:decoded?.size,
   waves:Object.values(table||{}).filter(d=>d.startsWith('data:audio/wav;base64,UklGR')).length
  });
  return [check(window.LAST_DRAW_BAKED_SFX,audio.bank.clips),
          check(window.LAST_DRAW_BAKED_EXTRAS32,audio.bank.extras32)];
 });
 for(const [i,size] of [78,4].entries()){
  const table=inventory[i];
  assert.deepEqual([table.source.length,table.waves,table.decoded],[size,size,size]);
  assert.deepEqual(table.loaded,table.source);
 }
 return inventory.map(t=>t.source);
}
module.exports={supplied};
