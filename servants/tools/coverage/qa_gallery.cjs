'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const [file,out]=process.argv.slice(2);
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:945},offline:true});
  const errors=[],deny=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{if(!r.url().startsWith('file:'))deny.push(r.url())});
  await page.goto(pathToFileURL(file).href);
  const ready=async(n=0)=>{
   await page.waitForFunction(n=>Number(document.body.dataset.ready)>n,n,{timeout:12000});
   assert.equal(await page.textContent('#error'),'');
   return Number(await page.getAttribute('body','data-ready'));
  };
  let n=await ready();
  await page.click('#play');
  await page.screenshot({path:path.join(out,'open.png')});
  assert.equal(await page.inputValue('#actor'),'Vault');
  assert.equal(await page.inputValue('#clip'),'minigun/Burst');
  await page.click('#nextFrame');const step=await page.getAttribute('body','data-frame');
  await page.click('#prevFrame');assert.notEqual(await page.getAttribute('body','data-frame'),step);
  await page.selectOption('#speed','.25');await page.selectOption('#zoom','1');
  await page.selectOption('#overlay','0');
  for(let i=0;i<6;i++){
   const b=page.locator('#directions button').nth(i);
   await b.click();n=await ready(n);
   assert.equal(await b.getAttribute('aria-pressed'),'true');
  }
  const commands=await page.locator('#cards button').allTextContents();
  for(const text of commands){
   await page.getByRole('button',{name:text,exact:true}).click();n=await ready(n);
   await page.click('#nextFrame');
   if(['Lateral roll','Withheld transfer','Burst ending'].includes(text))await page.screenshot({path:path.join(out,text.replace(' ','-')+'.png')});
  }
  await page.selectOption('#actor','Jacket');n=await ready(n);
  await page.selectOption('#clip','hammer/Equip');n=await ready(n);
  for(let i=0;i<6;i++){
   await page.locator('#directions button').nth(i).click();n=await ready(n);
   assert.equal((await page.textContent('#mark0')).split(' / ')[1],i===0?'11':'10');
  }
  await page.selectOption('#actor','Dog');n=await ready(n);
  await page.selectOption('#clip','body/RestBisected');n=await ready(n);
  assert((await page.textContent('#location')).includes('104-15'));
  await page.selectOption('#actor','Vault');n=await ready(n);
  await page.selectOption('#clip','body/RestExplode');n=await ready(n);
  assert((await page.textContent('#location')).includes('142-122'));
  await page.selectOption('#clip','free/Walk');n=await ready(n);
  await page.selectOption('#source','high');n=await ready(n);
  assert.equal(await page.textContent('#refTitle'),'Remaster');
  await page.selectOption('#scope','damage');n=await ready(n);
  const summary=await page.evaluate(()=>{
   const {actors,tracks,pages}=window.galleryBank;
   // Each pool belongs behind exactly one performer. Compare all
   // phases, including the held final cell, to the original floor.
   const frames=(id,key)=>tracks[actors[id].clips['body/'+key].b].frames;
   const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
   let landings=0;
   for(const id of ['Vault','Combat','Metal','Leather','Jacket','Peasant',
                    'Workwear','VaultFemale','Primitive','PrimitiveFemale','LongHair']){
    for(const side of ['Back','Chest']){
     const floor=frames('Vault','Bleed'+side);
     const seq=frames(id,'Bleed'+side);
     if(seq.length!==4)throw Error(id+' bleed count');
     const pool=actors[id].clips['body/Pool'+side]?'Pool'+side:'Pool';
     if(!equal(frames(id,pool)[0],seq.at(-1)))throw Error(id+' pool');
     for(const [i,row] of seq.entries())for(const [d,layers] of row.entries()){
      if(!layers[3]||!equal(layers[3],floor[i][d][3]))throw Error(id+' '+side+' floor '+i+'/'+d);
      if(!equal(layers.slice(0,3),seq[0][d].slice(0,3)))throw Error(id+' moved at rest');
      landings++;
     }
     if(['Workwear','LongHair'].includes(id)){
      const end=frames(id,side==='Back'?'Back':'Forward').at(-1);
      if(!seq[0].every((v,d)=>equal(v[0],end[d][0])))throw Error(id+' landing mismatch');
     }
    }
   }
   let entries=0,cells=0,live=0,missing=0;
   for(const row of Object.values(actors)){
    for(const c of Object.values(row.clips)){
     entries++;
     if(c.status==='playable'){
      if(!tracks[c.b]||tracks[c.b].frames.some(f=>f.length!==6||f.some(v=>!v?.[0])))throw Error(c.id);
      live++;
     }
     if(c.b==null)missing++;
    }
   }
   for(const t of tracks)if(t)for(const r of t.frames)for(const f of r)if(f)for(const p of f)if(p){
    if(!pages[p[0]])throw Error('Page index');
    cells++;
   }
   return {actors:Object.keys(actors).length,entries,cells,live,missing,landings,pages:pages.filter(Boolean).length};
  });
  fs.writeFileSync(path.join(out,'offline.json'),JSON.stringify({summary,commands,errors,deny},null,1));
  assert.deepEqual(errors,[]);assert.deepEqual(deny,[]);
  console.log('Offline, paired sources, six views and controls',summary);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
