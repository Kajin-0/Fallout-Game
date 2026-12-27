'use strict'
const assert=require('node:assert/strict')
const {fixture}=require('./life_fixture.cjs')
const {build}=require('./opportunity_fixture.cjs')
const {life}=require('./life_fixture.cjs')
const yard='outerCourtyard'
function change(t,opts={}){
  return fixture({raw:JSON.parse(JSON.stringify(t.p)),zone:yard,...opts})
}
function load(id){
  const t=fixture({zone:yard})
  assert(!t.can('hoist'))
  t.s.metBram=true
  assert(t.choose('hoist'))
  const options={backLoad:{stats:{strength:8}},skid:{stats:{agility:7}},wetStones:{stats:{strength:4}},
    buckle:{skills:{repair:28}},pavers:{skills:{barter:37}}}
  const w=change(t,options[id])
  if(id==='wetStones')w.choose('lath')
  assert(w.choose(id)?.success,id)
  assert(!w.can('weighedIn')&&!w.can('roundTrip'))
  assert.equal(w.c.q.lift,id)
  return w
}
for(const method of ['roundTrip','backLoad','skid','wetStones','buckle','pavers'])load(method)
const sums={payPave:-5,ownCut:12,shutUp:9,weighedIn:3}
for(const [k,cap] of Object.entries(sums)){
  const next=change(load('roundTrip'),{stats:{charisma:7},skills:{smallGuns:50}})
  next.api.work(1440)
  const before=next.p.caps
  if(k==='shutUp')next.choose('polished')
  assert(next.choose(k))
  assert.equal(next.p.caps,before+cap)
  const ret=change(next)
  ret.api.work(180)
  ret.engine.event('clock')
  assert(!ret.c.d.voucher)
  ret.engine.event('arrival')
  if(k==='weighedIn')assert(ret.can('localHaul'))
  if(k==='shutUp')assert(ret.can('thumbStone')&&ret.s.heat===3)
  ret.engine.event('arrival')
  assert.equal(ret.p.xpEarned,55)
  for(const other of Object.keys(sums))assert(!ret.can(other))
}
for(const dead of ['caravanScout','caravanMira','courtyardTrader']){
  const t=change(load('roundTrip'),{dead:[dead]})
  t.engine.event('read')
  assert.equal(t.c.q.freight,'missed')
  assert(!t.can('weighedIn'))
}
const trap=build(life.rows.get('coldCut'),{roll:100})
assert(!trap.choose('coldCut').success&&!trap.s.tunnelTrapDisarmed)
trap.s.griggsPacified=true
const r=change(trap,{zone:'maintenanceTunnels',stats:{strength:9}})
assert(r.choose('carryDry')&&r.choose('reeds')&&r.s.tunnelTrapDisarmed&&!r.s.tunnelCacheLooted)
const guard=fixture({stats:{endurance:3,strength:8},skills:{firstAid:34}})
for(const k of ['narrowBars','cellHeat','breath','cot','underSheets'])assert(guard.choose(k),k)
assert(guard.s.joraFreed&&!guard.can('underSheets')&&!guard.can('surety'))
const watch=build(life.rows.get('windowSleep'))
watch.p.clockMin=2521
assert(!watch.can('windowSleep'))
watch.p.clockMin--
assert(watch.choose('windowSleep')&&!watch.can('winter'))
assert(watch.engine.journal().some(e=>e.done&&/Ione’s boy/.test(e.note)))
console.log('PASS six ways to weigh, four settlements, three deaths, failed spring, litter transfer, two-hour watch')
