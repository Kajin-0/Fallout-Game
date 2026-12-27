'use strict';
// Observe resolved lethal contacts, and sample the actual gate and road
// pose selectors through their independent prone and standing clocks.
const {register}=require('./qa_arsenal.cjs'),{field}=require('./field.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
function hooks(){
 const paint=scorpion,blit=combatPages.blit;
 let inPass=false;
 window.views=[];
 window.marks=[];
 scorpion=()=>{
  inPass=true;
  const p=adultPose31(state.combat);
  window.views.push([window.i,p.row,p.name,p.i,p.mirror,p.x,p.y,!!p.page,p.spread??null]);
  try{return paint()}finally{inPass=false}
 };
 combatPages.blit=(g,page,...args)=>{
  if(inPass&&page!==art.rad&&g===ctx)window.marks.push(window.i);
  return blit(g,page,...args);
 };
 window.sampleRoll=()=>{
  const c=state.combat,foe=c.foe,action=c.action;
  const samples=[];
  try{
   for(let d=0;d<6;d++){
    const t={x:741,y:368,hp:20,skin:'Radscorpion',prone:true,downDir:d};
    c.foe={...t,downRow31:d};
    for(let i=0;i<9;i++){
     c.action={kind:'pistol',t:.3+(i+.01)/25,wind:.3,down31:true};
     districtDrop31.set(c.action,t);
     const a=adultPose31(c),b=districtPose31(t,d);
     c.action={kind:'stand',span:.6,t:.6*(1-(i+.5)/9)};
     const h=adultPose31(c);
     c.action={kind:'npcStand',attacker:t,span:.6,t:.6*(1-(i+.5)/9)};
     const r=districtPose31(t,d);
     if(a.frame!==b.frame||b.frame!==h.frame||h.frame!==r.frame||
        a.page!==b.page||b.page!==r.page||h.page!==a.page)throw Error('District mismatch');
     samples.push([d,i,a.name,a.i,!!a.page,a.mirror]);
    }
   }
  }finally{c.action=action;c.foe=foe}
  return samples;
 };
}
field(async({page,still,args,save})=>{
 const [baseline]=args;
 const prior=baseline?JSON.parse(fs.readFileSync(baseline)):null;
 const rows=[],hz=25,capture=process.env.CAPTURE==='1';
 await page.evaluate(register);await page.evaluate(hooks);
 for(const d of [...(process.env.DIRS||'012345')].map(Number)){
  await page.evaluate(options=>loadArms(options),{skin:'Vault',d,hz,mode:0,id:'rocketLauncher',
    capture,look:'',seed:.08,hp:1,rounds:1});
  await page.evaluate(()=>{views=[];marks=[]});
  for(let i=0;i<76;i++){
   const pic=await page.evaluate(i=>{window.i=i;return nextArms()},i);
   if(capture)still('gate'+d,i,pic);
  }
  const row=await page.evaluate(()=>({play:endArms(),views,marks,prone:sampleRoll()}));
  rows.push(row);save('roll.json',rows);
  const {rules}=row.play;
  const seen=[...new Set(row.views.filter(v=>v[2]==='fall').map(v=>v[3]))];
  const heading=row.views.find(v=>v[0]>=rules.contact[0][0])?.[1];
  console.log('Gate',d,'landing',heading,'fall',seen.join(' '),'blits',row.marks.length,'prone',row.prone.length);
  assert.equal(rules.contact.length,1);assert.equal(rules.contact[0][5],0);
  assert(row.views.some(v=>v[2]==='pool'));assert.equal(row.prone.length,54);
  if(!prior)continue;
  const before=prior.find(v=>v.play.rules.d===d);
  assert.deepEqual(rules,before.play.rules);
  assert.deepEqual(row.play.flight,before.play.flight);
  assert.deepEqual(row.views.map(v=>[v[0],v[1],v[5],v[6],v[8]]),
                   before.views.map(v=>[v[0],v[1],v[5],v[6],v[8]]));
  const extra=heading>0&&heading<5;
  assert.equal(!!row.marks.length,extra);
  assert.deepEqual(seen,[0,1,2,3,4,5,6,7]);
  for(const [h,n,label,key,optional,mirror] of row.prone){
   assert.equal(label,n<8?'fall':'back');
   assert.equal(optional,n<8&&h>0&&h<5);
   assert.equal(key,n%8);assert.equal(mirror,n<8&&h===0);
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
