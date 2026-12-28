// Replay the unmodified viewer functions and the saved scene projections.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const A=require('../rig01/motion.js'),{measure}=require('../rig01/measure.cjs');
const [prior,dest]=process.argv.slice(2);
const read=name=>JSON.parse(fs.readFileSync(path.join(prior,name)));
const data={v9:require('../rig01/v9-soles.json'),...read('atlases/points.json')};
const rows=measure(data);
const trace=(ms,heading,h,suit,side)=>{
  const d=A.directions.indexOf(heading),c=A.clock(ms,d),row=A.profile(data,c.d,suit);
  const pose=row[c.pose],root=A.visual(c,row,h,'bounded'),scale=h/202;
  const ground=pt=>A.add(root,A.mul(A.sub(pt,[160,261-202*.055]),scale));
  return {ms,heading:A.directions[c.d],pose:c.pose,side,root,sim:c.p,
    ...Object.fromEntries(['heel','flat','toe'].map(key=>[key,ground(A.point(pose,side,key))])),
    ...Object.fromEntries(['ankle'+side,'hipR','hipL','pelvis','head'].map(key=>[key,ground(pose.joints[key])]))};
};
const stats={};
for(const [name,heading,h,suit,side,time] of [['turn','E',148,'armor','R',960],['large','W',214,'armor','R',960],['stop','W',148,'blue','L',1280]]){
  const [before,after,edge]=[time-1,time,time-.000001].map(ms=>trace(ms,heading,h,suit,side));
  const delta=a=>Object.fromEntries(['root','heel','flat','toe','ankle'+side,'hipR','hipL','pelvis','head'].map(k=>[k,A.norm(A.sub(a[k],after[k]))]));
  stats[name]={before,edge,after,oneMs:delta(before),instant:delta(edge)};
}
for(const [key,v] of Object.entries({turn:28.86336,large:41.73486,stop:10.26766}))assert.ok(Math.abs(stats[key].instant.flat-v)<.00002);
const maxBy=(suit,method)=>Math.max(...rows.filter(q=>q.suit===suit&&q.method===method&&q.h===148).map(q=>q.flatInterval.peak));
stats.maxFlat148={v9:maxBy('v9','v9'),armor:maxBy('armor','bounded'),blue:maxBy('blue','bounded')};
assert.ok(Math.abs(stats.maxFlat148.v9-36.14)<.01);
const canonical=r=>JSON.parse(JSON.stringify(r,(_,x)=>typeof x==='number'?+x.toFixed(5):x));
assert.deepEqual(canonical(rows),read('checks/routes.json'));
stats.all126TracesMatched=true;
fs.writeFileSync(path.join(dest,'checks','baseline.json'),JSON.stringify(stats,null,2));
console.log(stats.maxFlat148,stats.turn.oneMs,stats.turn.instant,stats.stop.instant);
