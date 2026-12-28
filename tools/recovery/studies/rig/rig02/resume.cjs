'use strict';
// A click while the old route still has a queued hex is a replan. A click
// just after a cell was reached is a new command. Inspect both sides of the
// decision and the actual loaded limb, including the free leg separately.
const R=require('./runtime.js'),Q=require('./route.js'),M=require('./matrix.cjs');
const {paired,rates}=require('./yard02.cjs'),assert=require('node:assert/strict');
function compare(rows,look,d,h,side,age,mode){
 const source=(q,t)=>rows.get(look+'/'+q.id).find(x=>x.time===t).markers;
 const pose=R.sample(R.clip('e',h,d,d,side,age),10);
 const a=source(pose,pose.ms),b=source(mode!=='s'?R.clip(mode,h,d,d,side,0):R.idle(h,d),0);
 const delta=(x,y)=>Q.len(Q.sub(x,y))*h/202;
 const part=(name,limb=side)=>{
    const key=limb?'R':'L';
    return delta(a.soles[key][name],b.soles[key][name]);
 };
 const hip=delta(a.joints.pelvis,b.joints.pelvis),head=delta(a.joints.head,b.joints.head);
 const plant=age<=80?Math.max(part('toe'),part('heel')):age<=160?part('toe'):null;
 return {hip,head,plant,oldFoot:Math.max(part('toe'),part('heel')),opposite:Math.max(part('toe',1-side),part('heel',1-side))};
}
// Verify the actual selected transfer strip from 0 through 80 ms, both
// sides of its 55 ms sampling seam included. Check every size, direction,
// load side and outfit. Never change which foot supplies the measurement.
function transfer(rows){
 const cases=[],times=M.times(120,true,0).filter(t=>t>=0&&t<=80);
 for(const h of [96,148,214])for(let a=0;a<6;a++)for(let b=0;b<6;b++)
 for(const side of [0,1])for(const suit of ['armor','blue']){
   const key=R.key('r',h,a,b,side),id=suit+'/'+key;
   const frames=times.map(t=>{
      const plate=R.sample(R.clip('r',h,a,b,side,t),10);
      const source=rows.get(suit+'/'+plate.id);
      assert(source&&source[plate.n].time===plate.ms,id);
      const row=source[plate.n].markers;
      const boot=row.soles[side?'R':'L'];
      const pos=Q.mul(R.vectors[b],t/320),o=Q.add(pos,[plate.dx,plate.dy]);
      return {t,heel:Q.project(boot.heel,h,o),toe:Q.project(boot.toe,h,o),hip:Q.project(row.joints.pelvis,h,o)};
   });
   const flat={px:-1};
   for(let j=1;j<frames.length;j++)for(let i=0;i<j;i++)for(const k of ['heel','toe']){
       const value=Q.len(Q.sub(frames[i][k],frames[j][k]));
       if(value>flat.px)Object.assign(flat,{px:value,key:k,at:[times[i],times[j]]});
   }
   const left=frames.find(v=>Math.abs(v.t-54.999999)<1e-7),right=frames.find(v=>v.t===55);
   const hipStep={px:Q.len(Q.sub(right.hip,left.hip)),at:[left.t,right.t]};
   cases.push({id,measure:{flat,hipStep}});
 }
 const summary=M.summarize(cases);
 assert.equal(summary.n,432);assert(summary.flat.max.px<2);
 return {times,summary,cases};
}
function test(folder){
 const {rows}=M.drawings(folder),cases=[],applied=[],stats={};
 const ages=[0,1,10,30,50,59.99,60,60.01,70,79.99,80,80.01,95,110,120,130,159.99,160,160.01,180,209.99,210,210.01,230,260,279,300,320,350];
 for(const first of [1,2])for(const age of ages){
    const a=paired(214);
    a.issue(...(first===1?[621,631]:[663,591]));
    // 40 ms divides the simulation interval exactly at standard precision.
    // Repeated calls below model a click at cell arrival, before the next tick.
    a.stepBy(first*320,[40]);
    if(a.right.player.moving)a.tick(1e-8);
    if(age)a.stepBy(age,[40]);
    const end=a.samples.at(-1);
    const seen=end.drawing.mode==='e'?end.drawing.ms:320;
    assert(Math.abs(seen-Math.min(320,age))<.001);
    a.issue(...(first===1?[705,631]:[747,591]));
    const start=a.tick(.0001);
    const planned=start.drawing;
    if(age<=210){assert.equal(planned.mode,age<60?'w':'r');assert.equal(planned.side,first%2)}
    if(age>210){assert.equal(planned.mode,'s');assert.equal(planned.side,0)}
    const finish=a.walk(rates.hz60);
    const steps=a.right.events.filter(e=>e.id==='step');
    assert.equal(steps.length,first+1);
    assert.equal(steps.at(-1).side,'R');assert.equal(finish.drawing.mode,'e');
    applied.push({first,age,seen,planned,events:steps.map(z=>z.side),lastCueMs:steps.at(-1).t-first*320-age,
     physicalSide:planned.side?'L':'R',resetDiffers:planned.side===1});
 }
 for(const h of process.argv.includes('--preview')?[148,214]:[96,148,214])for(const side of [0,1])for(const look of ['armor','blue'])for(let d=0;d<6;d++){
   for(const age of ages){
      const mode=applied.find(k=>k.age===age&&k.first===(side?1:2)).planned.mode;
      const before=compare(rows,look,d,h,side,age,'s'),after=compare(rows,look,d,h,side,age,mode);
      cases.push({id:[look,h,R.dirs[d],side?'R':'L',age,mode].join('/'),age,side,h,mode,before,after});
   }
 }
 for(const [label,select] of Object.entries({flat:v=>v.age<=80,roll:v=>v.age>80&&v.age<=160,lift:v=>v.age>160&&v.age<280,idle:v=>v.age>=280})){
    const block=cases.filter(select);
    const pack=key=>Object.fromEntries(Object.keys(block[0][key]).map(m=>{
       const v=block.map(x=>({id:x.id,px:x[key][m]})).filter(x=>x.px!=null).sort((a,b)=>a.px-b.px);
       return [m,v.length?{p50:v[Math.ceil(v.length*.5)-1].px,p95:v[Math.ceil(v.length*.95)-1].px,max:v.at(-1)}:null];
    }));
    stats[label]={n:block.length,before:pack('before'),after:pack('after')};
    console.log(label,stats[label].after.plant?.max,stats[label].after.opposite.max,stats[label].after.oldFoot.max);
 }
 assert(stats.flat.after.plant.max.px<.05);
 if(!process.argv.includes('--preview')){
    const result=transfer(rows);M.save(folder,'pickup-matrix',result);
    console.log('Transfer',result.summary.n,'flat',result.summary.flat.max,'hip',result.summary.hipStep.max);
 }
 M.save(folder,process.argv.includes('--preview')?'restart-preview':'restart',{applied,stats,cases,method:'Instantaneous same-root change between last settle and first selected drawing at a second click. The previous support cannot change during the flat interval. Late clicks can interrupt the free leg. v9 restarts its audio cycle on a fresh path.'});
 return stats;
}
if(require.main===module)test(process.argv[2]);
module.exports={test,compare,transfer};
