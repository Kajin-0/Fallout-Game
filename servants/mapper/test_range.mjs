import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import * as W from './world.mjs'
import {newRoad} from './frontier/records.mjs'
import {book,advance,currentCall,land} from './frontier/roads.mjs'
import {docket} from './frontier/almanac.mjs'
import {deal} from './frontier/deck.mjs'
import {families,registerTraffic,terrainFor,roadCard,retireRange} from './frontier/range.mjs'
import {tripController,inspectStops} from './frontier/stops.mjs'
const dir=process.argv[2]
const root=JSON.parse(readFileSync(dir+'/'+readdirSync(dir).find(f=>/^charter-.*json$/.test(f))))
const reg=W.prototypes(JSON.parse(readFileSync(dir+'/catalog.json')))
registerTraffic(root.routes)
const variants=families.flatMap(f=>f.variants)
for(const a of variants){
  const m=terrainFor(a.map,reg)
  W.validate(m,reg)
  const scene=W.compile(m,reg),ends=m.trailEnds.map(p=>scene.at(W.hex(m,...p)))
  const slots=m.actors.map(p=>scene.at(p))
  assert.equal(new Set(slots).size,m.actors.length)
  for(const actor of m.actors.filter(a=>a.ai==='hostile'))for(const end of ends){
    const gap=Math.hypot(end.x-actor.x,(end.y-actor.y)*1.32)/84
    assert(gap>actor.reach||scene.trace(actor,end,'sight')&&scene.trace(end,actor,'sight'),actor.id)
  }
  for(const c of slots){
    assert(scene.cells.includes(c),m.id)
    for(const e of ends)assert(W.route(e,c)?.length>=3,m.id)
  }
  assert(W.route(...ends,{occupied:new Set(slots)}),m.id)
}
const s={story:{act1Outcome:'scandal'},clockMin:510,caps:1500}
const r=newRoad(227403)
docket(r,s)
// Exercise acceptance/automatic entry with an isolated marker, then use
// the same edge retirement as the real game. Geometry is checked above.
const marker={},app={root,active:{road:r},live:{state:s,skill:()=>65,player:{cell:marker},
  engaged:()=>false,spot:n=>s.xp=(s.xp||0)+n},free:()=>true,flash:()=>{}}
const trips=tripController(app,async id=>{
  app.field={map:{id},zone:{exits:[{trail:true,tiles:[marker]}]},visit:{flags:{}}}
})
for(const c of root.encounters)if(c.id!=='courier')r.events['passed-'+c.id]=true
r.events.rider=true
const ui={}
global.document={getElementById:id=>ui[id]??={}}
let stops=0,summons=0,prior,quiet=0,longest=0
const sizes=[],stamps=new Set()
for(let i=0;i<160;i++){
  const t=book(root.routes,r,s,r.at==='city'?'gecko':'city','foot',trips.deal)
  const tick=n=>s.clockMin+=n
  if(t.calls.some(c=>!c.reason))quiet=0
  else longest=Math.max(longest,++quiet)
  assert.deepEqual(t.calls,JSON.parse(JSON.stringify(t.calls)))
  assert(t.calls.filter(c=>!c.reason&&!c.family).length<=1)
  while(t.done<t.minutes){
    advance(r,s,t.minutes-t.done,tick)
    const call=currentCall(r)
    if(!call)break
    const card=roadCard(root,call)
    assert(card)
    assert.equal(call.bypass,!call.reason&&call.detection.roll<65)
    trips.contact(call)
    inspectStops(root,{road:r})
    if(call.reason){assert.equal(card.id,'courier');assert.equal(t.calls[0],call);summons++}
    else{
      assert.notEqual(call.family,prior)
      prior=call.family
      assert(!roadCard(root,{...call,stamp:'broken'}))
      assert.equal(call.stamp.split('/').slice(0,3).join('/'),r.seed+'/leg/'+t.id)
      assert(!stamps.has(call.stamp))
      stamps.add(call.stamp)
      stops++
    }
    if(call.bypass){
      trips.actions(call,fn=>fn())
      document.getElementById('passStop').onclick()
    }else{
      assert.throws(()=>trips.leaveEdge(call))
      if(!root.maps.some(m=>m.id===card.map))root.maps.push(terrainFor(card.map,reg))
      await trips.enterCall(call)
      assert(trips.atRoadEdge(call,app.field.zone.exits[0]))
      trips.leaveEdge(call)
    }
    assert.throws(()=>trips.leaveEdge(call))
    assert.equal(call.state,'past')
  }
  assert.equal(s.clockMin,t.arrival)
  land(r,s.clockMin,t.to,t.to)
  sizes.push(JSON.stringify(r).length)
}
assert.equal(summons,1);assert(stops>50)
assert(!Object.keys(r.events).some(k=>k.startsWith('passed-range-')))
assert(r.history.length<=100)
const a=variants[0],who=a.id+'-0',zone='mapper-'+a.map
const v={regions:{[a.map]:{},yard:{}},deaths:{[who]:true},seen:{[who]:1}}
const state={npcCombat:{[zone+':'+who]:{},other:{}},drops:[{zoneId:zone}],traps:[]}
retireRange(v,state,a.map);assert(v.deaths[who])
retireRange(v,state,'yard')
assert.deepEqual([v,state.npcCombat,state.drops],[{regions:{yard:{}},deaths:{},seen:{}},{other:{}},[]])
assert.equal(stamps.size,stops)
console.log({variants:variants.length,summons,stops,longest,ledger:[sizes[0],sizes[99],sizes[159]],maxLedger:Math.max(...sizes)})

