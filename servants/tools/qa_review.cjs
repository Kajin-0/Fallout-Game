'use strict';
// Review-only exercise of the local player and the two playback rates.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
 const errors=[],out=path.resolve(process.argv[2]),report=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:880}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(path.join(out,'Review.html')).href);
  for(const [id,count,rate,seek] of [['compare',473,11,47],['native',321,16,248],['rifle',190,16,59],['angles',24,4,9],['detail',473,11,416]]){
   await p.click('#'+id);
   await p.waitForFunction(()=>movie.readyState>=2);
   const info=await p.evaluate(([count,rate,n])=>{
    if(Math.abs(movie.duration-count/rate)>.03)throw Error(movie.duration+'s');
    seek(n);
    return [movie.videoWidth,movie.videoHeight,movie.duration];
   },[count,rate,seek]);
   await p.waitForFunction(n=>!movie.seeking&&current()===n,seek);
   await p.waitForFunction(()=>movie.readyState>=3);await p.waitForTimeout(1000);
   // Record the selected frame without browser overlays obscuring the lower views.
   await p.evaluate(()=>{movie.controls=false});
   await p.screenshot({path:path.join(out,id+'-review.jpg'),quality:94});
   await p.evaluate(()=>{movie.controls=true});
   await p.click('#next');await p.waitForFunction(n=>!movie.seeking&&current()===n+1,seek);
   await p.click('#prior');await p.waitForFunction(n=>!movie.seeking&&current()===n,seek);
   await p.click('#slow');await p.evaluate(()=>movie.play());
   await p.waitForFunction(n=>movie.playbackRate===.25&&current()>=n+3,seek);
   await p.click('#slow');await p.waitForFunction(n=>movie.playbackRate===1&&current()>=n+8,seek);
   await p.evaluate(()=>movie.pause());
   report.push({id,info,seek});
  }
  const frame=await p.evaluate(()=>current());
  for(const mode of ['compare','detail']){
   await p.click('#'+mode);
   await p.waitForFunction(n=>movie.readyState>=2&&!movie.seeking&&current()===n,frame);
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'player.json'),JSON.stringify(report,null,2));
  console.log('PASS local review',report);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
