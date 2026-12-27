'use strict';
// Open the extracted artifact with the network disabled. Exercise the same
// controls a reviewer uses. Check all page links and every registered region.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [base,output,mode='full']=process.argv.slice(2);
const report={errors:[],requests:[],offline:true,checked:0};
fs.mkdirSync(output,{recursive:true});
async function run(){
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1536,height:944}});
  p.setDefaultTimeout(22000);
  const snap=tag=>p.screenshot({path:path.join(output,tag+'.png'),fullPage:true});
  p.on('pageerror',e=>report.errors.push(e.message.slice(0,180)));
  p.on('console',s=>{if(s.type()==='error')report.errors.push(s.text().split('file:')[0].slice(0,140))});
  p.on('request',r=>{if(!r.url().startsWith('file:'))report.requests.push(new URL(r.url()).protocol)});
  p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))report.errors.push([path.basename(r.url()),r.failure()?.errorText])});
  await p.goto(pathToFileURL(path.join(base,'Start.html')).href,{waitUntil:'load'});
  await p.waitForFunction(()=>window.reviewFilm&&window.reviewBook&&document.querySelector('#reel').readyState>=1);
  report.data=await p.evaluate(()=>{
   const {items,hz,frames}=reviewFilm;
   const must=(c,k)=>{if(!c)throw Error(k)};
   must(items.length===document.querySelectorAll('#chapters button').length,'missing chapter');
   must(Math.abs(document.querySelector('video').duration-frames/hz)<.04,'duration');
   let t=0;
   for(const s of items){must(t===s.first,'bad offset');t+=s.frames}
   must(t===frames&&t/hz>=60&&t/hz<=120,'total');
   const {images,regions,actions}=reviewBook;
   if(actions['flamer-single']){
    for(const rows of Object.values(actions['flamer-single'].views))rows.forEach((rec,d)=>{
     const probe=reviewBook.flamePadding[d],tiles=rec.source.filter(q=>q[1]===94).map(q=>regions[q[3]]);
     must(probe.matches>=200&&probe.matches>=2*probe.runner_up,'source layout confidence');
     must(tiles.length===4,'plume sequence');
     for(const tile of tiles.slice(0,3)){
      for(let j=0;j<2;j++)must(Math.abs(tile[5+j]-tiles[3][5+j]-probe.offset[j])<.00002,'plume origin');
     }
     must(tiles[0].every((x,k)=>x===tiles[2][k]),'lost repeat');
    });
   }
   let views=0,keys=0,changes=0;
   for(const [k,entry] of Object.entries(actions)){
    for(const [name,rows] of Object.entries(entry.views)){
     must(rows.length===6&&rows.every(Boolean),name+' / '+k+' directions');
     for(const v of rows){
      views++;
      if(v.change)changes++;
      for(const [i,bank] of [v.source,v.before,v.after].entries()){
       must(bank.length>0,'no frames');
       let prev=-1;
       for(const row of bank){
        must(row[0]>=prev&&row[0]<=v.span,JSON.stringify(row));
        prev=row[0];
        must(regions[row[i===0?3:2]],'missing link');
        keys++;
       }
      }
      for(const [ms] of v.events)must(ms>=0&&ms<=v.span,'event');
     }
    }
   }
   return {shots:items.length,frames,images:images.length,regions:regions.length,
    actions:Object.keys(actions).length,views,keys,changes};
  });
  console.log('INDEX',report.data);
  await p.click('#playFilm');
  await p.waitForFunction(()=>document.querySelector('#reel').currentTime>.4);
  await p.click('#playFilm');
  await p.click('#nextFilm');
  await p.click('#rateFilm');
  assert.equal(await p.evaluate(()=>document.querySelector('#reel').playbackRate),.25);
  await p.click('#loopFilm');
  await p.locator('#chapters button').nth(14).click();
  await p.waitForFunction(()=>document.querySelector('#cutName').textContent.includes('M60'));
  await p.click('#playFilm');await snap('film');
  await p.click('[data-tab=player]');
  const ready=()=>p.waitForFunction(()=>document.querySelector('#busy').hidden&&document.querySelector('#clock').textContent.length);
  await ready();
  const pick=async(item,name,skin)=>{
   await p.selectOption('#who',skin);await ready();
   await p.selectOption('#arm',item);await ready();
   await p.selectOption('#verb',item+'-'+name);await ready();
  };
  await pick('ripper','single','Vault');
  await p.click('#events button');
  assert.match(await p.textContent('#clock'),/^290 /);
  await snap('knife');
  await p.click('#high');await ready();
  await p.click('[data-zoom="2"]');
  await p.click('#next');await p.click('#prev');
  await p.click('[data-speed=".25"]');
  await p.selectOption('#overlay','source');
  assert.equal(await p.isDisabled('#opacity'),false);
  await p.fill('#opacity','25');
  await p.click('[data-dir="3"]');await ready();await snap('remaster');
  await p.selectOption('#overlay','off');
  await p.click('[data-zoom="1"]');
  await p.click('#low');await ready();
  await pick('m60','burst','Combat');
  await p.click('#events button');
  assert(await p.isDisabled('#high'));
  await p.click('#allRows');await ready();await snap('waist');
  await p.click('#allRows');await ready();
  await p.click('[data-zoom="4"]');await p.click('#shades');await ready();
  await p.click('#repeat');await p.click('#play');
  await p.click('[data-tab=cases]');
  await p.evaluate(async()=>{for(const el of document.querySelectorAll('article img')){el.loading='eager';await el.decode()}});
  await snap('notes');
  await p.locator('article footer button').nth(1).click();await ready();
  assert.equal(await p.inputValue('#arm'),'ripper');
  if(mode==='full'){
   for(const [item,cmd,model] of [['flamer','single','Metal'],['combatShotgun','burst','Leather'],
     ['laserRifle','single','Jacket'],['pistol','brow','Combat'],['rocketLauncher','single','Vault'],
     ['throwingSpear','cast','Vault'],['spear','walk','Leather'],['m60','stow','Jacket']]){
    await pick(item,cmd,model);
    await p.click('[data-dir="4"]');await ready();
    if(await p.locator('#events button').count())await p.locator('#events button').first().click();
    await snap(item);
   }
  }
  if(await p.evaluate(()=>!!reviewBook.actions['unarmed-punch'])){
   await pick('unarmed','punch','Combat');
   await p.click('[data-dir="1"]');await ready();
   await p.click('#events button');
   assert.match(await p.textContent('#clock'),/^300 /);
   assert.match(await p.textContent('#instructions'),/Sampled/);
   await pick('unarmed','hit1','Metal');
   await p.click('[data-dir="5"]');await ready();
   assert.match(await p.textContent('#instructions'),/Alternate view/);
   await snap('unarmed');
  }
  const dirs=await p.evaluate(()=>document.querySelectorAll('[data-dir]').length);
  assert.equal(dirs,6);
  for(let i=0;i<report.data.images;i+=10){
   report.checked+=await p.evaluate(async i=>{
    const j=reviewBook,s=j.images.slice(i,i+10);
    for(const [n,url] of s.entries()){
     const img=new Image();img.src=url;await img.decode();let used=false;
     for(const [page,x,y,w,h,ox,oy,d] of j.regions)if(page===i+n){
      if(!Number.isFinite(ox+oy)||d<=0||w<=0||h<=0||x<0||y<0||x+w>img.width||y+h>img.height)throw Error('Out of bounds '+url);
      used=true;
     }
     if(!used)throw Error('Unreachable page');
    }
    return s.length;
   },i);
  }
  for(const [width,height] of [[1280,800],[980,700],[420,830]]){
   await p.setViewportSize({width,height});
   const right=await p.evaluate(()=>document.documentElement.scrollWidth);
   assert(right<=width+1,'overflow '+right+' at '+width);
  }
  assert.equal(report.checked,report.data.images);
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.requests,[]);
  report.pass=true;console.log('PASS',report.checked);
 }finally{
  await b.close();
  fs.writeFileSync(path.join(output,'review.json'),JSON.stringify(report,null,2)+'\n');
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
