'use strict'
// Assess measured visible sole markers, not just a theoretical rig pivot.
// NE/E/SE/SW/W/NW, two rows per view. Walk keys 14..5 and 6..13 (one based),
// run 18..4 and 8..14 (zero based). Exclude unmarked occlusions and flight.
const fs=require('node:fs'),assert=require('node:assert/strict')
const points=require('./sole-marks.json')
const names=['NE','E','SE','SW','W','NW']
function spans(c) {
  const n=c.run?20:16, shift=c.run?2:3
  let phase=0,last
  const groups=new Map()
  for(const r of c.rows) {
    if(!r.moving)continue
    const id=c.run?Number(r.key.split(':')[1]):r.key-1
    assert(id>=0&&id<n)
    if(last==null)phase=id
    else {
      const advance=(id-last+n)%n
      assert(advance<=3,'phase discontinuity')
      phase+=advance
    }
    last=id
    const step=Math.floor((phase+shift)/(n/2))
    const mark=points[c.run?'run':'walk'][2*c.d+(step&1)][(phase+shift)%(n/2)]
    if(!mark)continue
    if(!groups.has(step))groups.set(step,[])
    groups.get(step).push([r.ax+mark[0],r.ay+mark[1],id])
  }
  const drift=[],extent=[]
  for(const samples of groups.values()) {
    if(new Set(samples.map(p=>p[2])).size<3)continue
    const mean=k=>samples.reduce((s,p)=>s+p[k],0)/samples.length
    const x=mean(0),y=mean(1)
    drift.push(...samples.map(p=>Math.hypot(p[0]-x,p[1]-y)))
    extent.push(Math.max(...samples.flatMap(a=>samples.map(b=>Math.hypot(a[0]-b[0],a[1]-b[1])))))
  }
  assert(drift.length>0)
  return {drift,extent}
}
const quantiles=a=>{
  const b=a.slice().sort((x,y)=>x-y)
  return [.5,.95,1].map(p=>{
    const k=p*(b.length-1),i=Math.floor(k),j=Math.ceil(k)
    return +(b[i]+(k-i)*(b[j]-b[i])).toFixed(3)
  })
}
function summary(cases){
  const table={}
  for(const run of [false,true]){
    const all=[],range=[],name=run?'run':'walk'
    for(const c of cases.filter(c=>c.run===run&&c.tag==='straight')){
      const {drift,extent}=spans(c)
      all.push(...drift);range.push(...extent)
      table[name+' '+names[c.d]]={samples:drift.length,drift:quantiles(drift),extent:quantiles(extent)}
    }
    table[name]={samples:all.length,drift:quantiles(all),extent:quantiles(range)}
  }
  return table
}
function trace(c){
  const keys=['tick','x','y','phase','moving','running','row','remaining','step','ap','freeMoveAP']
  return c.rows.filter(r=>r.tick>0).map(r=>keys.map(k=>r[k]))
}
const [before,after]=process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(f,'utf8')))
assert(before.mode==='original'&&after.mode==='plant')
assert.equal(before.fps,after.fps)
assert.equal(before.seed,after.seed)
assert.equal(before.cases.length,22)
assert.equal(after.cases.length,22)
let ticks=0
for(const [i,a] of before.cases.entries()){
  const b=after.cases[i],t=trace(b)
  assert.deepEqual([a.d,a.run,a.tag,a.inputs,a.end],[b.d,b.run,b.tag,b.inputs,b.end])
  assert.deepEqual(trace(a),t)
  ticks+=t.length
  if(b.tag==='straight'&&after.fps>=60){
    const expected=b.inputs[0].route.length*(b.run?.18:.32)
    assert(Math.abs(b.end/after.fps/expected-1)<.02)
  }
  assert.equal(b.rows.at(-1).key,0)
}
const A=summary(before.cases),C=summary(after.cases)
for(const key of ['walk','run']){
  assert(C[key].drift[0] <= .30*A[key].drift[0],key+' median drift')
  assert(C[key].drift[1]<2,key+' p95 drift')
  for(const d of names)assert(C[key+' '+d].drift[0]<2)
}
console.log(JSON.stringify({fps:after.fps,ticks,original:A,grounded:C},null,2))
console.log('PASS unchanged path, timing, phase, direction, AP and idle plus reduced stance drift')
