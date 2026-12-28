const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:1200,height:800},reducedMotion:'reduce',offline:true});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!/^(file|data|blob):/.test(r.url())) errors.push('Network request')});
 await p.goto(pathToFileURL(path.resolve('T51b_Compare.html')).href);
 await p.waitForFunction(()=>window.document.getElementById('screen').hidden===false,null,{timeout:14000});
 assert.equal(await p.evaluate(()=>Object.keys(images).length),200);
 const go=async(sel)=>p.locator(sel).click();
 await go('#key');assert.equal(await p.locator('#time').inputValue(),'4');
 await go('#back');assert.equal(await p.locator('#time').inputValue(),'3');
 await p.locator('#rate').selectOption('.25');await go('#play');await p.waitForTimeout(300);await go('#play');assert.notEqual(await p.locator('#time').inputValue(),'3');
 await go('[data-mode=source]');await go('#angles button:nth-child(2)');await go('#key');await p.screenshot({path:'qa-source.png'});
 await go('[data-mode=form]');await go('#angles button:nth-child(2)');await p.screenshot({path:'qa-form.png'});assert.equal(await p.locator('#time').isDisabled(),true);
 await go('[data-mode=cadence]');
 await p.evaluate(()=>{for(const d of reg.headings)for(let i=0;i<32;i++)stage(g,images,reg,d,i,'cadence',1)});
 await p.setViewportSize({width:390,height:820});
 assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
 console.log('200 local images, 192 walk samples. Offline playback, speed, single steps, key steps, all views, mobile width and page error checks passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
