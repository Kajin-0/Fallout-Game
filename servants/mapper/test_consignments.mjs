// II, Winter on the board. Compare the same freight whichever town
// signed first. A sealed load is part of the truck manifest.
import assert from 'node:assert/strict'
import {DAY,sync,docket,checkCalendar} from './frontier/almanac.mjs'
import {winter,winterNeed,dailyRation,ordinaryKcal,recordShift,roomPower} from './frontier/winter.mjs'
assert.equal(winterNeed,540e6)
assert.equal(dailyRation*90,486e6)
assert.equal(ordinaryKcal,360e6)
assert.deepEqual(roomPower,{bus:600,delivered:510,peak:460,day:7840})
assert.equal(roomPower.day*90,705600)
assert.equal(roomPower.delivered*24,12240)
const stamp=d=>4851+d*DAY
function contracts(type,first,bridge,divert=false,power=true,splitDay=30){
  const t={act1Outcome:'reformist',gecko_grow_rooms:power,modoc_freight:'none'}
  const r={events:{},history:[],known:{},visits:{}}
  const e=r.events
  const time=d=>({clockMin:stamp(d),story:t})
  const tick=d=>{sync(r,stamp(d));recordShift(r,t,stamp(d));checkCalendar(r,time(d));return winter(r,t,stamp(d))}
  docket(r,time(0))
  for(const d of [10,20]){
    if((d===10)===first)t.klamath_grain_recovered=true
    else{
      t.modoc_seed_corn=type
      if(type!=='keep'){
        e.cornAt=stamp(d)
        e.trial??=e.cornAt
      }
    }
    tick(d)
  }
  t.modoc_freight=bridge;t.klamath_spring_diverted=divert
  tick(splitDay)
  return {t,r,tick}
}

let count=0
for(const [type,bridge,divert,food,ha] of [['keep','none',false,63,1800],['split','none',false,72,900],
  ['split','trappers',false,72,900],['split','trappers',true,81,900],['split','cass',false,81,900],['send','none',false,81,0]]){
  for(const first of [true,false]){
    const {r,tick}=contracts(type,first,bridge,divert)
    const b=tick(60)
    assert.equal(r.events.trial,stamp(first||type!=='keep'?10:20))
    assert.equal(!!r.events.northTrial,first||type==='keep')
    assert.equal(b.gross,2)
    assert.equal(b.net,r.events.northTrial?1.6:1.8)
    assert(b.inTime)
    assert.equal(b.projected,food)
    assert.equal(b.kcal,food*6e6)
    assert.equal(b.deficit,(90-food)*6e6)
    assert.equal(b.viable,food===81)
    assert.equal(b.sowing,ha)
    const end=tick(170)
    assert.equal(end.missed,90-food)
    assert.equal(end.committed,end.gross)
    assert.equal(end.net,(food-61)*2)
    assert.equal(end.springCarried,divert?0:18)
    assert.equal(end.gross,27.5+b.booked+b.replacement)
    assert(end.gross<=67.5)
    for(const trip of b.trips){
      assert(trip.turn<=4&&trip.truck<10&&trip.gross<=2)
      assert(trip.at>=(trip.source==='klamath'?r.events.northAt:r.events.cornAt))
      assert(trip.due<=stamp(130))
      if(trip.turn>1)assert(trip.at>=b.trips.find(q=>q.truck===trip.truck&&q.turn===trip.turn-1).due)
    }
    count++
  }
}
assert.throws(()=>contracts('split',true,'cass',true),/Conflicting/)
assert.throws(()=>contracts('send',true,'trappers',true),/Conflicting/)
assert(!contracts('send',true,'none',false,false).tick(62).viable)
assert(!contracts('split',false,'trappers',true,true,129).tick(170).viable)
console.log('PASS',count,'consignment orders, 4 denial or interruption cases, up to 67.5 tonnes and 486 million kcal')
