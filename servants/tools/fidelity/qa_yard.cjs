'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const [file,dest]=process.argv.slice(2);
async function main(){
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1370,height:920}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push('Missing '+r.url().split('/').pop()));
  p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('Nonlocal request')});
  await p.goto(pathToFileURL(file).href,{timeout:50000});
  const visible=(shot,i)=>p.waitForFunction(({shot,i})=>{
   const k=document.querySelector('canvas').dataset;
   return k.shot===shot&&(i==null||Number(k.key)===i)&&document.getElementById('message').hidden;
  },{shot,i},{timeout:12500});
  await visible('hammer/Equip');
  const shape=await p.evaluate(()=>({
   width:document.querySelector('canvas').clientWidth,
   models:Object.keys(yardBank.actors),count:Object.keys(yardBank.clips).length,
   directions:yardBank.headings,game:typeof state,keys:Object.values(yardBank.clips).reduce((n,v)=>n+v.ms.length,0),
   paths:Object.values(yardBank.actors).flatMap(q=>Object.keys(q)).length
  }));
  assert.deepEqual(shape.models,['Vault','Combat','Metal','Leather','Jacket']);
  assert.deepEqual(shape.directions,['NE','E','SE','SW','W','NW']);
  assert.equal(shape.game,'undefined');assert.equal(shape.count,14);assert.equal(shape.keys,148);
  assert.equal(shape.width,1170);assert.equal(shape.paths,70);
  const shot=name=>p.screenshot({path:path.join(dest,name+'.png'),fullPage:true});
  const seek=async(i,key)=>{
   await p.evaluate(i=>{
    const slider=document.getElementById('position');
    slider.value=i;slider.dispatchEvent(new Event('input'));
   },i);await visible(key,i);
  };
  await p.click('[data-action=Slash]');await seek(4,'hammer/Slash');await shot('hammer-six');
  await p.click('#next');await visible('hammer/Slash',5);
  await p.click('#prev');await visible('hammer/Slash',4);
  await p.selectOption('#view','compare');await visible('hammer/Slash',4);
  await p.waitForFunction(()=>document.querySelector('#sheetLabel').hidden===false);
  await p.waitForTimeout(300);await shot('backstroke');
  await p.selectOption('#outfit','Metal');
  await p.click('#stick');await visible('stick/Slash');
  await seek(7,'stick/Slash');await shot('stick-compare');
  await p.selectOption('#view','actors');await p.waitForTimeout(500);
  await p.waitForFunction(()=>document.getElementById('message').hidden);
  await shot('drive');
  await p.selectOption('#view','six');await p.click('[data-action=Thrust]');await seek(4,'stick/Thrust');
  await shot('stick-six');
  await p.selectOption('#speed','.25');await p.click('#play');
  const k=await p.evaluate(()=>document.querySelector('canvas').dataset.key);
  await p.waitForFunction(k=>document.querySelector('canvas').dataset.key!==k,k);
  await p.click('#hammer');await p.selectOption('#view','compare');
  await p.selectOption('#sheet','high');await p.click('[data-action=Dodge]');
  await seek(2,'hammer/Dodge');await shot('hammer-detail');
  await p.selectOption('#speed','1');await p.click('[data-action=All]');
  await visible('hammer/Equip');await visible('hammer/Walk');
  await p.selectOption('#view','six');
  await p.setViewportSize({width:402,height:810});
  await shot('narrow');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(dest,'result.json'),JSON.stringify({shape,errors},null,1));
  console.log('PASS',shape);
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
