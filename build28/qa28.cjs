'use strict';
const assert=require('node:assert/strict');
process.chdir(__dirname);
require('../build22/browser.cjs')('../Last_Draw_28.html','.',async({ev,p,errors})=>{
 for(const test of ['drums','corpse','overflow','interrupted']){
  const check=await ev(test=>{
   restart();
   if(test==='corpse'){state.combat.foe.hp=0;openLoot()}
   else {
    if(test==='overflow')state.cacheBag={wrench:1,ammo:9,ammoAP:4,caps:31,soda:1,super:1,shot:2};
    inspectCache();
   }
   const stock=test==='corpse'?state.combat.foe.loot:state.cacheBag;
   const count=k=>k==='caps'?state.caps:(state.bag[k]||0);
   const keys=Object.keys(stock),expected=keys.map(k=>count(k)+stock[k]);
   const take=$('.take');
   window.start28=performance.now();take.click();take.click();
   const cells=[...document.querySelectorAll('.well:not(.right) [data-loot]')];
   const good=modal.open&&take.disabled&&!!$('.well.right .empty')&&
    keys.every((k,i)=>!stock[k]&&count(k)===expected[i])&&
    keys.filter(k=>cells.some(c=>c.dataset.loot===k)).length===Math.min(keys.length,6)&&
    cells.every(c=>c.getBoundingClientRect().width>0&&getComputedStyle(c).opacity==='1')&&
    !document.querySelectorAll('.well button[aria-hidden=true]').length&&
    [...document.querySelectorAll('.well')].every(w=>w.getAnimations({subtree:true}).length===0);
   if(test==='interrupted'){hide();inspectCache()}
   return good;
  },test);
  assert(check,test);
  if(test==='interrupted'){await p.waitForTimeout(400);assert(await ev(()=>modal.open));console.log('PASS stale timer guard');break}
  await p.waitForFunction(()=>!modal.open,null,{timeout:1400});
  console.log('PASS immediate',test,'observed close ms',await ev(()=>Math.round(performance.now()-start28)));
 }
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1});
