// Installed kit, both travel clocks, ordinary appointments and save boundaries.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newRoad} from './frontier/records.mjs'
import {docket,sync} from './frontier/almanac.mjs'
import {currentCall,inspect} from './frontier/roads.mjs'
import {deal} from './frontier/deck.mjs'
import {inspectStops} from './frontier/stops.mjs'
import {roadCard,registerTraffic} from './frontier/range.mjs'
import {validNotice,spottingXP} from './frontier/detection.mjs'
import {xy} from './frontier/country.mjs'
import * as W from './frontier/explore.mjs'
const read=file=>JSON.parse(readFileSync(process.argv[2]+'/'+file+'.json'))
const root=read('charter-'+read('catalog').charterHash)
const {routes,encounters}=root
registerTraffic(routes)
function record(seed){
  const road=newRoad(seed),state={caps:250,profile:{level:5,perception:5},clockMin:510,story:{act1Outcome:'scandal'}}
  docket(road,state)
  road.known.reno=road.known.wells=true
  return {road,state}
}
function check(f){
  const v=JSON.parse(JSON.stringify(f))
  inspect(v.road,v,routes)
  W.checkSurvey(v,root)
  inspectStops(root,v)
  return v
}
const draw=(t,r,s)=>deal(encounters,t,r,s,70,true,root)
function step({road:r,state:s},n){
  W.advance(root,r,s,n,m=>{s.clockMin+=m;sync(r,s.clockMin)},70)
}
function travel(seed,free,small){
  let f=record(seed)
  const t=free?W.launchWalk(routes,f.road,f.state,xy(routes.sites.reno),'reno'):
    W.ticket(routes,f.road,f.state,'reno','foot',draw)
  const log=[],seen=new Set()
  check(f)
  while(f.road.trip.done<t.minutes||currentCall(f.road)){
    if(!currentCall(f.road))step(f,small?47:9999)
    if(small)f=check(f)
    const stop=currentCall(f.road)
    if(!stop)continue
    const due=stop.due,xp=spottingXP(stop)
    assert.equal(xp,stop.bypass?30:0)
    step(f,600)
    f=check(f)
    const c=currentCall(f.road)
    assert.equal(spottingXP(c),0)
    assert.equal(f.road.trip.done,due)
    assert(validNotice(f.road,c)&&roadCard(root,c))
    if(log.length)assert(c.family&&due-log.at(-1)[1]>=840)
    if(c.family){
      assert(!seen.has(c.stamp))
      seen.add(c.stamp)
      f.road.events.rangeLast=c.family
      f.road.events.rangeMile=f.road.survey.walked
    }else f.road.events['passed-'+c.id]=true
    log.push([c.id,due,xp,c.east,c.approach,c.stamp])
    c.state='past'
    if(small)f=check(f)
  }
  assert.equal(f.state.clockMin,510+t.minutes)
  assert.equal(W.arrive(routes,f.road,f.state.clockMin),'reno')
  check(f)
  return log
}
const booked=travel(227574,false,false)
assert.equal(booked.length,3)
assert.deepEqual(booked,travel(227574,false,true))
let free=0
for(let n=227400;n<227485;n++){
  const path=travel(n,true,false)
  assert.deepEqual(path,travel(n,true,true))
  if(path.length>1)free++
}
assert(free>0)
const f=record(227574)
const t=W.ticket(routes,f.road,f.state,'reno','foot',draw)
const bad=structuredClone(f)
bad.road.trip.calls[1].detection.stamp+='/9'
assert.throws(()=>check(bad))
step(f,1)
W.halt(routes,f.road)
check(f)
W.launchWalk(routes,f.road,f.state,xy(routes.sites.city),'city')
step(f,100)
W.arrive(routes,f.road,f.state.clockMin)
const old=f.road.survey.walked
const short=W.ticket(routes,f.road,f.state,'wells','foot',draw)
assert(!short.calls.length)
step(f,4000)
check(f)
W.arrive(routes,f.road,f.state.clockMin)
check(f)
assert.deepEqual(f.road.survey.hooks,t.calls)
assert.equal(f.road.survey.walked,old+short.minutes)
const detour=W.ticket(routes,f.road,f.state,'city','foot',draw)
check(f)
assert(detour.calls.every(c=>t.calls.some(q=>q.stamp===c.stamp)))
assert.equal(detour.calls.length+f.road.survey.hooks.length,3)
// Mandatory dispatches retain first claim. No new watches on old tickets.
const g=record(227574)
g.road.events.rider=true
const ride=W.ticket(routes,g.road,g.state,'reno','foot',draw)
assert(ride.calls[0].reason&&!ride.calls[0].bypass)
assert.equal(ride.calls[0].due,Math.floor(ride.minutes*.26))
check(g)
const legacy=record(227574)
W.ticket(routes,legacy.road,legacy.state,'reno','foot',draw)
legacy.road.trip.calls.splice(1)
delete legacy.road.trip.calls[0].approach
check(legacy)
step(legacy,9999)
currentCall(legacy.road).state='past'
step(legacy,9999)
assert.equal(legacy.road.trip.done,4320)
assert.equal(legacy.road.trip.calls.length,1)
console.log({booked,free,split:85,diverted:3})
