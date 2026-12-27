import assert from 'node:assert/strict'
import {newRoad} from './frontier/records.mjs'
import {docket,sync} from './frontier/almanac.mjs'
import {geography,inspect} from './frontier/roads.mjs'
import {checkSurvey,chartParty,launchWalk,advance} from './frontier/explore.mjs'
import {traffic,signal} from './frontier/traffic.mjs'
import {chart,distance,trace} from './frontier/country.mjs'
import {inspectStops} from './frontier/stops.mjs'
const routes=geography(),encounters=[{id:'inspection'},{id:'caravan'}]
for(const id of ['city','gecko','modoc'])routes.sites[id].map=id
const world={routes,encounters}
const check=f=>{
  inspect(f.road,f,routes)
  checkSurvey(f,world)
  inspectStops(world,f)
}
const fixture=(seed=123)=>{
  const s={story:{act1Outcome:'charter'},clockMin:4740}
  const r=newRoad(seed)
  docket(r,s)
  chartParty(routes,r)
  return {state:s,road:r}
}
const visibility={inspection:0,caravan:0}
let records=0
for(let n=0;n<20;n++){
  const {state:s,road:r}=fixture(959*n+2274)
  const at=[704,263]
  assert.deepEqual(traffic(routes,r,s.clockMin,[449,383]),[])
  for(const t of [0,15,168,420,665,1440,8521,27*1440,55*1440,60*1440+815]){
    const snap=JSON.stringify({road:r,state:s})
    const a=traffic(routes,r,s.clockMin+t,at)
    const b=traffic(routes,JSON.parse(snap).road,s.clockMin+t,at)
    assert.deepEqual(a,b)
    for(const e of a){
      assert(!e.hail)
      assert(distance(e.at,at)<=58)
      assert(trace(chart(routes).cells,e.at,at))
      visibility[e.id]++
    }
    assert.equal(JSON.stringify({road:r,state:s}),snap)
    records++
  }
}
assert(Object.values(visibility).every(n=>n>40))
console.log('PASS two clock-based runs sampled through both calendar boundaries',{records,visibility})

for(const [id,goal] of [['caravan',[660,283]],['inspection',[729,215]]]){
  const f=fixture(),{road:r,state:s}=f
  launchWalk(routes,r,s,goal)
  assert(!signal(world,r,s,id))
  advance({routes},r,s,117,t=>{s.clockMin+=t;sync(r,s.clockMin)})
  const visible=traffic(routes,r,s.clockMin)
  assert(visible.some(p=>p.hail&&p.id===id))
  const copy=JSON.parse(JSON.stringify(f))
  check(copy)
  assert(signal(world,r,s,id))
  assert(signal(world,copy.road,copy.state,id))
  assert.deepEqual(f,copy)
  check(copy)
  assert.equal(r.trip.calls.length,1)
  assert(!signal(world,r,s,id))
  assert(!traffic(routes,r,s.clockMin).some(p=>p.id===id))
  r.trip.calls[0].state='past'
  r.events['passed-'+id]=true
  assert(!signal(world,r,s,id))
  assert(!traffic(routes,r,s.clockMin+3*1440).some(p=>p.id===id))
  assert.equal(r.trip.done,117)
  assert.equal(r.filed,4740)
  console.log('PASS restored contact, invitation and one-time stop',id)
}
