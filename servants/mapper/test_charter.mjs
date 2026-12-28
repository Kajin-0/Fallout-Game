// Run with node test_charter.mjs KIT. Never use the development wire.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {compose} from './frontier/world.mjs'
import {settlements} from './frontier/districts/settlements.mjs'
import {extend} from './frontier/charter/index.mjs'
import {posts} from './frontier/charter/landings.mjs'
import {xy,chart} from './frontier/country.mjs'
import {journey,position,fourTowns} from './frontier/bearing.mjs'
import * as S from './frontier/explore.mjs'
import {docket,DAY} from './frontier/almanac.mjs'
import {quote} from './frontier/roads.mjs'
import {newRoad} from './frontier/records.mjs'

const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
const dry=X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg)
const prior=settlements(compose(dry,reg),reg)
const root=extend(structuredClone(prior),reg)
const plain=X.encode(root,reg)
const {audit}=await import('./test_register.mjs')
audit(root)
const {auditWord}=await import('./test_news.mjs')
auditWord(root)
const {auditMiles}=await import('./test_mileage.mjs')
auditMiles(root)
const decoded=X.decode(plain,reg)
assert.deepEqual(JSON.parse(plain),decoded)
// Restore the previous registered captions through the ordinary editor
// decoder. The actor still has the same conversation and death key.
{
  const lobby=p=>X.page(p,'escrow').actors.find(a=>a.id==='voss')
  const cooler=p=>X.page(p,'mortgage').objects.find(a=>a.action?.dialogue==='mortgage-pump')
  assert.equal(lobby(decoded).name,'Lenora Haskell')
  assert.equal(lobby(decoded).dialogue,'voss')
  assert.match(cooler(decoded).examine,/Haskell/)
  const old=JSON.parse(plain)
  lobby(old).name='Ina Voss'
  old.tokens['bank-wire']='Dated recall and fee slips'
  cooler(old).examine=old.dialogues['mortgage-pump'].nodes.start.text='Voss pays the coolant bill out of petty cash.'
  assert.deepEqual(X.decode(JSON.stringify(old),reg),decoded)
  lobby(old).name='Marjorie Haskell'
  assert.deepEqual(X.decode(JSON.stringify(old),reg),decoded)
  lobby(old).name='The bank manager'
  assert.equal(lobby(X.decode(JSON.stringify(old),reg)).name,'The bank manager')
  console.log('PASS Escrow labels in old projects upgrade without changing a custom name or any ID.')
}
const table=X.audit(decoded,reg)
assert.deepEqual(table.errors,[])
const {sites}=root.routes
assert.equal(S.signature(prior.routes),fourTowns)
assert.equal(S.signature(root.routes),S.hamletRoads)
const {auditSpurs,auditRings,auditEntrances,auditDepartures}=await import('./test_wayside.mjs')
auditSpurs(root,reg)
auditRings(root)
auditEntrances(root,reg)
auditDepartures(root,reg)
const {auditBackRooms,auditShelves,auditShops}=await import('./test_backrooms.mjs')
auditBackRooms(root,reg)
auditShelves(root)
auditShops(root,reg)
const {auditTrade,auditReturns,auditDeals}=await import('./test_carry.mjs')
auditTrade(root)
auditDeals(root)
auditReturns(root)
const {auditHands}=await import('./test_handwork.mjs')
auditHands(root,reg)
const {auditCounters}=await import('./test_counters.mjs')
auditCounters(root,reg)
const {auditLook}=await import('./test_looks.mjs')
auditLook(root,reg)
const {auditShifts}=await import('./test_followthrough.mjs')
auditShifts(root)
const postIds=Object.keys(posts)
for(const k of postIds){
  const m=X.page(decoded,posts[k])
  assert.equal(m.site,k)
  assert.equal(sites[k].map,m.id)
  assert.equal(!!S.discoverable(sites[k]),k!=='vault')
  assert(m.objects.some(o=>o.examine||o.action))
  assert(chart(root.routes).at(xy(sites[k])).rate)
}
assert.deepEqual(prior.routes.links.map(({via,...edge})=>edge),root.routes.links.map(({via,...edge})=>edge))
for(const p of prior.maps){
  const m=X.page(root,p.id)
  assert.deepEqual(m.spawn,p.spawn)
  for(const e of p.exits)assert(m.exits.some(q=>q.id===e.id&&e.to===q.to))
  for(const o of p.objects)assert(m.objects.some(q=>q.id===o.id&&q.x===o.x&&q.y===o.y))
}
assert.deepEqual(X.page(root,'bh-gate').actors,[])
console.log('PASS',prior.maps.length,'saved addresses,',postIds.length,'regional landings, disconnected pockets or warnings',table.warnings.length,'project bytes',Buffer.byteLength(plain))

function claim(seed){
  const state={story:{act1Outcome:'gate'},caps:0,clockMin:1640+seed}
  const road=newRoad(seed)
  docket(road,state)
  return {state,road}
}
const legs=[['den','klamath',2],['den','redding',2],['modoc','den',1.5],['redding','reno',2.5],
  ['reno','city',3],['reno','hills',2],['reno','vault',1.5],['reno','depot',1.5],['redding','navarro',2.5]]
for(const [a,b,days] of legs){
  for(const [i,j] of [[a,b],[b,a]]){
    const {state:s,road:r}=claim(826)
    r.at=i
    for(const mode of ['foot','freight'])assert.equal(quote(root.routes,r,s,j,mode).minutes,days*DAY)
    const q=xy(sites[j])
    delete r.known[j] // include reverse travel to otherwise familiar stops
    assert.throws(()=>S.launchWalk(root.routes,r,s,q,j),/Unknown destination/)
    r.known[j]=true
    const t=S.launchWalk(root.routes,r,s,q,j)
    assert(journey(root.routes,t).points.length>=2)
    S.checkSurvey({state:s,road:r},decoded)
  }
}
console.log('PASS',legs.length*2,'two-way grades, published clocks, incomplete knowledge and access by known post')

// Migrate walks which actually traverse future grades. A cache keyed to
// the new endpoints used to reprice the old leg when restored mid-walk.
let changed=0
for(let i=0;i<54;i++){
  const {state,road}=claim(17+37*i)
  const [a,b]=legs[i%legs.length]
  const dest=i%2?a:b
  const start=['city','redding','modoc'].filter(k=>k!==dest)[Math.floor(i/9)%2]
  const at=r=>{r.at=start;r.known[start]=true;r.visits[start]=1}
  at(road)
  const q=xy(sites[dest])
  const walk=S.launchWalk(prior.routes,road,state,q)
  const n=Math.floor(walk.minutes*(5+i*1.6)/100)
  walk.done=road.survey.walked=n;state.clockMin+=n
  const before=position(prior.routes,road)
  const restored=JSON.parse(JSON.stringify(road))
  S.adoptSurvey(restored,root)
  S.checkSurvey({state,road:restored},root)
  assert.deepEqual(position(root.routes,restored),before)
  assert.deepEqual(restored.trip,{...walk,walk:{...walk.walk,pricedOn:fourTowns}})
  assert.deepEqual(restored.known,road.known)
  const fresh=claim(17+37*i)
  at(fresh.road)
  if(S.launchWalk(root.routes,fresh.road,fresh.state,q).minutes!==walk.minutes)changed++
  const bad=structuredClone(restored)
  bad.trip.minutes++
  assert.throws(()=>S.checkSurvey({state,road:bad},root))
}
assert(changed>0)
console.log('PASS 54 mid-walk transfers and 54 corrupt quotes refused.',changed,'paths had a different fresh quote.')
