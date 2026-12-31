// Read qa_perf01.cjs files in baseline/candidate pairs. Supply office trials
// separately. No frame-time clipping, percentile averaging or fixed steps.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const files=process.argv.slice(2)
assert(files.length>=6&&files.length%2===0,'Supply at least three A B pairs')
const ordered=a=>[...a].sort((x,y)=>x-y)
const median=a=>{
  const v=ordered(a),i=v.length>>1
  return v.length%2?v[i]:(v[i-1]+v[i])/2
}
const ref=new Map(),groups=new Map()
const record=(key,signature)=>{
  if(ref.has(key))assert.deepEqual(signature,ref.get(key),key+' changed')
  else ref.set(key,signature)
}
for(const [i,file] of files.entries()){
  const {browser,viewport,flags,backend,initial,runs,errors}=JSON.parse(readFileSync(file))
  assert.deepEqual(errors,[])
  record('profile',{browser,viewport,flags,backend,initial})
  // Early traces also contain an occupied office stop. Only compare
  // office walks collected independently on the dedicated route.
  const legs=runs.length===2?runs:runs.filter(r=>!r.name.includes('/office'))
  record('legs',legs.map(r=>r.name))
  assert.equal(runs.at(-1).name,runs.length===2?'warm/office':'warm/lootClose')
  const parts=new Map()
  for(const {name,visible,scale,start,stop,zone,pop,input,frames} of legs){
    assert(visible,file+' '+name)
    const [period,leg]=name.split('/')
    if(/^(talk|loot)/.test(leg))continue
    assert(input!=null,file+' '+name)
    // The same click on the way back can be diverted by a moving patron.
    // Keep the complete sample and report a second, fixed-endpoint result.
    const diverted=leg==='parlorBack'
    if(diverted)console.error(file,name,'landing',stop)
    record(name,{scale,start,zone,pop,stop:diverted?null:stop})
    const moving=frames.filter(f=>f[0]>=input)
    const first=moving.findIndex(f=>f[6]),last=moving.findLastIndex(f=>f[6])
    assert(first>=0&&last>first,file+' '+name+' incomplete walk')
    const series=moving.slice(first,last+2).map(f=>f[0])
    const ms=series.slice(1).map((t,j)=>t-series[j])
    const add=route=>{
      const key=period+' '+route
      if(!parts.has(key))parts.set(key,[])
      parts.get(key).push(...ms)
    }
    add(leg.replace(/Back$|\d+$/,''))
    if(/^(gate|court|parlor)/.test(leg)){
      add('Council')
      if(!diverted)add('fixed ends')
    }
  }
  for(const [key,ms] of parts){
    if(!groups.has(key))groups.set(key,[[],[]])
    groups.get(key)[i%2].push(ms)
  }
}
function stats(runs){
  const t=ordered(runs.flat()),n=t.length,ms=q=>t[Math.ceil(q*n)-1]
  const rate=runs.map(r=>1000/median(r))
  return {fps:median(rate),range:[Math.min(...rate),Math.max(...rate)],
    p50:median(t),p95:ms(.95),p99:ms(.99),max:t[n-1],
    stalls:[50,100,250].map(k=>t.filter(d=>d>k).length),intervals:n}
}
for(const [name,[a,b]] of groups){
  const A=stats(a),B=stats(b)
  const check=B.fps<A.fps*.9||B.p95>A.p95*1.15||B.stalls[2]>A.stalls[2]||
    name==='warm Council'&&B.fps<30
  console.log(name,JSON.stringify({A,B,check},(_,v)=>typeof v==='number'?+v.toFixed(2):v))
}
