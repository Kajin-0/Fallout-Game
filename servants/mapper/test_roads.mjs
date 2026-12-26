import test from 'node:test'
import assert from 'node:assert/strict'
import {newRoad} from './frontier/records.mjs'
import {advance,book,currentCall,geography,inspect,land,links,passes,quote,status,timeFor,validateRoutes} from './frontier/roads.mjs'
import {calendar,checkCalendar,commitWork,DAY,docket,endLien,outage,sync} from './frontier/almanac.mjs'
const routes=geography()
routes.sites.city.map='scales'
function fresh(act1Outcome='gate',clockMin=4391){
  const s={story:{act1Outcome,day:3},clockMin,caps:450}
  const r=newRoad(227404)
  docket(r,s)
  const add=n=>{s.clockMin+=n;sync(r,s.clockMin)}
  return {r,s,add,now:()=>s.clockMin,day:()=>calendar(r,s.clockMin).day}
}
test('Original bidirectional graph and both timings on three reference routes',()=>{
  const maps=[{id:'yard'},{id:'scales'}]
  validateRoutes({format:'servants.project',routes,maps})
  const alias={C:'city',G:'gecko',M:'modoc',D:'den',K:'klamath',R:'redding',N:'reno',V:'vault',S:'depot',H:'hills',A:'navarro'}
  for(const [path,days,fast] of [['CGCMRNVNC',14,8.05],['CGCMDKDRNVNC',19.5,11.625],
    ['CGCMDKDRARNSNVNHC',28.5,16.625],['CGCMDKDRMRARNSNVNHC',32.5,19.225]]){
    let walk=0,earned=0
    const p={sneed:true}
    for(let i=1;i<path.length;i++){
      const [from,to]=[...path.slice(i-1,i+1)].map(x=>alias[x])
      const e=links(routes,from).find(x=>x.b===to)
      if(from==='modoc')p.artie=true
      if(from==='redding')p.cass=true
      walk+=e.minutes
      earned+=timeFor(e,p)
      assert.equal(timeFor(links(routes,to).find(l=>l.b===from),p),timeFor(e,p))
    }
    assert.equal(walk,Math.round(days*DAY),path)
    assert.equal(earned,Math.round(fast*DAY),path)
  }
  const {r,s}=fresh('scandal')
  assert.equal(quote(routes,r,s,'modoc').minutes,DAY*1.5)
  const a=quote(routes,r,s,'wells').minutes
  r.at='wells'
  assert.equal(quote(routes,r,s,'modoc').minutes+a,DAY*1.75)
})
test('Claims start once on the wire. Only scandal accelerates probate.',()=>{
  for(const [outcome,due] of [['scandal',55],['outlaw',60],['indentured',60],['mainframe',60]]){
    const {r,s,day,add,now}=fresh(outcome,8116)
    assert.equal(day(),1)
    add(DAY-1);assert.equal(day(),1);add(1);assert.equal(day(),2)
    assert.equal(docket(r,s),false)
    assert.equal(calendar(r,now()).due,8116+due*DAY)
    assert.equal(s.story.day,3)
    add((due-1)*DAY)
    assert(r.events.dispatch&&r.events.bid&&r.events.gate&&r.events.vents&&r.events.rations&&r.events.survey)
    assert.equal(r.sweeps.stacks.state,'launched')
    assert.equal(outage(r,now(),'den'),0)
    assert.equal(calendar(r,now()).relays,3)
    checkCalendar(r,s)
  }
})
test('All 24 blackout orders cap at twelve days. A late cut only kills a relay.',()=>{
  const orders=a=>a.length?a.flatMap(x=>orders(a.filter(k=>k!==x)).map(t=>[x,...t])):[[]]
  for(const order of orders(['den','uplink','klamath','gecko'])){
    const {r,s,now,add}=fresh('scandal')
    for(const key of order){
      add(DAY)
      assert(outage(r,now(),key)>0)
      assert.equal(outage(r,now(),key),0)
    }
    assert.equal(r.deadline,67)
    assert.equal(calendar(r,now()).relays,0)
    add(53*DAY)
    assert(r.events.bid&&!r.events.dispatch)
    checkCalendar(r,s)
  }
  const {r,s,now,add}=fresh()
  add(56*DAY)
  assert.equal(commitWork(r,now(),'gecko',add),4*DAY)
  assert.equal(commitWork(r,now(),'gecko',add),0)
  assert.equal(outage(r,now(),'gecko'),0)
  assert(r.events.dispatch)
  checkCalendar(r,s)
})
test('Release respects standing orders, late liens and occupied blocks. One burn per block.',()=>{
  for(const late of [true,false]){
    const {r,now,add,s}=fresh()
    r.visits.modoc=1
    r.orders.stacks='defended'
    if(!late)endLien(r,now())
    add(60*DAY)
    assert.equal(Object.keys(r.sweeps).length,late?1:2)
    if(late){add(DAY/4);endLien(r,now())}
    assert.equal(Object.keys(r.sweeps).length,2)
    add(5*DAY)
    assert.deepEqual(Object.values(r.sweeps).map(q=>q.state),['defended','lost','evacuated','lost','evacuated'])
    const before=structuredClone(r)
    add(30*DAY)
    assert.deepEqual(before,r)
    checkCalendar(r,s)
  }
})
test('Heat, manifold, night, earned passes and caravan seats change prices or odds',()=>{
  const {r,s,add}=fresh('gate',360)
  assert.equal(status(s,r),'Wanted')
  assert.equal(quote(routes,r,s,'gecko').minutes,720)
  s.story.chiefServant=true
  assert.equal(passes(s,r).sneed,false)
  s.story.act1Outcome='charter'
  assert.equal(status(s,r),'Marked Dead')
  const day=quote(routes,r,s,'modoc')
  add(800)
  assert(quote(routes,r,s,'modoc').risk>day.risk)
  r.events.artie=true
  assert.equal(quote(routes,r,s,'modoc').minutes,1404)
  assert(quote(routes,r,s,'modoc','freight').risk<day.risk)
  s.story.vcWantedMurder=true
  assert.equal(status(s,r),'Wanted')
})
test('Mid-trip restart preserves exact fractional journey, fare, deck and threshold delivery',()=>{
  const {r,s,add}=fresh()
  add(30*DAY-200)
  assert.throws(()=>book(routes,r,s,'wells','foot'))
  r.known.wells=true
  s.caps=0
  assert.throws(()=>book(routes,r,s,'wells','freight'))
  s.caps=10
  const trip=book(routes,r,s,'wells','freight',()=>[{id:'wheel',due:210,state:'ahead'}])
  const left=s.caps
  assert.throws(()=>book(routes,r,s,'wells','freight'))
  assert.equal(advance(r,s,900,add),210)
  assert(r.events.survey)
  const again=JSON.parse(JSON.stringify(r))
  inspect(again,{state:s},routes)
  assert.equal(advance(again,s,80,add),0)
  currentCall(again).state='past'
  assert.equal(advance(again,s,900,t=>s.clockMin+=t),690)
  land(again,s.clockMin,'wells','Dry Wells')
  assert.equal(s.caps,left)
  assert.equal(s.clockMin-trip.began,900)
  inspect(again,{state:s},routes)
})
