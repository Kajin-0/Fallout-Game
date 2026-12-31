// Run each directed main road on foot and by truck in the early game and
// again with pressure on the clock. Keep the real interruptions, watch calls,
// calendar and survey. The stop is abstracted to its travel cost only.
import assert from 'node:assert/strict'
import {newRoad} from './frontier/records.mjs'
import {DAY,sync,calendar,outage,docket,checkCalendar} from './frontier/almanac.mjs'
import {quote,inspect,currentCall} from './frontier/roads.mjs'
import {position} from './frontier/bearing.mjs'
import {xy} from './frontier/country.mjs'
import {roadCard,registerTraffic,enabled} from './frontier/range.mjs'
import {deal} from './frontier/deck.mjs'
import * as S from './frontier/explore.mjs'

export function auditMiles(root){
  const {routes}=root
  if(enabled(root))registerTraffic(routes)
  const paths=new Set(),meetings=new Set()
  let calls=0,late=0,earned=0,paid=0
  function checks(f){
    inspect(f.road,f,routes)
    S.checkSurvey(f,root)
    return f
  }
  function run(seed,increments,from,to,freight,close){
    const persona=['reformist','outlaw','scandal','bell','gate','ncr'][seed%6]
    let f={road:newRoad(seed),state:{story:{act1Outcome:persona},caps:300,clockMin:4536+seed%900}}
    const {road:r,state:s}=f,goal=xy(routes.sites[to])
    const skill=[54,16,72,35][seed%4]
    docket(r,s)
    assert.equal(r.base,persona==='scandal'?55:60)
    const previous=r.visits[to]||0
    r.visits[from]=1
    r.known[from]=r.known[to]=true
    r.at=from
    if(close){
      r.events.artie=r.events.cass=r.events.sneed=true
      for(const k of ['uplink','den','gecko','klamath'].slice(0,seed%5)){
        outage(r,s.clockMin,k)
        assert.equal(outage(r,s.clockMin,k),0)
      }
      assert(r.deadline<=r.base+12)
      s.clockMin+=r.deadline*DAY-1-seed%352
    }else s.clockMin+=seed%3471
    sync(r,s.clockMin)
    const start=s.clockMin,due=r.filed+r.deadline*DAY
    const q=freight?quote(routes,r,s,to,'freight'):S.preview(routes,r,s,goal,to)
    const fare=q.fare||0
    if(freight)S.ticket(routes,r,s,to,'freight',(a,b,c)=>deal(root.encounters,a,b,c,skill,enabled(root)))
    else S.launchWalk(routes,r,s,goal,to)
    const events=[]
    let slices=0,extra=0
    checks(f)
    while(f.road.trip.done<f.road.trip.minutes||currentCall(f.road)){
      assert(++slices<700)
      const {road,state}=f
      const stop=currentCall(road)
      const tick=n=>{state.clockMin+=n;sync(road,state.clockMin)}
      if(stop){
        // A recurring family may use the same layout on a later watch.
        // Only the occurrence can be paid and retired once.
        if(!stop.family)assert(!events.some(([id])=>id===stop.id))
        const card=roadCard(root,stop)
        assert.equal(card?.id,stop.id)
        if(stop.family){
          assert.equal(card.family,stop.family)
          assert(!stop.reason&&!events.some(e=>e[4]===stop.stamp))
          const last=events.findLast(e=>e[4])
          if(last)assert(stop.due-last[1]>=840)
          assert(stop.stamp.startsWith(road.seed+'/'))
        }else assert(root.encounters.some(e=>e.id===stop.id))
        events.push([stop.id,stop.due,stop.bypass,stop.east,stop.stamp])
        // Waiting for the encounter response must not spend road minutes.
        S.advance(root,road,state,10,()=>assert.fail('Moved before resolving a stop'),skill)
        const fee=stop.bypass?0:30
        tick(fee);extra+=fee
        if(stop.family){
          road.events.rangeLast=stop.family
          road.events.rangeMile=road.survey.walked
        }else road.events['passed-'+stop.id]=true
        stop.state='past'
      }else S.advance(root,road,state,increments?31+(slices*seed)%471:16000,tick,skill)
      if(increments)f=checks(JSON.parse(JSON.stringify(f)))
      assert.equal(f.state.clockMin,start+f.road.trip.done+extra)
      assert.equal(f.state.caps,300-fare)
      assert.equal(!!f.road.events.dispatch,f.state.clockMin>=due)
      if(f.road.events.dispatch)assert.equal(f.road.events.first,due)
    }
    const after=f.state.clockMin
    assert.equal(after,q.arrival+extra)
    assert.equal(S.arrive(routes,f.road,after),to)
    checks(f)
    assert.deepEqual(position(routes,f.road),goal)
    assert.equal(calendar(f.road,after).late,Math.max(0,after-due))
    assert.equal(f.road.visits[to],previous+1)
    checkCalendar(f.road,f.state)
    return {f,events,fare,cut:!!q.pass}
  }
  for(const leg of routes.links)for(const [a,b] of [[leg.a,leg.b],[leg.b,leg.a]]){
    if(!routes.sites[a].map||!routes.sites[b].map)continue
    for(const close of [false,true])for(const freight of [true,false]){
      const seed=997+paths.size*113
      const plain=run(seed,false,a,b,freight,close)
      const reloaded=run(seed,true,a,b,freight,close)
      const key=[a,b,close,freight].join('/')
      assert.deepEqual(reloaded,plain,key)
      paths.add(key);paid+=plain.fare
      calls+=plain.events.length
      for(const [id]of plain.events)meetings.add(id)
      if(plain.f.road.events.dispatch)late++
      if(plain.cut)earned++
    }
  }
  assert(paths.size>=100&&late>40&&paid>0&&earned>15&&meetings.size>=12)
  console.log('PASS uninterrupted vs reload on the original clock',
    {journeys:paths.size,late,calls,distinct:meetings.size,freight:paid,discounts:earned})
}
