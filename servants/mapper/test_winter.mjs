// Run without a kit. All dates refer to the actual docket time.
import assert from 'node:assert/strict'
import {DAY,docket,sync,checkCalendar} from './frontier/almanac.mjs'
import {winter,recordShift,supplyLines,balance} from './frontier/winter.mjs'

const filed=4861
const at=d=>filed+d*DAY
function caseOf(seed,when=15,freight='none',lights=false,paid=20){
  const r={events:{},history:[],known:{},visits:{}}
  const t={act1Outcome:'gate',modoc_seed_corn:seed,modoc_freight:freight,gecko_grow_rooms:lights}
  docket(r,{clockMin:filed,story:t})
  if(balance(t).booked)r.events.trial=at(when)
  recordShift(r,t,at(paid))
  return {r,t,tick(day){
    const clockMin=at(day)
    sync(r,clockMin)
    checkCalendar(r,{clockMin,story:t})
    return winter(r,t,clockMin)
  }}
}
for(const [key,cargo,hectares,days] of [['split',20,900,69],['send',40,0,78],['taken',0,0,60],['keep',0,1800,60]]){
  const sample=caseOf(key)
  const before=sample.tick(24)
  assert.equal(before.gross,0)
  assert.equal(before.projected,days)
  assert.equal(before.sowing,hectares)
  assert.equal(sample.tick(25).gross,cargo?2:0)
  assert.equal(sample.tick(99).gross,cargo?2:0)
  assert.equal(sample.tick(100).gross,Math.min(20,cargo))
  const final=sample.tick(170)
  assert.equal(final.gross,cargo)
  assert.equal(final.net,cargo*.9)
  assert.equal(final.missed,90-days)
  assert.equal(final.gross,final.committed)
  assert.equal(final.inTime,cargo>0)
}
const seized=caseOf('send')
seized.t.modoc_forced=true
delete seized.r.events.trial
assert.equal(seized.tick(145).committed,0)
assert.equal(seized.tick(150).missed,10)
assert.equal(caseOf('split',15,'trappers').tick(170).gross,20)
console.log('PASS two bin sizes, refusal, loss, seizure and unsigned northern freight')

const early=caseOf('split',15,'cass',true)
assert.equal(early.tick(25).gross,2)
assert.equal(early.tick(100).gross,20)
assert.equal(early.tick(110).gross,40)
assert.equal(early.tick(164).mature,3)
assert.equal(early.tick(165).mature,4)
const full=early.tick(170)
assert.equal(full.projected,79)
assert.equal(full.short,11)
assert.equal(full.net,36)
assert.equal(full.missed,11)
assert.equal(full.sowing,900)
assert.equal(caseOf('send',70).tick(80).inTime,false)
console.log('PASS $1500 replaces 9 days without consuming seed. No credit for Klamath or counting a trial twice.')

const late=caseOf('split',139)
assert(late.tick(142).empty)
assert.equal(late.tick(148).missed,8)
assert.equal(late.tick(149).gross,20)
assert.equal(late.tick(149).empty,false)
assert.equal(late.tick(151).missed,9)
assert(late.tick(159).empty)
late.t.modoc_freight='cass'
recordShift(late.r,late.t,at(160))
assert.equal(late.tick(171).late,10)
assert.equal(late.tick(171).missed,21)
assert.equal(late.tick(171).gross,40)
assert(supplyLines(late.r,late.t,at(171)).some(x=>x.includes('20 t scheduled to arrive too late')))
console.log('PASS fire goes cold, restarts, shuts again. Nothing erases yesterday’s shortfall.')

const stop=caseOf('keep',15,'none',true)
assert.equal(stop.tick(115).mature,1)
stop.t.gecko_grow_rooms=false
recordShift(stop.r,stop.t,at(115))
assert.equal(stop.tick(116).lots,1)
stop.t.gecko_grow_rooms=true
recordShift(stop.r,stop.t,at(129))
assert.equal(stop.tick(165).mature,2)
assert.equal(stop.tick(170).missed,29.5)
const tamper=caseOf('split')
for(const [k,d] of [['cured',1],['cured',-1],['cured',16],['growSince',at(94)],['bondedAt',at(20)]]){
  tamper.r.events[k]=d
  assert.throws(()=>tamper.tick(22))
  delete tamper.r.events[k]
}
console.log('PASS power lost between cuts, rescue of last bed, cured crates retained and invalid records rejected')
let n=0
for(const day of [3,59,69,70,82,90,99,129,130,145,185])for(const delay of [0,4,11,29,53,64]){
  const c=caseOf('split',day,'cass',true,day+delay)
  const b=c.tick(275)
  assert.equal(b.trips.length,20)
  for(const truck of new Set(b.trips.map(m=>m.truck))){
    const rows=b.trips.filter(m=>m.truck===truck)
    assert(truck<10&&rows.length<=4)
    for(const [i,row] of rows.entries()){
      assert(row.due-row.at===10*DAY&&row.at>=(i?rows[i-1].due:at(day)))
      if(row.source==='valley')assert(row.at>=at(day+delay))
    }
  }
  assert.equal(b.missed,b.short)
  assert.deepEqual(winter(structuredClone(c.r),c.t,at(275)),b)
  n++
}
console.log('PASS',n,'calendar and backhaul combinations. No truck in two places. Whole trip and restored save agree.')
