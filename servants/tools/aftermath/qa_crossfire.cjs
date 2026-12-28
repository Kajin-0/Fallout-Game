'use strict';
// Trace both directions of an enemy shot and the companion's independent
// roll. The baseline and candidate run the same equipped actors and rolls.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('../coverage/field.cjs');
const {install}=require('../coverage/qa_cover.cjs');
const {encounter}=require('../coverage/qa_incoming.cjs');
const specs=['laserRifle','plasmaPistol','plasmaRifle','pulsePistol','pulseRifle','flamer'];
field(async({page,save,args})=>{
 const [control,group='incoming',weapons=specs.join(',')]=args;
 const base=control==='base'?null:JSON.parse(fs.readFileSync(control));
 const partner=group==='companion';
 const rows=[];
 await page.evaluate(partner?install:encounter);
 if(partner)await page.evaluate(()=>{
  const covered=fieldMotion.covered;
  fieldMotion.covered=function(t,id,hit,hp){
   window.actualContact={...hit,hp};
   return covered(...arguments);
  };
 });
 for(const weapon of weapons.split(',')){
  const hz=25,d=rows.length%6;
  const spec=partner?{weapon,hz,mode:'live',id:process.env.MARK||'keeper',film:false}:
      {weapon,hz,mode:'live',skin:process.env.SKIN||'Vault',d,capture:false};
  const row=partner?await page.evaluate(async s=>{
   window.actualContact=null;
   await ambush(s);
   for(let i=0;i<94;i++)volleySample(i);
   return {...afterCover(),contact:window.actualContact};
  },spec):await page.evaluate(async s=>{
   await firingLine(s);
   for(let i=0;i<56;i++)sampleVolley();
   return endVolley();
  },spec);
  const q=row.rules;
  const names=row.poses.map(x=>x[partner?3:2]);
  console.log(weapon,partner?[row.contact?.damage,...row.end]:q.roll,[...new Set(names.map(s=>String(s).split(':')[0]))]);
  rows.push(row);save('traces.json',rows);
  if(base)assert.deepEqual(q,base[rows.length-1].rules);
  if(partner){
   assert.equal(q.replies.length,1);
   assert(row.contact.hit&&row.contact.damage>=row.contact.hp);
   if(base)assert.deepEqual(row.contact,base[rows.length-1].contact);
   assert.equal(q.end[1],true);
   assert(q.start>q.end[2]);
  }else{
   assert(q.roll.hit&&q.roll.damage>=1);
   assert.equal(q.final[0],0);
   assert.equal(q.final[5],'down');
   assert.equal(q.retry[3],false);
  }
  if(partner&&q.spec.id==='clerk'){
   assert.equal(q.style,'C');
   assert.equal(row.end[0],null,'Do not replace an unregistered head');
   continue;
  }
  // The keeper's armor reduces the fixed plasma pistol roll to eight.
  // That is a lethal point crossing but below the first effect threshold.
  if(partner&&weapon==='plasmaPistol'){
   assert.equal(row.contact.damage,8);
   assert.equal(row.end[0],null);
   assert(names.includes('body/Supine:0'));
   continue;
  }
  if(!base)continue;
  const key=partner?row.end[0]:String(names.at(-1)).split(':')[0].slice(5);
  const expected=partner?['Chopped',null,'Crispyfall','ElectricFall','ElectricFall','Crispyfall']:
    ['Chopped','Crispyfall','Meltdown','ElectricAsh','ElectricAsh','Burnout'];
  assert.equal(key,expected[specs.indexOf(weapon)]);
  if(!partner)assert(row.poses.every(p=>p[1]===d&&p[6]===spec.skin));
 }
 console.log(group,rows.length,base?'matched':'control');
}).catch(e=>{console.error(e);process.exitCode=1});
