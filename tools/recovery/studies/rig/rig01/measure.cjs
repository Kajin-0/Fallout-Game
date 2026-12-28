// All values in scene pixels. The within-hold excursion, instantaneous
// jump and full-stance excursion are different statistics.
'use strict';
const A=require('./motion.js'),fs=require('node:fs'),path=require('node:path');
const {add,sub,mul,norm,point,foot,edgeKind,clock,profile,visual,directions}=A;
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const maxBy=(a,key)=>a.reduce((u,v)=>u[key]>=v[key]?u:v);
const stats=(a,k)=>({mean:mean(a.map(v=>v[k])),peak:maxBy(a,k)[k],worst:maxBy(a,k).label});
const length=(a,b)=>norm(sub(a,b));
function tests(data,d,h,suit,method,mode='route') {
  const records=directions.map((_,r)=>profile(data,r,suit));
  const sample=t=>{
    const c=clock(t,d,mode),row=records[c.d];
    const root=visual(c,row,h,method),frame=row[c.pose];
    const at=(side,kind)=>add(root,mul(sub(point(frame,side,kind),[160,261]),h/202));
    return {c,root,frame,at};
  };
  const holds=[],edges=[],phases=[],track=[];
  const eps=1e-6;
  let travel=[0,0],points=[[0,0]],span=0;
  for(let n=0;n<16;n++) {
    const a=sample(n*80),b=sample((n+1)*80-eps),z=sample((n+1)*80);
    const i=n%8,side=foot(i),same=z.c.foot===side,from=directions[a.c.d],to=directions[z.c.d];
    const label=from+' '+(i+1)+' → '+(to===from?'':to+' ')+(z.c.pose||'neutral')+' @ '+((n+1)*80)+' ms';
    const kind=!z.c.running?'flat':edgeKind(i);
    const delta=sub(b.at(side,kind),a.at(side,kind));
    const boundary=sub(z.at(side,kind),b.at(side,kind));
    const hold={n,label,side,roll:A.roll(i),kind,delta,slip:norm(delta),confidence:a.frame.soles[side].confidence};
    holds.push(hold);
    edges.push({n,label,side,kind,delta:boundary,slip:norm(boundary),body:length(b.root,z.root),
      transition:!z.c.running?'stop':from!==to?'turn':same?(i===7?'seam':'stance'):'transfer',
      confidence:Math.min(hold.confidence,z.frame.soles[side].confidence)});
    travel=add(travel,delta);points.push(travel);
    travel=add(travel,boundary);points.push(travel);
    if(!same||n===15) {
      const excursion=Math.max(...points.flatMap(q=>points.map(r=>length(q,r))));
      phases.push({label:side+' '+span*80+'–'+(n+1)*80+' ms',excursion,
        partial:!span||!z.c.running||n===15,points});
      span=n+1;travel=[0,0];points=[[0,0]];
    }
  }
  const frames=Array.from({length:78},(_,n)=>sample(n*1000/60));
  for(let i=1;i<frames.length;i++) {
    const a=frames[i-1],b=frames[i];
    track.push({label:Math.round(i*1000/60)+' ms',jump:length(a.root,b.root),
      slip:length(a.at(a.c.foot,edgeKind(a.c.i)),b.at(a.c.foot,edgeKind(a.c.i)))});
  }
  const stanceEdges=edges.filter(e=>e.transition==='stance'||e.transition==='seam');
  const flat=holds.filter(q=>q.roll==='flat').concat(stanceEdges.filter(q=>q.kind==='flat'));
  const combined=holds.concat(edges);
  // Largest distance between any two positions over each two-pose flat.
  const flatSpans=[];
  for(let i=3;i<16;i+=4){
    const s=foot(i),points=[80*i,80*(i+1)-eps,80*(i+1),80*(i+2)-eps].map(t=>sample(t).at(s,'flat'));
    flatSpans.push({label:holds[i].label,xy:points,slip:Math.max(...points.flatMap(p=>points.map(q=>length(p,q))))});
  }
  return {h,suit,method,mode,heading:directions[d],held:stats(holds,'slip'),boundary:stats(edges,'slip'),
    flat:stats(flat,'slip'),flatInterval:stats(flatSpans,'slip'),all:stats(combined,'slip'),
    stanceEdge:stats(stanceEdges,'slip'),rootJump:stats(edges,'body'),display60:stats(track,'jump'),
    seam:edges[7].slip,turn:edges[11].slip,stop:edges[15].slip,holds,edges,phases,flatSpans};
}
function measure(data,mode='route') {
  const out=[];
  for(const suit of Object.keys(data))for(const method of (suit==='v9'?['v9','lock','bounded']:['lock','bounded']))
    for(const h of [96,148,214])for(let d=0;d<6;d++)out.push(tests(data,d,h,suit,method,mode));
  return out;
}
if(require.main===module){
  const file=process.argv[2];
  const data={v9:require('./v9-soles.json'),...(process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3])):{})};
  const out=measure(data,process.argv[4]||'route');
  fs.writeFileSync(file,JSON.stringify(out,(_,v)=>typeof v==='number'?+v.toFixed(5):v,2));
  console.table(out.filter(r=>r.h===148).map(r=>({suit:r.suit,method:r.method,dir:r.heading,
    ...Object.fromEntries(['held','boundary','flatInterval','stanceEdge','rootJump','display60'].map(k=>[k,+r[k].peak.toFixed(1)]))})))
}
module.exports={measure,tests};
