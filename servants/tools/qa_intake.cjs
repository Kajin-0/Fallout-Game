'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const start = require('../../build22/browser.cjs');
const dir = process.env.GATE_PROOF || process.env.TMPDIR || '/tmp';
start(path.resolve(process.argv[2] || 'index.html'),dir,async({p,ev,snap,key})=>{
  const check = (x,msg) => { assert.ok(x,msg); console.log('PASS',msg); };
  await ev(()=>openCharCreate2274({isBoot:true,scratch:true}));
  check(await p.locator('[data-ccreset],.cr-ed-resetbtn').count()===0,'No blank action');
  const items = ['bondReceipt','connarLedger','raidLedger','notarySeal','tunnelMap',
    'downtownPass','patronCharter','skeevBadPass','reddingWaybill'];
  const sprites = await ev(async keys=>{
    restart({keepCharacter:false});
    return Promise.all(keys.map(async k=>{
      state.bag[k]=1;
      const img=new Image();
      img.src=goods[k].art;
      await img.decode();
      return img.naturalWidth===212 && img.naturalHeight===212 && !!goods[k].description;
    }));
  },items);
  check(sprites.every(Boolean),'Nine document sprites decoded');
  await key('i');
  await p.waitForSelector('.inventory .gearArt');
  check(await p.locator('.inventory .gearArt').count()>=items.length,'All new items in inventory');
  await ev(async()=>{
    const src=getComputedStyle(document.querySelector('.bag16'),'::after').backgroundImage;
    const panel=new Image();
    panel.src=src.slice(5,-2);
    await panel.decode();
  });
  await snap('intake_items');
  const test=await ev(()=>{
    hide();restart({keepCharacter:false});
    state.bag.tail=1;
    const buttons=()=>Array.from(pane.querySelectorAll('.choices button'));
    const colors=()=>{document.activeElement.blur();return buttons().map(b=>getComputedStyle(b).color)};
    const labels=()=>buttons().map(b=>b.textContent);
    talk();
    const base=labels(),plain=new Set(colors()).size;
    hide();
    const eligible=(level,perception,intelligence)=>{
      Object.assign(state.profile,{level,perception,intelligence});
      openPerks2274();
      return !pane.querySelector('[data-pk="empathy"]').disabled;
    };
    const gated=!eligible(5,7,5)&&!eligible(6,6,5)&&!eligible(6,7,4)&&eligible(6,7,5);
    pane.querySelector('[data-pk="empathy"]').click();
    hide();talk();
    return {plain,gated,same:JSON.stringify(base)===JSON.stringify(labels()),
      colors:new Set(colors()).size,good:pane.querySelector('.empathy-good')?.textContent.includes('tail'),
      bad:pane.querySelector('.empathy-bad')?.textContent.includes('tin soldier')};
  });
  console.log(test);
  check(test.gated,'Level and SPECIAL requirements');
  check(test.plain===1&&test.same&&test.colors===3&&test.good&&test.bad,'Empathy changes reactions only');
  await snap('intake_empathy');
  await ev(()=>{hide();menu()});
  check(!await p.locator('[class*="empathy-"]').count(),'Menu remains neutral');
}).catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1});
