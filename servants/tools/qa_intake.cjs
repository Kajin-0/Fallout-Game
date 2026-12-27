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
  const remaining = ["connarKey","annexCard","cellKey","vault8Pass","probateBadge","enclaveFragment","connarHolotape","enclaveHolodisk","waterChipRelic","bookScience","bookGuns","bookFirstAid","citizenshipHash","autoDocMeds","opticKit","whiskey","jet","buffout","mentats","antidote","molotov","fragGrenade","mine","dynamite"];
  const artCheck = await ev(async ids=>{
    hide();
    restart({keepCharacter:false});
    const list=[...ids,'tag'];
    const urls=new Set();
    for(const id of list) {
      const el=document.createElement('div');
      el.innerHTML=icon(id);
      document.body.append(el);
      const src=getComputedStyle(el.firstElementChild).backgroundImage.slice(5,-2);
      el.remove();
      if(!src || (id!=='tag' && new URL(goods[id].art,document.baseURI).href!==src))
        throw Error('Wrong item art: '+id);
      const img=new Image();
      img.src=src;
      await img.decode();
      const [width,height] = ({fragGrenade:[1712,2048],dynamite:[2048,1437]})[id] || [212,212];
      if(img.naturalWidth!==width||img.naturalHeight!==height)throw Error('Icon size: '+id);
      urls.add(src);
    }
    for(const id of ids)state.bag[id]=1;
    return urls.size;
  },remaining);
  check(artCheck===25,'Unique item sprites at expected dimensions including the service tag');
  await key('i');
  await p.waitForSelector('.inventory .propArt');
  const fit = await ev(ids=>ids.filter(id=>{
    const item=pane.querySelector('.inv-pack [data-loot="'+id+'"]');
    const art=item?.querySelector('.propArt');
    return !art||!art.offsetWidth||art.offsetHeight>item.offsetHeight+1||art.offsetWidth>item.offsetWidth+1;
  }),remaining);
  check(fit.length===0,'Quest items fit inventory slots'+(fit.length?' — '+fit.join(', '):''));
  await key('i');
  await p.waitForFunction(()=>!modal.open);
  const gear = await ev(()=>{
    for(const id of ['molotov','fragGrenade']){
      if(!equip(state,id,0))throw Error('Cannot equip '+id);
      state.active=0;renderSlot();
      const art=document.querySelector('#slotart .propArt');
      if(!art || !art.offsetHeight || !art.style.getPropertyValue('--art').includes('--item-'+id))throw Error('Missing HUD sprite for '+id);
    }
    restart({keepCharacter:false});
    loot22('cache','Storage',{connarKey:1,cellKey:1,connarHolotape:1,enclaveHolodisk:1,waterChipRelic:1,vault8Pass:1});
    return pane.querySelectorAll('.well [data-side="1"] .propArt').length===6;
  });
  check(gear,'Equipped icons and six quest items in the loot panel');
  await snap('intake_loot');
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
  const sheet = await ev(async () => {
    const icons = [...TRAITS21, ...PERKS2274].map(x => x.icon);
    await Promise.all(icons.map(async src => {
      const img = new Image();
      img.src = src;
      await img.decode();
      if (!img.naturalWidth) throw Error('Empty sheet icon');
    }));
    return { total:icons.length, modular:!!document.querySelector('script[src]'),
      inline:icons.every(src => new URL(src, document.baseURI).protocol==='data:') };
  });
  check(sheet.total===30 && (sheet.inline || sheet.modular),
    'All ten trait and twenty perk images decode with the game');
  await ev(()=>{hide();menu()});
  check(!await p.locator('[class*="empathy-"]').count(),'Menu remains neutral');
}).catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1});
