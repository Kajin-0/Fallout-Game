'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('../coverage/field.cjs');
const {register}=require('../coverage/qa_arsenal.cjs');
// A second exercise against the same live controls selects one isolated
// practice cast at a time. The role is never encoded in an inventory item.
const trials=[
 ['pistol',0,'pistol/Low'],['pistol',1,'pistol/High'],['plasmaPistol',0,'pistol/Low'],
 ['huntingRifle',0,'huntingRifle/Single'],['laserRifle',0,'huntingRifle/Single'],
 ['combatShotgun',3,'huntingRifle/Fire'],['smg10',0,'smg10/Snap'],['smg10',3,'smg10/Fire'],
 ['spear',0,'spear/Thrust'],['throwingSpear',0,'spear/Cast'],['ripper',0,'knife/Thrust'],
 ['flamer',0,'heavy/Flame'],['m60',0,'heavy/Single'],['m60',3,'heavy/Burst'],
 ['rocketLauncher',0,'rocketLauncher/Launch'],['vindicatorMinigun',3,'minigun/Burst'],
 ['fragGrenade',0,'free/Throw'],['huntingRifle',1,'huntingRifle/FireHigh'],['smg10',1,'smg10/SnapHigh']
];
const actors=['VaultFemale','PrimitiveMale','LongHairJacket','PrimitiveFemale'];
field(async({page,still,save,args})=>{
 const [prior,chars=actors.join(','),which=trials.map((_,i)=>i).join(',')]=args;
 const control=prior==='base'?null:JSON.parse(fs.readFileSync(prior));
 const rows=[],hz=Number(process.env.HZ||25),capture=process.env.CAPTURE==='1';
 await page.evaluate(register);
 const dossier=args[3]==='dossier';
 if(control&&!dossier){
  assert(await page.evaluate(()=>{document.querySelector('#practicePanel')?.remove();return window.practiceIsolated===true}));
 }
 const ids=which.split(',').map(Number),roster=chars.split(',');
 // The proximity fidget shares a clock across encounters on the same
 // page. A repeated cast must replay a control of the same length and
 // order. Retain every cue, including ones immediately before combat.
 const series=roster.length>1;
 if(control&&series)assert.equal(control.length,
  roster.length*ids.length*(process.env.DIRS?.length??1),
  'Record the full roster on the control page before comparing it');
 for(const actor of roster)for(const j of ids)for(const d of Array.from(process.env.DIRS??String(j%6),Number)){
  const [id,mode,goal]=trials[j],standing=process.env.STANDING==='1';
  const expected=standing&&id==='smg10'&&mode===3?'smg10/FireHigh':goal;
  const settings={dossier,standing,skin:'Vault',d,hz,id,mode,capture,look:'',seed:.08,body:control?actor:null,fieldTest:true};
  await page.evaluate(s=>loadArms(s),settings);
  const count=Math.ceil(hz*4.15);
  if(capture)for(let n=0;n<count;n++)still(actor+'-'+j+'-'+d,n,await page.evaluate(()=>nextArms()));
  else await page.evaluate(len=>{while(len-->0)nextArms()},count);
  const row=await page.evaluate(()=>endArms());
  row.case=[j,d];row.actor=actor;
  rows.push(row);save('traces.json',rows);
  const q=row.rules,poses=[...new Set(row.frames.map(v=>String(v[2]).split(':')[0]))];
  console.log(actor,j,d,id,mode,q.contact.length,poses.join(' '));
  assert.equal(q.contact.length,1);
  assert.equal(q.contact[0][1],q.contact[0][2]);
  assert(q.contact[0][3]);
  if(!control)continue;
  const previous=series?control[rows.length-1]:control.find(x=>x.case[0]===j&&x.case[1]===d);
  assert.deepEqual(previous.case,row.case);
  if(series)assert.equal(previous.actor,actor);
  assert.deepEqual(q,previous.rules,'Rules changed '+actor+' '+id);
  assert.equal(row.effects.length,previous.effects.length);
  assert.equal(row.flight.length,previous.flight.length);
  assert(row.frames.every(v=>v[6]===actor&&v[1]===d));
  const ok=poses.includes(expected)||(expected==='spear/Thrust'&&poses.some(p=>['spear/Low','spear/Near'].includes(p)));
  assert(ok,'Expected '+actor+' '+expected+' from '+id);
  assert(row.markers.every(v=>v.slice(-2).every(Number.isFinite)));
 }
 console.log('pass',rows.length,'inventory paths at',hz,'Hz');
}).catch(e=>{console.error(e);process.exitCode=1});
