'use strict';
// Trace the actual existing appearance compositor at native world size. A
// rigid lookup is a six-view selection. No synthesized face pixels or
// substitute heads are accepted. Sample the closest occlusions separately.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out,suits='Vault,Jacket,Leather,Metal,Combat']=process.argv.slice(2);
async function validate({actor,quick,unarmedOnly,armedOnly,shotOnly,vaultHits}){
 const groups={};
 for(const key in identityIndex[actor]){
  if(!key.startsWith('@'))continue;
  if(vaultHits&&(actor!=='Vault'||!key.includes('/React:')))continue;
  if(unarmedOnly&&!/^@free\/(?:Punch|Kick|Hit[12]|Dodge):/.test(key))continue;
  if(shotOnly&&!key.startsWith('@smg10/SnapHigh:'))continue;
  if(armedOnly&&!key.includes('/Reel:'))continue;
  const id=key.slice(1).split('/')[0];
  (groups[id]??=[]).push(key);
 }
 const assert=(v,m)=>{if(!v)throw Error(actor+' '+m)};
 const parent=CanvasRenderingContext2D.prototype;
 const old=parent.drawImage,blit=combatPages.blit;
 const make=(w,h)=>{
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
 };
 const g=make(404,318);
 const report={actor,groups:{},views:0,headBlits:0,helmets:0,keys:0};
 const shots=vaultHits?['@huntingRifle/React:1','@knife/React:2','@spear/React:7','@pistol/React:8']:
             shotOnly?[0,1,2,3,4].map(i=>'@smg10/SnapHigh:'+i):
             armedOnly?['@pistol/Reel:1','@huntingRifle/Reel:6','@smg10/Reel:1','@spear/Reel:2',
                         '@knife/Reel:1','@heavy/Reel:6','@rocketLauncher/Reel:6']:
             unarmedOnly?['@free/Punch:2','@free/Punch:4','@free/Hit1:1',
              '@free/Hit2:1',...(actor==='Combat'?['@free/Kick:6','@free/Dodge:1']:[])]:
             actor==='Peasant'?['@free/React:1','@free/React:7','@free/Dodge:2',
              '@huntingRifle/React:1','@huntingRifle/React:7','@huntingRifle/Dodge:3']:
              ['@smg10/Inspect:6','@spear/Idle:4','@spear/Cast:8','@pistol/Fire:1',
              '@huntingRifle/Draw:5','@smg10/Snap:1','@knife/Thrust:4','@spear/Dodge:3'];
 const gallery=make(6*209,shots.length*213);
 gallery.fillStyle='#2b2d2b';gallery.fillRect(0,0,gallery.canvas.width,gallery.canvas.height);
 const pages=[...'ABCD'].map(id=>Appearance.page(id));
 assert(pages.every(p=>p&&p.complete),'Missing registered styles');
 let trace=null;
 // The native renderer may switch to a resident bitmap on any frame.
 // Verify original page identity before that lookup and the actual
 // destination rectangle at draw time, including the warmed path.
 parent.drawImage=function(source,...args){
  if(trace?.expected){
   const dst=trace.expected;
   assert(dst.every((n,j)=>n===args[j+4]),trace.token+' changed destination');
   trace.emitted++;
   if(!pages.includes(source))report.cached++;
  }
  return old.call(this,source,...args);
 };
 report.cached=0;
 combatPages.blit=function(g,source,...args){
  const id=pages.indexOf(source);
  if(trace&&id>=0){
   const {style,d,token}=trace;
   const angle=identityIndex[actor][token][2*d];
   const [x,y,w,h]=identityRects[id][angle];
   assert(id===style&&[x,y,w,h].every((n,j)=>n===args[j]),token+' unexpected source');
   const ratio=actor==='Vault'?191.25/200:127.5/200;
   assert(Math.abs(args[6]/w-ratio)<1e-6&&Math.abs(args[7]/h-ratio)<1e-6,token+' changed head dimensions');
   trace.draws++;
   trace.expected=args.slice(4);
  }
  const result=blit.call(this,g,source,...args);
  if(trace)trace.expected=null;
  return result;
 };
 try{
  for(const [id,keys] of Object.entries(groups)){
   await actorTakes.prepare(actor,id==='knife'?'ripper':id);
   const wanted=quick?keys.filter(k=>shots.includes(k)):keys;
   report.groups[id]=wanted.length;report.keys+=wanted.length;
   for(const token of wanted){
    const y=shots.indexOf(token);
    if(actor==='Vault'&&token.includes('/React:')){
     const i=Number(token.split(':')[1]);
     assert(i>=0&&i<12,'unrecognized Vault hit key');
     if(i!==5&&i!==11){
      const original=identityIndex.Vault[200+i];
      for(let d=0;d<6;d++){
       assert(identityIndex.Vault[token][d*2]===original[d*2],'different accepted Vault hit orientation '+token);
      }
     }
    }
    if(armedOnly){
     const i=Number(token.split(':')[1]);
     const source=identityIndex.Vault[200+i+(i>=5?1:0)];
     for(let d=0;d<6;d++){
      assert(identityIndex[actor][token][d*2]===source[d*2],'unapproved head orientation '+token);
     }
    }
    if(unarmedOnly){
     const [name,index]=token.slice(6).split(':');
     const base=({Punch:109,Kick:119,Hit1:200,Hit2:206,Dodge:212})[name];
     for(let d=0;d<6;d++){
      assert(identityIndex[actor][token][d*2]===identityIndex.Vault[base+Number(index)][d*2],
        'different source orientation '+token);
     }
    }
    for(let d=0;d<6;d++){
     for(let style=0;style<4;style++){
      g.clearRect(0,0,404,318);
      trace={style,d,token,draws:0,emitted:0};
      castFrame(g,actor,d,token,202,242,148*.94,'ABCD'[style]);
      if(actor==='Combat'){
       assert(!trace.draws,'Helmet changed');
       report.helmets++;
      }else{
       assert(trace.draws===1&&trace.emitted===1,token+' missing or duplicate head, '+style+' / '+d);
       report.headBlits++;
      }
      trace=null;report.views++;
      if(y>=0&&style===y%4){
       const ox=d*209,oy=y*213;
       gallery.fillStyle='#494740';gallery.fillRect(ox+1,oy+1,207,211);
       gallery.fillStyle='#ffe7b2';gallery.font='12px monospace';
       gallery.fillText('ABCD'[style]+'  '+token.slice(1)+'  '+d,ox+6,oy+16);
       gallery.drawImage(g.canvas,101,55,203,195,ox+3,oy+17,203,195);
      }
     }
    }
   }
  }
  assert(report.keys>0,'No registered poses');
  if(vaultHits&&!quick)assert(report.keys===84&&report.views===2016,'incomplete Vault armed impacts');
  report.memory=Appearance.memory();
  // file:// keeps local game resources opaque to canvas pixel readback.
  // Export the unmodified visible compositor result via a browser capture.
  document.getElementById('visual-proof')?.remove();
  gallery.canvas.id='visual-proof';
  gallery.canvas.style.cssText='position:absolute;top:0;left:0;z-index:2147483647;width:auto;height:auto;max-width:none;max-height:none;transform:none';
  document.body.append(gallery.canvas);
  return report;
 }finally{parent.drawImage=old;combatPages.blit=blit}
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 const errors=[],reports=[],external=[];
 try{
  const online=/^https?:/.test(file);
  const url=new URL(online?file:pathToFileURL(file).href);
  assert(!online||['127.0.0.1','localhost'].includes(url.hostname));
  const page=await browser.newPage({offline:!online,viewport:{width:1440,height:1740}});
  await page.route(/^https?:/,r=>{
   if(online&&new URL(r.request().url()).origin===url.origin)return r.continue();
   external.push(r.request().url().slice(0,100));return r.abort();
  });
  page.on('pageerror',e=>errors.push(e.message.slice(0,220)));
  await page.goto(url.href,{timeout:180000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:150000});
  await page.evaluate(()=>{
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f===frame?0:raf(f);
   restart();hide();setSize(148);
  });
  for(const actor of suits.split(',')){
   const report=await page.evaluate(validate,{actor,quick:!!process.env.QUICK,unarmedOnly:!!process.env.UNARMED_ONLY,armedOnly:!!process.env.ARMED_ONLY,shotOnly:!!process.env.SHOT_ONLY,vaultHits:!!process.env.VAULT_HITS});
   await page.locator('#visual-proof').screenshot({path:path.join(out,actor+'-occlusion.png')});
   console.log(actor,report.keys,report.views,report.headBlits,report.helmets);
   reports.push(report);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  assert.equal(reports.length,suits.split(',').length);
 }finally{
  fs.writeFileSync(path.join(out,'coverage.json'),JSON.stringify({errors,external,reports},null,1)+'\n');
  await browser.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
