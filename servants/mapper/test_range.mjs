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
  for(const c of slots){
    assert(scene.cells.includes(c),m.id)
    for(const e of ends)assert(W.route(e,c)?.length>=3,m.id)
  }
  assert(W.route(...ends,{occupied:new Set(slots)}),m.id)
}
const s={story:{act1Outcome:'scandal'},clockMin:510,caps:1500}
const r=newRoad(227403)
docket(r,s)
const app={root,active:{road:r},live:{state:s,skill:()=>65}}
const trips=tripController(app)
for(const c of root.encounters)if(c.id!=='courier')r.events['passed-'+c.id]=true
r.events.rider=true
const ui={}
global.document={getElementById:id=>ui[id]??={}}
let stops=0,summons=0,prior
for(let i=0;i<160;i++){
  const t=book(root.routes,r,s,r.at==='city'?'gecko':'city','foot',trips.deal)
  const tick=n=>s.clockMin+=n
  assert.deepEqual(t.calls,JSON.parse(JSON.stringify(t.calls)))
  assert(t.calls.filter(c=>!c.reason).length<=1)
  while(t.done<t.minutes){
    advance(r,s,t.minutes-t.done,tick)
    const call=currentCall(r)
    if(!call)break
    const card=roadCard(root,call)
    assert(card&&call.bypass)
    inspectStops(root,{road:r})
    if(call.reason){assert.equal(card.id,'courier');assert.equal(t.calls[0],call);summons++}
    else{
      assert.notEqual(call.family,prior)
      prior=call.family
      assert(!roadCard(root,{...call,stamp:'broken'}))
      assert.equal(call.stamp,r.seed+'/leg/'+t.id)
      stops++
    }
    trips.actions(call,fn=>fn())
    document.getElementById('passStop').onclick()
    assert.equal(call.state,'past')
  }
  assert.equal(s.clockMin,t.arrival)
  land(r,s.clockMin,t.to,t.to)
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
console.log({variants:variants.length,summons,stops,ledger:JSON.stringify(r).length})
