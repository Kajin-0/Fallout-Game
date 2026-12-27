'use strict';
const {field}=require('./field.cjs'),{setup}=require('./qa_terminal.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
field(async({page,save,still,args})=>{
 const [control,cast='Combat,Metal,Leather,Jacket,Peasant',angles='012345',rate='25']=args;
 const film=process.env.CAPTURE==='1',hz=Number(rate);
 const cold=process.env.COLD==='1';
 const expected=control==='base'?null:JSON.parse(fs.readFileSync(control));
 const rows=[],specs=[];
 for(const skin of cast.split(','))for(const clip of ['Ripped','Explode'])for(const d of Array.from(angles,Number)){
  specs.push({skin,d,hz,fall:'smg10',roll:skin==='Combat'||film,traits:clip==='Explode'?['bloodyMess']:[],
   hp:1,hits:4,damage:28,clip});
 }
 if(!film)specs.push({skin:'Jacket',identity:'B',d:1,hz,fall:'smg10',hits:4,damage:24,clip:null});
 await page.evaluate(setup);
 for(const spec of specs){
  const start=rows.length,label=JSON.stringify(spec),count=Math.ceil(2.8*hz);
  const restore=!film&&spec.skin==='Combat'&&spec.d===1;
  const wait=await page.evaluate(async({s,cold})=>{
   const pre=performance.now();terminalCase(s);
   if(!cold)await waitPages();
   return performance.now()-pre;
  },{s:spec,cold});
  if(film){
   for(let n=0;n<count;n++)still(spec.skin+spec.d+spec.clip,n,await page.evaluate(()=>terminalStep(true)));
  }
  const r=await page.evaluate(({count,film,restore})=>{
   if(!film)for(let i=0;i<count;i++)terminalStep(false);
   return terminalEnd(restore);
  },{count,film,restore});
  rows.push({...r,setupMs:wait});
  save('traces.json',rows);
  assert(r.rules.end[1]&&r.motion.length>0&&!r.rules.end.at(-1),label);
  if(!expected)continue;
  assert.deepEqual(r.rules,expected[start].rules,label);
  assert.deepEqual(JSON.parse(JSON.stringify(r.received)),expected[start].received,label);
  if(!spec.clip){
   assert(!r.outcome[4]&&r.motion.every(m=>m[2][2].startsWith('body/')),label);continue;
  }
  assert.equal(r.outcome[4],spec.clip,label);
  const N=spec.clip==='Explode'?17:spec.skin==='Peasant'?23:22;
  const samples=new Set();
  for(const [,age,pose,,shadow] of r.motion){
   assert.deepEqual(pose.slice(0,3),[spec.skin,spec.d,spec.clip],label);
   assert(shadow.length===10&&pose[6].length===10);
   samples.add(Math.min(N-1,Math.floor((age+1e-7)/.095)));
  }
  assert.equal(samples.size,N,label);
  if(restore)assert.deepEqual(r.reloadedPose.slice(0,3),[spec.skin,spec.d,spec.clip]);
 }
 console.log(rows.length,'terminal encounters,',expected?'matched rules and complete rendered phases':'control',hz,'Hz');
}).catch(e=>{console.error(e);process.exitCode=1});
