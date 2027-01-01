'use strict';
// Isolated equipment fixture on a private M01 server. A throwaway Chromium
// profile is mandatory. This is a binding test, never campaign footage.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {boot} = require('../mapper/checks.cjs');
const {district} = require('../mapper/district_driver.cjs');
const {entry} = require('../mapper/campaign_review.cjs');
const {registry, entries, check} = require('./item_art.cjs');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const db = registry(), items = entries(db);
check({stage:true});

boot(async ({p,assert,pass}) => {
  const d = await district(p);
  await d.pick(/^Take /);
  await d.still();
  const frame = p.frames().find(f => f.url().includes('playtest.html'));
  // Hold the simulation on a single render for a paired screenshot.
  // Animating new actors or replacing the slot between exposures invalidates it.
  await d.ev(async ()=>{
    const schedule=window.requestAnimationFrame.bind(window);
    await new Promise((resolve,reject)=>{
      const limit=setTimeout(()=>reject(Error('No frame to hold')),5000);
      window.requestAnimationFrame=fn=>{
        if(fn!==frame)return schedule(fn);
        clearTimeout(limit);
        window.requestAnimationFrame=schedule;
        window.resumeItemProof=()=>schedule(fn);
        resolve();
        return -1;
      };
    });
  });
  const oracle = fs.readFileSync(path.join(__dirname,'../..',db.byPid[20].catalog));
  assert.equal(hash(oracle),'306f023cd48b4ec5492fc056ba6849ccce1a648991216d3e1d7d6483c3b94141');
  async function match(selector,id,v) {
    // Compare the compositor with original, unprocessed catalog bytes.
    const bytes=fs.readFileSync(path.join(__dirname,'../..',v.catalog));
    assert.equal(hash(bytes),v.catalogSha256,id);
    const mime=v.catalog.toLowerCase().endsWith('.png')?'image/png':'image/webp';
    const reference='data:'+mime+';base64,'+bytes.toString('base64');
    const node = frame.locator(selector);
    const rect = await (selector.includes('slot')?frame.locator('#slotart'):node).boundingBox();
    const clip = {x:Math.floor(rect.x), y:Math.floor(rect.y),
      width:Math.ceil(rect.width),height:Math.ceil(rect.height)};
    let i=0;
    const shot = () => p.screenshot({clip,path:path.join(process.env.GATE_PROOF,
      id+'-'+(selector.includes('slot')?'slot':'inventory')+'-'+(i++)+'.png')});
    await node.evaluate(async el=>{
      // Avoid sampling a transition while the active hand settles.
      await Promise.allSettled(el.getAnimations().filter(a=>a instanceof CSSTransition).map(a=>a.finished));
    });
    const actual = await shot();
    await node.evaluate(async (el,url) => {
      const im = new Image();
      im.src=url;
      await im.decode();
      el.style.setProperty('background','url("'+url+'") center / contain no-repeat','important');
    },reference);
    const expected=await shot();
    if(hash(actual)!==hash(expected)){
      // Chromium can round a tile edge by one level on a repaint. Require
      // exact source bytes and allow only this small compositing difference.
      const delta=await frame.evaluate(async pair=>{
        const [a,b]=await Promise.all(pair.map(async data=>{
          const img=new Image();
          img.src='data:image/png;base64,'+data;
          await img.decode();
          const c=document.createElement('canvas');
          c.width=img.width;c.height=img.height;
          const g=c.getContext('2d');g.drawImage(img,0,0);
          return g.getImageData(0,0,img.width,img.height).data;
        }));
        let count=0,peak=0;
        for(let i=0;i<a.length;i+=4){
          let diff=0;
          for(let j=i;j<i+4;j++)diff=Math.max(diff,Math.abs(a[j]-b[j]));
          if(diff){count++;peak=Math.max(peak,diff)}
        }
        return {peak,count,pixels:a.length/4};
      },[actual,expected].map(b=>b.toString('base64')));
      console.log('Compositor delta',id,selector,delta);
      assert(delta.peak<=1&&delta.count<=delta.pixels*.005,
        id+' render differs from approved pixels in '+selector);
    }
    await node.evaluate(el=>el.style.setProperty('opacity','0','important'));
    assert(hash(actual)!==hash(await shot()), 'Covered or invisible icon in '+selector);
  }

  const seen=[];
  for(const [id,v] of items) {
    // Use a fixed, visible well for the real inventory icon function, then
    // exercise the separate live hand selector for every equippable item.
    const draws=await d.ev(async ({id,hand})=>{
      const well=document.createElement('div');
      well.id='itemProbe';
      well.style.cssText='position:fixed;left:80px;top:180px;z-index:2147483647;background:#303539;width:132px;height:120px';
      well.innerHTML=icon(id);
      document.body.append(well);
      well.firstChild.style.width='104px';
      const elements=[well.firstChild];
      if(hand){
        state.active=0;
        state.bag[id]=1;
        // Match the normal pack reservation before switching a live hand.
        await window.mapperBanks?.ensure(state,window.mapperSession?.map.actors,false,true);
        if(!equip(state,id,0)||handAction(state)!==id)throw Error('Cannot hold '+id);
        renderSlot();
        elements.push(document.querySelector('#slotart .lootArt'));
      }
      return Promise.all(elements.map(async el=>{
        const style=getComputedStyle(el), box=el.getBoundingClientRect();
        const url=style.backgroundImage.match(/^url\("(.+)"\)$/)?.[1];
        if(!url||!box.width||!box.height||style.visibility!=='visible')throw Error('Empty '+id);
        const img=new Image();
        img.src=url;
        await img.decode();
        const body=await (await fetch(url)).arrayBuffer();
        const digest=await crypto.subtle.digest('SHA-256',body);
        return {path:url.startsWith('data:')?'inline':new URL(url).pathname,
          hash:[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join(''),
          position:style.backgroundPosition,size:style.backgroundSize};
      }));
    },{id,hand:!!v.hud});
    for(const draw of draws){
      assert.equal(draw.hash,v.sha256,id);
      assert.equal(draw.path,v.inventory.includes('#')?'inline':'/'+v.inventory,id);
      if(v.cell!=null)assert.equal(draw.position,(v.cell%3*50)+'% 50%',id);
      seen.push({id,...draw});
    }
    if(v.catalog && v.catalogSha256===v.sha256){
      await match('#itemProbe .lootArt',id,v);
      if(v.hud)await match('#slotart .lootArt',id,v);
    }
    await d.ev(()=>document.querySelector('#itemProbe').remove());
  }
  assert(await d.ev(()=>{
    unequip(state,0);unequip(state,1);
    return [0,1].every(i=>{
      state.active=i;
      renderSlot();
      return !document.querySelector('#slotart').children.length;
    });
  }),'Unarmed hand must be text only');
  await d.ev(()=>window.resumeItemProof());
  fs.writeFileSync(path.join(process.env.GATE_PROOF,'item-probes.json'),JSON.stringify(seen));
  pass('Inventory, active hands, catalog pixels and unarmed slots', seen.length);
},entry,true);
