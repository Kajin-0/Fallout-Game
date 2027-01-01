// Perk consumers on the existing roads. Do not alter the summons, map or troop types.
import test from 'node:test'
import assert from 'node:assert/strict'
import {geography,quote,inspect} from './frontier/roads.mjs'
import {docket,sync,DAY} from './frontier/almanac.mjs'
import {newRoad} from './frontier/records.mjs'
import {deal} from './frontier/deck.mjs'
import {preview,launchWalk,advance,checkSurvey} from './frontier/explore.mjs'
import {journey} from './frontier/bearing.mjs'

const routes=geography(),root={routes,encounters:[]}
for(const k of ['city','gecko','modoc','redding'])routes.sites[k].map=k
function party(perks=[],seed=2274){
  const state={clockMin:3*DAY+720,story:{act1Outcome:'reformist'},caps:100,perks}
  const road=newRoad(seed)
  docket(road,state)
  return {road,state}
}
function pay({road,state},minutes){
  advance(root,road,state,minutes,n=>{state.clockMin+=n;sync(road,state.clockMin)},24)
}
test('P15.07 Pathfinder applies to walking only and fixes the rate at departure',()=>{
  const sample=party()
  const freight=quote(routes,sample.road,sample.state,'gecko','freight')
  for(const [rank,leg,near] of [[0,1440,21],[1,1080,16],[2,720,11]]){
    const f=party(Array(rank).fill('pathfinder')),{road:r,state:s}=f
    assert.equal(quote(routes,r,s,'gecko').minutes,leg)
    assert.deepEqual(quote(routes,r,s,'gecko','freight'),freight)
    const goal=[702,260]
    assert.equal(preview(routes,r,s,goal).minutes,near)
    const t=launchWalk(routes,r,s,goal)
    assert.equal(t.minutes,near)
    pay(f,5)
    const copy=JSON.parse(JSON.stringify(f))
    inspect(copy.road,copy,routes)
    checkSurvey(copy,root)
    if(rank<2)copy.state.perks.push('pathfinder')
    assert.equal(journey(routes,copy.road.trip).minutes,near)
    pay(copy,near-5)
    assert.equal(copy.road.trip.done,near)
    assert.equal(copy.state.clockMin,3*DAY+720+near)
    if(rank){
      f.state.perks=[]
      assert.throws(()=>checkSurvey(f,root),/walking rate/)
    }
  }
})
test('P15.07 Scout reveals an extra ring only after a paid step',()=>{
  const areas=[]
  for(const perks of [[],['scout']]){
    const f=party(perks),r=f.road
    launchWalk(routes,r,f.state,[605,319])
    const fog=()=>r.survey.fog.replaceAll('0','').length
    const initial=fog()
    pay(f,1)
    areas.push([initial,fog()])
    checkSurvey(f,root)
  }
  assert.equal(areas[0][0],areas[1][0])
  assert.deepEqual(areas.map(a=>a[1]),[26,45])
})
test('P15.07 Explorer, Scout and Ranger bias the eligible draw, preserving risk and due time',()=>{
  const deck=['traveler','rats'].map(id=>({id,weight:5,kinds:['ruts']}))
  for(const [perks,seed,expected,due] of [
    [[],3,'traveler',176],[['scout'],3,'rats',176],[['ranger'],3,'rats',176],
    [[],5,'traveler',173],[['scout'],5,'rats',173],[['explorer'],5,'rats',173],
    [['scout','ranger'],5,'rats',173],
    // With the inclusive CE die, seed 5 now rolls 4. Seed 8 rolls 3.
    [[],8,'traveler',196],[['scout'],8,'traveler',196],[['explorer'],8,'rats',196],
    [['scout','ranger'],8,'rats',196]
  ]){
    const {state,road}=party(perks,seed)
    const t={kind:'ruts',id:1,from:'city',to:'wells',mode:'foot',minutes:400,risk:0}
    assert.deepEqual(deal(deck,t,road,state),[])
    const calls=deal(deck,{...t,risk:100},road,state)
    assert.equal(calls.length,1)
    assert.equal(calls[0].id,expected)
    assert.equal(calls[0].due,due)
  }
})
