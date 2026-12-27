'use strict';
// The production page runs unchanged. Set only the encounter inputs,
// record the real canvas and advance its existing clock predictably.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
function clock(){
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn===frame?0:raf(fn);
 const capture=document.createElement('canvas'),g=capture.getContext('2d');
 window.captureArea=(x,y,w=768,h=432)=>{
  if(capture.width!==w||capture.height!==h){capture.width=w;capture.height=h}
  x=Math.max(0,Math.min(canvas.width-w,Math.round(x-w/2)));
  y=Math.max(0,Math.min(canvas.height-h,Math.round(y-h/2)));
  g.drawImage($('#plate'),x,y,w,h,0,0,w,h);
  g.drawImage(canvas,x,y,w,h,0,0,w,h);
  return capture.toDataURL('image/png').split(',')[1];
 };
 window.paintAt=(n,hz)=>{
  if(!n){previous=4000;renderScene16();return}
  previous=4000+(n-1)*1000/hz;
  frame(4000+n*1000/hz);
 };
}
async function field(run){
 const [file,out,...args]=process.argv.slice(2);
 const local=!file.startsWith('http'),url=local?pathToFileURL(file):new URL(file);
 if(!local)assert(['localhost','127.0.0.1','[::1]'].includes(url.hostname));
 fs.mkdirSync(out,{recursive:true});
 const errors=[],external=[],browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage',...(local&&process.env.CAPTURE==='1'?['--allow-file-access-from-files']:[])]});
 try{
  const page=await browser.newPage({offline:local,viewport:{width:1536,height:896}});
  page.on('pageerror',e=>errors.push(e.message.slice(0,200)));
  await page.route(/^https?:/,r=>{
   const host=new URL(r.request().url()).origin;
   if(!local&&host===url.origin)return r.continue();
   external.push(host);return r.abort();
  });
  await page.goto(url.href,{timeout:120000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  await page.evaluate(clock);
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const save=(name,object)=>fs.writeFileSync(path.join(out,name),JSON.stringify(object,null,1));
  const still=(prefix,n,b64)=>{
   const root=path.join(out,prefix);fs.mkdirSync(root,{recursive:true});
   fs.writeFileSync(path.join(root,String(n).padStart(4,'0')+'.png'),Buffer.from(b64,'base64'));
  };
  await run({page,save,still,args,out});
  save('errors.json',{errors,external});
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await browser.close()}
}
module.exports={field};
