'use strict';
// Hold back just the named optional sheet reads. Test close and re-open,
// an unavailable family, matching hand slots and the original 820 ms spin.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out]=process.argv.slice(2);
async function exercise(){
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>f===frame?0:raf(f);
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
 const load=loadImage,base=castFrame,views=[],pageReads=[];
 const ok=(v,msg)=>{if(!v)throw Error(msg)};
 let release;
 const pause=new Promise(r=>release=r);
 loadImage=async(name,...args)=>{
  if(name.startsWith('Registered Vault ')){
   pageReads.push(name);
   if(name.endsWith('knife/Thrust'))await pause;
   if(name.endsWith('rocketLauncher/Idle'))throw Error('Optional test page unavailable');
  }
  return load(name,...args);
 };
 castFrame=(...a)=>{
  if(a[0].canvas.closest('.inv-portrait'))views.push([a[2],a[3],a[5],a[6]]);
  return base(...a);
 };
 const start=(a,b)=>{
  restart();hide();Appearance.apply('B');state.active=0;wear(state,null);
  state.bag[a]=1;state.bag[b]=1;equip(state,a,0);equip(state,b,1);
  openInventory();ok(modal.open,'No bag');
 };
 const end=()=>document.querySelector('.inv-done').click();
 const current=()=>views.at(-1)[1];
 start('ripper','m60');
 const first=current();
 ok(first===0,'Wrong prop before delivery');
 const late=actorTakes.prepare('Vault','ripper');
 end();
 start('flamer','pistol');
 await actorTakes.prepare('Vault','flamer');
 ok(current()==='@heavy/Idle:0','Wrong second slot');
 const latest=views.length;
 release();await late;
 ok(views.length===latest,'Stale repaint after exit');
 const t=performance.now();
 pack18.spin(t+830);pack18.spin(t+1649);pack18.spin(t+1650);
 ok(views.length===latest+2&&views.at(-2)[0]===3&&views.at(-1)[0]===4,'Wrong spin');
 const ready=actorTakes.prepare('Vault','pistol');
 if(ready)await ready;
 ok(!actorTakes.prepare('Vault','pistol'),'Offhand missing');
 end();
 start('rocketLauncher','m60');
 await actorTakes.prepare('Vault','rocketLauncher');
 ok(current()===306,'No native fallback');
 end();
 start('ripper','pistol');
 ok(current()==='@knife/Thrust:0','Valid family did not recover');
 ok(!pageReads.some((v,n)=>pageReads.indexOf(v)!==n),'Duplicate page read');
 ok(!pageReads.some(v=>v.includes('spear/')),'Unheld spear requested');
 end();
 return {views,pageReads,lateAborted:true,spin:true,failedPageFallback:true};
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1536,height:896}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,96)));
  await p.goto(pathToFileURL(file).href,{timeout:120000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  const result=await p.evaluate(exercise);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'loading.json'),JSON.stringify(result,null,1));
  console.log(result.views,result.pageReads.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
