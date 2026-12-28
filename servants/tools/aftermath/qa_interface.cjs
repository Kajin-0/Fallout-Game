'use strict';
// Exercise the current targeting and use-on UI with an existing patient.
// Pin only the day and the initial supplies. Check both branches, once.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('../coverage/field.cjs');
field(async({page,args,save})=>{
 const [previous='base']=args,report={};
 const ev=(...args)=>page.evaluate(...args);
 const choose=async re=>{
  const b=page.locator('.choices button').filter({hasText:re}).first();
  await b.click({timeout:4000});
 };
 report.targets=await ev(()=>{
  restart();hide();
  const focus=drawDialogueWorld2274;
  window.doseViews=[];
  drawDialogueWorld2274=function(actor){
   doseViews.push([actor?.x??null,actor?.y??null,targets.dose.x,targets.dose.y]);
   return focus(actor);
  };
  const v=getNpcCombatant('clerk','processingGate'),a={hp:20,isAlly:true};
  const tones=[reticleTone2274(v),reticleTone2274(a),reticleTone2274({...v,hostile:true}),
   reticleTone2274({...a,dead:true}),reticleTone2274(null)];
  const rect=field.getBoundingClientRect(),p={clientX:rect.x+125,clientY:rect.y+130};
  updateCursorVisual16(p,{id:'clerk'});tones.push(reticle.dataset.tone);
  return tones;
 });
 console.log('Reticle',report.targets);
 assert.deepEqual(report.targets,['neutral','ally','hostile','hostile','hostile','neutral']);
 for(const day of [1,2]){
  const row=report[day]={};
  row.slot=await ev(day=>{
   restart();hide();doseViews.length=0;state.story.day=day;state.bag.shot=1;
   const spots=typeof targets.dose.x==='number'&&typeof targets.dose.y==='number';
   openUseItemMenu2274({id:'dose',label:'Toma',prop:targets.dose});
   const root=document.querySelector('.bag16');
   return [spots,root.dataset.useTarget,root.getAttribute('aria-label'),
    root.querySelectorAll('[data-loot="shot"]').length,root.querySelectorAll('.inv-select').length];
  },day);
  assert.deepEqual(row.slot,[true,'dose','Use Item on Toma',1,2]);
  await page.locator('.inv-portrait').click();
  await page.locator('.inv-done').click();
  assert.deepEqual(await ev(()=>[modal.open,state.bag.shot,!!state.story.metToma]),[false,1,false]);
  await ev(()=>openUseItemMenu2274({id:'dose',label:'Toma',prop:targets.dose}));
  await page.locator('.bag16 [data-loot="shot"]').click();
  row.arrived=await ev(()=>{
   for(let n=0;n<450&&!modal.open;n++)paintAt(n,25);
   const world=document.querySelector('.th-world');
   return [modal.open,!!world,world?.dataset.actor,targets.dose.id||'',
    [...document.querySelectorAll('.choices button')].map(b=>b.textContent.trim())];
  });
  console.log('Day',day,row.arrived);
  assert(row.arrived[0]&&row.arrived[1]);assert.equal(row.arrived[2],row.arrived[3]);
  if(day===1){
   await choose(/patrol hit/i);
   await choose(/Inject Toma/i);
   await choose(/cookfire safely/i);
  }else await choose(/brass key and Stimpak/i);
  row.receipt=await ev(()=>{
   const record=()=>[!!state.story.tomaSaved,!!state.story.tomaDead,state.bag.connarKey,state.bag.shot,state.xpEarned];
   const first=record();collect20();
   const second=record();hide();inventory();
   const bag=document.querySelector('.bag16');
   return [first,second,bag.getAttribute('aria-label'),!!bag.dataset.useTarget,doseViews.slice()];
  });
  console.log(row.receipt);
  const [first,second,name,use,views]=row.receipt;
  // Mount paints the default world. speakAs immediately repaints
  // the same canvas around the actual patient before yielding.
  assert.equal(views.length,day===1?6:4);
  for(let j=0;j<views.length;j+=2){
   const [x,y,a,b]=views[j+1];
   assert.deepEqual(views[j],[null,null,a,b]);
   assert(Number.isFinite(x)&&x===a&&y===b);
  }
  assert.equal(first[4],day===1?110:20);
  assert.deepEqual(first,second);
  assert.deepEqual(first.slice(0,4),[day===1,day===2,1,day===1?1:2]);
  assert.equal(name,'Inventory');assert.equal(use,false);
  await page.locator('.inv-done').click();
 }
 save('interface.json',report);
 if(previous!=='base')assert.deepEqual(report,JSON.parse(fs.readFileSync(previous)));
 console.log('Pass both Toma branches, possession, reticle, inventory and cancellation');
}).catch(e=>{console.error(e);process.exitCode=1});
