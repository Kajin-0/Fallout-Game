import test from 'node:test'
import assert from 'node:assert/strict'
import {load} from './civic_driver.mjs'
import {newRoad} from './frontier/records.mjs'
import * as C from './frontier/clearance.mjs'
import * as A from './frontier/almanac.mjs'

function appeal(act1Outcome='scandal',location='outerCourtyard'){
  const road=newRoad(227404),state={clockMin:3512,story:{act1Outcome}}
  A.docket(road,state)
  const app={active:{road},live:{state,location,engaged:()=>false},free:()=>true,
    advance(n){state.clockMin+=n;A.sync(road,state.clockMin)},checkpoint(){}}
  const jump=(n,m=0)=>app.advance(road.filed+n*A.DAY+m-state.clockMin)
  return {app,r:road,s:state,jump}
}

test('All five blocks refer to actual residents, separate from the essential sites',async()=>{
  globalThis.window=globalThis
  await import('../data/zones.js')
  const {root}=load()
  const ids=new Set()
  for(const [id,,town] of A.blocks){
    const {group,map,town:place}=C.blocksOnFoot[id]
    assert.equal(place,town)
    const cast=id==='stacks'?SERVANTS_TENANTS.zoneActors:SERVANTS_ZONES[map]?.zoneActors||root.maps.find(m=>m.id===map).actors
    for(const key of group){
      assert.equal(cast.filter(a=>a.id===key).length,1,map+' / '+key)
      assert(!ids.has(key));ids.add(key)
    }
  }
  assert.equal(ids.size,16)
  for(const key of ['g-mina','g-mort','r-bess','m-oren','m-ruth','innerGateGuard'])assert(!ids.has(key))
})
test('One city crew. The free escort cannot clear both houses or reappear on a repeat visit',()=>{
  const {app,jump,r,s}=appeal()
  r.events['aid-city']=true
  assert(C.arrange(app,'stacks','crew'))
  r.events['aid-city']=true
  assert(!C.arrange(app,'outer','crew'))
  jump(55,359)
  assert(!C.evacuated(r,'stacksTenements','stServant1'))
  app.advance(1)
  assert(C.evacuated(r,'stacksTenements','stServant1'))
  assert(!C.evacuated(r,'outerCourtyard','stServant1'))
  assert(!C.evacuated(r,'stacksTenements','stServant4'))
  jump(56,360)
  assert.equal(r.sweeps.outer.state,'lost')
  assert(!C.arrange(app,'outer','lead'))
  A.checkCalendar(r,s)
})
test('The Inner Gate shuts at 55 even with a delayed release. An assault already under way still resolves.',()=>{
  const {app,jump,r,s}=appeal('reformist')
  A.outage(r,s.clockMin,'gecko')
  jump(55,-1);assert(!C.gateClosed(r))
  app.advance(1);assert(C.gateClosed(r))
  jump(60);assert(r.events.bid&&!r.events.dispatch)
  jump(63);r.events.hold=true
  jump(67);assert.deepEqual(Object.keys(r.sweeps),['stacks'])
  assert.equal(r.sweeps.stacks.state,'lost')
  A.checkCalendar(r,s)
  const forged=structuredClone(r)
  forged.sweeps.stacks.state='defended'
  assert.throws(()=>A.checkCalendar(forged,s),/result/)
  r.events.gate=false
  assert.throws(()=>A.checkCalendar(r,s),/survey/)
})
test('Standing escape routes and a manned watch require a local presence, time and help',()=>{
  const {app,r,s,jump}=appeal()
  assert(!C.arrange(app,'outer','lead'))
  jump(30)
  assert(!C.arrange(app,'stacks','lead'))
  assert(!C.arrange(app,'outer','stand'))
  app.live.engaged=()=>true
  assert(!C.arrange(app,'outer','lead'))
  app.live.engaged=()=>false
  Object.assign(s.story,{martaHeardTape:true,pellHeardTape:true,kessHeardTape:true})
  const t=s.clockMin
  assert(C.arrange(app,'outer','stand'))
  assert.equal(s.clockMin,t+180)
  assert(!C.arrange(app,'outer','lead'))
  jump(56,360)
  assert.equal(r.sweeps.outer.state,'defended')
  A.checkCalendar(r,s)
})
test('A 90-minute local evacuation wins by one minute but never ties the dispatch deadline',()=>{
  for(const [minutes,win] of [[269,true],[270,false],[360,false]]){
    const {app,jump,s,r}=appeal('gate','stacksTenements')
    jump(60,minutes)
    const t=s.clockMin
    assert.equal(C.arrange(app,'stacks','lead'),win)
    assert.equal(s.clockMin-t,win?90:0)
    jump(60,360)
    assert.equal(r.sweeps.stacks.state,win?'evacuated':'lost')
    A.checkCalendar(r,s)
  }
})
test('Bath line registration expires after a week. A listed home can still be empty.',()=>{
  for(const gap of [-1,0,1]){
    const {jump,r,s}=appeal('gate')
    r.visits.gecko=1
    jump(55,360+gap)
    r.events.stockUntil=s.clockMin+7*A.DAY
    jump(63)
    assert.equal(r.sweeps.housing.state,gap>0?'defended':'lost')
    A.checkCalendar(r,s)
  }
})
test('Offscreen loss cannot generate XP or loot, kill twice or erase a pre-existing corpse',()=>{
  const {app,r,s,jump}=appeal()
  const cast=Object.fromEntries(C.blocksOnFoot.outer.group.map(k=>[k,{hp:30,caps:41,weapon:'pistol'}]))
  Object.assign(cast.yardRes1,{dead:true,hp:0})
  const calls=[]
  Object.assign(app.live,{sync:t=>calls.push(t),markers(){},actor:k=>cast[k]})
  jump(59,360)
  C.disposition(app)
  C.disposition(app)
  assert.equal(calls.length,2)
  assert.equal(s.story.clearance.outer,'lost')
  for(const t of calls)assert(t.dead&&t.xpGiven&&t.caps===0&&!t.weapon)
  assert.equal(cast.yardRes1.caps,41)
  A.checkCalendar(r,s)
})
