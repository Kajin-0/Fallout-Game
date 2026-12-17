'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const start=require('../build22/browser.cjs');
fs.mkdirSync('proof',{recursive:true});
start('../Last_Draw_24.html','proof',async({p,ev,key,click,loc,snap,errors})=>{
 await p.setViewportSize({width:1600,height:900});
 const check=async(selector,name)=>{
  const src=await loc(selector).first().evaluate(async el=>{
    const css=getComputedStyle(el),src=css.backgroundImage.slice(5,-2);
    const pic=new Image();pic.src=src;await pic.decode();
    if(!(el.offsetWidth>0&&el.offsetHeight>0)||css.filter.includes('hue-rotate'))throw Error('bad rendering '+el.className);
    return src;
  });
  assert.equal(src,'data:image/webp;base64,'+fs.readFileSync('art/'+name+'.webp').toString('base64'),selector);
  console.log('OK',selector,name)
 };
 const J='10mm_JHP',A='10mm_AP',C='NCR_Currency';
 await ev(()=>inspectCache());
 await check('.well.right .ap24',A);await check('.well .jhp24',J);await check('.well .money24',C);
 await snap('loot');
 await click('.well [data-loot=caps]');
 await loc('.amount input[type=number]').fill('13');await key('Enter');
 assert(await ev(()=>state.caps===137&&state.cacheBag.caps===13));
 await click('.take');assert(await ev(()=>state.caps===150&&state.bag.ammoAP===12));
 await key('i');await check('.bag16 .wallet24 .money24',C);
 await check('.bag16 .ap24',A);await check('.bag16 .jhp24',J);
 await snap('inventory');await key('Escape');await p.waitForTimeout(450);
 await ev(()=>openBarter21('keeper'));
 await check('.barter21-head .money24',C);await check('[data-madd=ammoAP] .ap24',A);await check('[data-madd=ammo] .jhp24',J);
 await click('[data-madd=ammoAP]');await click('#b21-bal');await check('[data-pcaps] .money24',C);
 await snap('barter');await click('#b21-offer');
 assert(await ev(()=>state.caps<150&&state.caps+state.merchants.keeper.caps===650&&state.bag.ammoAP===13));
 await key('Escape');await ev(()=>openPipBoy21('status'));await check('.hp21 .money24',C);
 await key('Escape');assert.deepEqual(errors,[]);console.log('PASS currency conservation, AP trade, offline');
}).catch(e=>{console.error(e.stack.slice(0,400));process.exitCode=1});