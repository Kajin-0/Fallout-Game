'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const R=require('./runtime.js'),Q=require('./route.js'),{read}=require('./embed.cjs');
const {add,sub,mul,len,project}=Q;
const EPS=.000001;
const dir=R.dirs;
function drawings(folder){
 const manifest=read(path.join(folder,'atlases/manifest.json'));
 const rows=new Map();
 for(const [id,def] of Object.entries(manifest.strips)){
   const {frames}=read(path.join(folder,'atlases',id+'.json'));
   assert.equal(def.ms.length,frames.length);
   rows.set(id,frames);
 }
 return {manifest,rows};
}
function entry(route,t,side,suit,rows,dt=10,method='ship'){
 const {q,pos}=Q.state(route,t),h=q.h,z=R.sample(q,dt);
 const id=suit+'/'+z.id,l=rows.get(id);
 if(!l)throw Error('Missing strip '+id+' at '+t);
 const j=z.mode==='i'?0:z.ms/10;
 const f=l[j];assert(f&&f.time===z.ms,id+' '+j);
 let delta=[z.dx,z.dy];
 if(method==='plain')delta=[0,0];
 if(method==='capped'&&len(delta)>.54)delta=mul(delta,.54/len(delta));
 const o=add(pos,delta),shot=f.markers,sole=shot.soles[side?'R':'L'];
 const heel=project(sole.heel,h,o),toe=project(sole.toe,h,o);
 const mid=mul(add(heel,toe),.5),hip=project(shot.joints.pelvis,h,o),head=project(shot.joints.head,h,o);
 const local=sub(hip,pos);
 return {t,id,time:z.ms,heel,toe,mid,hip,head,local,delta,pos,
    hipL:project(shot.joints.hipL,h,o),hipR:project(shot.joints.hipR,h,o),ankle:project(shot.joints['ankle'+(side?'R':'L')],h,o)};
}
function times(hz,thresholds=false,origin=320){
 // One clock through the full route. Exact support limits are included.
 const t=new Set([-160,-80,0,80,160]);
 for(let i=Math.ceil((origin-160)*hz/1000);i<=(origin+160)*hz/1000;i++){
   const z=i*1000/hz-origin;
   if(z>=-160&&z<=160)t.add(+z.toFixed(6));
 }
 if(thresholds){
   for(let i=-160;i<=160;i+=5)for(const x of [i-EPS,i,i+EPS])if(Math.abs(x)<=160)t.add(+x.toFixed(6));
 }
 return [...t].sort((a,b)=>a-b);
}
function pair(rows,keys,start,end){
 const group=rows.filter(x=>x.t>=start&&x.t<=end);
 const r={px:-1};
 for(let i=0;i<group.length;i++)for(let j=0;j<i;j++)for(const key of keys){
    const v=len(sub(group[i][key],group[j][key]));
    if(v>r.px)Object.assign(r,{px:v,at:[group[j].t,group[i].t],key});
 }
 return r;
}
function span(rows,start,end,keys,second=false){
 const group=rows.filter(x=>x.t>=start&&x.t<=end);
 const r={px:-1};
 for(let i=second?2:1;i<group.length;i++)for(const key of keys){
    let d=sub(group[i][key],group[i-1][key]);
    if(second)d=sub(d,sub(group[i-1][key],group[i-2][key]));
    const v=len(d);
    if(v>r.px)Object.assign(r,{px:v,at:[group[i-(second?2:1)].t,group[i].t],key});
 }
 return r;
}
function scalar(rows,key){
 let r={px:-1};
 for(const x of rows)if(len(x[key])>r.px)r={px:len(x[key]),at:[x.t]};
 return r;
}
function analyze(route,edge,side,suit,rows,hz,fine=false,dt=10,method='ship'){
 const time=edge*320,raw=times(hz,fine,time);
 const sample=t=>({...entry(route,t+time,side,suit,rows,dt,method),t});
 const a=raw.map(sample);
 const b=fine?a:a.filter(({t})=>Math.abs((t+time)*hz/1000-Math.round((t+time)*hz/1000))<1e-6);
 const result={
   flat:pair(a,['heel','mid','toe'],-80,80),midpoint:pair(a,['mid'],-80,80),
   heel:pair(a,['heel'],-160,-80),toe:pair(a,['toe'],80,160),
   flatJump:span(b,-80,80,['heel','mid','toe']),
   heelJump:span(b,-160,-80,['heel']),toeJump:span(b,80,160,['toe']),
   ankleJump:span(b,-160,160,['ankle']),hipJump:span(b,-160,160,['hip']),
   headJump:span(b,-160,160,['head']),localJitter:span(b,-160,160,['local'],true),
   rootDeviation:scalar(a,'delta')
 };
 // Exact ±epsilon at cell arrival tests true discontinuity independently of FPS.
 const x=sample(-EPS),y=sample(EPS);
 for(const key of ['mid','hip','head'])result[key+'Boundary']={px:len(sub(x[key],y[key])),at:[-EPS,EPS]};
 return result;
}
function summarize(cases){
 const results={};
 if(!cases.length)return {n:0};
 for(const k of Object.keys(cases[0].measure)){
   const v=cases.map(x=>({id:x.id,...x.measure[k]})).sort((a,b)=>a.px-b.px);
   const q=p=>v[Math.max(0,Math.ceil(v.length*p)-1)].px;
   results[k]={p50:q(.5),p95:q(.95),max:v.at(-1)};
 }
 return {n:cases.length,...results};
}
function group(cases){
 const out={all:summarize(cases)};
 for(const h of [96,148,214]){
    const z=cases.filter(v=>v.h===h);
    out[h]=Object.fromEntries(['all','straight','turn','reverse','start','stop','interrupt'].map(tag=>[tag,summarize(z.filter(v=>tag==='all'||tag==='turn'&&v.type==='reverse'||v.type===tag))]));
 }
 return out;
}
function item(lib,inc,out,side,suit,h,hz,kind='step',fine=false,dt=10,method='ship'){
 let route=Q.plan([inc,out,out],h,null,1-side),edge=1;
 let type=inc===out?'straight':Math.abs(inc-out)===3?'reverse':'turn';
 if(kind==='start'){route=Q.plan([out,out],h,inc);edge=0;type=kind}
 if(kind==='stop'||kind==='interrupt'){route=Q.plan([inc],h,null,1-side);type=kind}
 const id=[type,dir[inc],dir[out],side?'R':'L',suit,h,hz].join('/');
 const measure=analyze(route,edge,side,suit,lib.rows,hz,fine,dt,method);
 return {id,inc,out,side,suit,h,hz,type,measure};
}
function save(dir,name,data){
 fs.writeFileSync(path.join(dir,'checks',name+'.json'),JSON.stringify(data,(k,x)=>typeof x==='number'?+x.toFixed(8):x)+'\n');
}
function compareEdges(lib,focusOnly=false){
 const out={};
 for(const [id,inc,outgoing,h,suit,side,time] of [
  ['turn',1,2,148,'armor',1,960],['large',4,5,214,'armor',1,960],['stop',4,5,148,'blue',0,1280]
 ]){
    if(focusOnly&&id==='large')continue;
    const route=Q.plan([inc,inc,inc,outgoing],h,null,0);
    const sample=t=>entry(route,t,side,suit,lib.rows);
    const before=sample(time-1),edge=sample(time-EPS),after=sample(time);
    const delta=a=>Object.fromEntries(['pos','heel','mid','toe','ankle','hipL','hipR','hip','head'].map(k=>[k,len(sub(a[k],after[k]))]));
    const measure=analyze(route,time/320,side,suit,lib.rows,120,true);
    out[id]={h,suit,side:side?'R':'L',before,edge,after,oneMs:delta(before),instant:delta(edge),measure};
 }
 return out;
}
function matrix(folder){
 const lib=drawings(folder),main=[],other=[],boundaries=[],sampling={};
 for(const h of [96,148,214])for(let a=0;a<6;a++)for(let b=0;b<6;b++)for(let side=0;side<2;side++)for(const suit of ['armor','blue']){
   for(const hz of [30,60,120]){
     main.push(item(lib,a,b,side,suit,h,hz));
     if(!side)other.push(item(lib,a,b,side,suit,h,hz,'start'));
     if(a===b)for(const tag of ['stop','interrupt'])other.push(item(lib,a,b,side,suit,h,hz,tag));
   }
   boundaries.push(item(lib,a,b,side,suit,h,120,'step',true));
   if(!side)boundaries.push(item(lib,a,b,side,suit,h,120,'start',true));
   if(a===b)boundaries.push(item(lib,a,b,side,suit,h,120,'stop',true));
 }
 for(const n of [8,16,32,64]){
   const dt=640/n;
   const results={};
   for(const method of ['plain','capped']){
     const cases=[];
     for(const d of [0,1,2,3,4,5])for(const e of [0,1,2,3,4,5])for(const side of [0,1])for(const suit of ['armor','blue']){
       cases.push(item(lib,d,e,side,suit,148,120,'step',true,dt,method));
     }
     results[method]=summarize(cases);
   }
   sampling[n]={dt,...results};
 }
 assert.equal(main.length,1296);
 const summary={units:'native scene pixels, ms relative to cell boundary. Times in each record are inclusive. Extremes are the farthest pair, not endpoint subtraction.',
   note:'Each step draws from the previous and next cells. Whole contact includes exact window limits and the display clock. Frame jumps and second differences use only displayed samples at that rate. The dense boundary group measures thresholds rather than a display rate. Interrupt shares the real arrival gather. Browser checks separately assert the AP transition. The boundary sweep also includes every 5 ms threshold from both sides. The cadence study holds root compensation to 0.54 px for every rate.',
   main:group(main),additional:group(other),boundaries:group(boundaries),sampling};
 save(folder,'seams',compareEdges(lib));
 save(folder,'matrix',summary);save(folder,'matrix-rows',{main,other,boundaries});
 for(const [name,obj] of Object.entries({main:summary.main,additional:summary.additional,boundaries:summary.boundaries})){
    console.log(name,obj.all.n,'flat',obj.all.flat.max,'heel',obj.all.heel.max,'toe',obj.all.toe.max);
 }
 console.log('148',summary.boundaries[148].all.flat.max,'64 samples',sampling[64].capped.flat.max);
 assert(summary.boundaries.all.flat.max.px<=2);
 return summary;
}
if(require.main===module)matrix(process.argv[2]);
module.exports={compareEdges,times,drawings,entry,item,analyze,summarize,save,matrix};