// Halt a real ticket just before contact. Approach from free bearings,
// including tiny changes of heading. Neither elapsed minutes nor the
// frozen call are reset by the diversion.
const E=await import('./frontier/explore.mjs')
const S={story:{act1Outcome:'scandal'},clockMin:510,caps:100}
const R=newRoad(227403)
docket(R,S)
const issued=E.ticket(root.routes,R,S,'gecko','foot',trips.deal)
const frozen=structuredClone(issued.calls[0])
assert.equal(frozen.family,'convoy')
const tick=n=>{S.clockMin+=n}
E.advance(root,R,S,frozen.due-9,tick,65)
E.halt(root.routes,R)
assert.equal(R.survey.hooks[0].id,frozen.id)
const goal=[root.routes.sites.gecko.x,root.routes.sites.gecko.y]
for(let i=0;i<9;i++){
  E.launchWalk(root.routes,R,S,goal,'gecko')
  E.advance(root,R,S,1,tick,65)
  if(i<8)assert(!currentCall(R))
}
const reached=currentCall(R)
assert.deepEqual(reached,{...frozen,state:'warned',due:1})
assert.equal(S.clockMin,510+frozen.due)
assert(!R.survey.hooks.length)
reached.state='past'
E.advance(root,R,S,R.trip.minutes,tick,65)
assert(!currentCall(R))
console.log('PASS interrupted ticket and eight course changes preserved the first stamp')

// Fresh, undiscovered and depleted travelers share the same ticket and
// status rules. Distinguish the paid Scout service from skill and Sneak.
for(const out of [15,70])for(const scout of [false,true])for(const sneak of [false,true]){
  let offers=0
  for(let i=0;i<120;i++){
    const road=newRoad(227400+i),state={story:{act1Outcome:'scandal'},sneak,caps:50,clockMin:510}
    docket(road,state)
    if(scout)road.events.scout=true
    const t=book(root.routes,road,state,'gecko','foot',(a,b,c)=>deal(root.encounters,a,b,c,out,true))
    assert.equal(t.risk,scout?43:58)
    assert(!road.events.scout)
    for(const c of t.calls)assert.equal(c.bypass,c.detection.roll<out)
    if(t.calls.length)offers++
    const old=JSON.parse(JSON.stringify(t))
    inspectStops(root,{road})
    assert.deepEqual(t,old)
  }
  assert(offers>0&&offers<120)
}
console.log('PASS Scout, Outdoorsman, Sneak and quiet legs')
