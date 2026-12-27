'use strict';
// Two paired field captures. Keep both the order of events and the destination
// hex independent of the new paint path. Labels follow the attacker's heading.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {field}=require('./field.cjs');
const {install}=require('./qa_impulse.cjs'),{register}=require('./qa_arsenal.cjs');
field(async({page,save,still,args})=>{
 const [kind,prior,launch]=args,heavy=kind==='shove',hz=25,report=[];
 assert(heavy||kind==='rocket');
 const strikes=heavy?[8,10,15,21]:[28,31,33,35,38];
 const limit=heavy?40:76;
 const original=prior&&JSON.parse(fs.readFileSync(prior));
 await page.evaluate(heavy?install:register);
 await page.evaluate(({strikes,limit})=>{
  const grab=captureArea;let i=0;
  window.captureArea=(...a)=>strikes.includes(i++%limit)?grab(...a):null;
 },{strikes,limit});
 for(let d=0;d<6;d++){
  if(heavy)await page.evaluate(o=>shove(o),
    {skin:'Metal',hz,steps:2,lethal:false,d:(d+3)%6,bearing:d});
  else await page.evaluate(o=>loadArms(o),
    {skin:'Vault',id:'rocketLauncher',mode:0,d,hz,seed:.08,look:'',capture:true,rounds:0});
  const images=await page.evaluate(({heavy,limit})=>{
   const result=[];
   for(let n=0;n<limit;n++){
    const data=heavy?shoveStep(true):nextArms();
    if(data)result.push([n,data]);
   }
   return result;
  },{heavy,limit});
  assert.deepEqual(images.map(v=>v[0]),strikes);
  for(const [n,data] of images)still('dir'+d,n,data);
  const row=await page.evaluate(heavy=>heavy?shoveEnd():endArms(),heavy);
  report.push(row);save('traces.json',report);
  const {rules,pivots,flight,effects}=row;
  if(original)assert.deepEqual(rules,original[d].rules);
  if(heavy){
   const [ax,ay,sx,sy]=rules.start.slice(-4),[n,time,x,y]=rules.contact;
   assert.equal(n,strikes[0]);
   assert.equal(rules.start[1],'Haymaker');
   assert.equal(x-sx,2*(sx-ax));assert.equal(y-sy,2*(sy-ay));
   assert(rules.end[5]&&!rules.end[4]);
   for(const [,t,u,v] of pivots.slice(0,7)){
    const f=original?Math.max(0,1-(t-time)/.22)**2:0;
    assert(Math.hypot(u-x-f*(sx-x),v-y-f*(sy-y))<.76);
   }
   console.log(kind,d,n,[sx,sy],[x,y]);
  }else{
   assert.equal(rules.contact.length,1);
   assert.equal(rules.contact[0][0],strikes[0]);
   assert.equal(rules.contact[0][6],true);
   assert.equal(flight.length,7);assert.equal(row.burstCount,0);
   if(original){
    // The shortened tube moves the launch socket. Check it against the
    // registered second exposure, and compare the full clock and destination.
    const cell=JSON.parse(fs.readFileSync(launch)).frames[1][d];
    const [,,,x,y,h]=row.frames[0],scale=h*170/310/cell.ppm;
    const [dx,dy]=cell.joints.muzzle;
    assert.equal(flight.length,original[d].flight.length);
    for(const [j,v] of flight.entries()){
     const old=original[d].flight[j];
     assert.deepEqual(v.slice(0,3),old.slice(0,3));
     assert.deepEqual(v.slice(5),old.slice(5));
     assert(Math.hypot(x+dx*scale-v[3],y+dy*scale-v[4])<.04);
    }
    assert.deepEqual(effects[0].slice(0,1),[strikes[2]]);
    assert.deepEqual([...new Set(effects.map(v=>v[4]))],[0,1,2,3,4,5,6,7]);
    for(const v of effects)assert.deepEqual(v.slice(2,4),flight[0].slice(-2));
   }else assert.equal(effects.length,0);
   console.log(kind,d,rules.contact[0][0],effects.length,flight[0].slice(-2));
  }
 }
 if(original)assert.equal(original.length,report.length);
}).catch(e=>{console.error(e);process.exitCode=1});
