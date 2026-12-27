import test from 'node:test'
import assert from 'node:assert/strict'
import {geography,terrain,inspect,currentCall,book} from './frontier/roads.mjs'
import {docket,sync,DAY} from './frontier/almanac.mjs'
import {newRoad} from './frontier/records.mjs'
import {mix} from './frontier/author.mjs'
import {chart,trace,point,center,checkCountry,xy} from './frontier/country.mjs'
import {course,locate,position,journey,obstacle} from './frontier/bearing.mjs'
import * as M from './frontier/explore.mjs'

const routes=geography()
for(const k of ['city','gecko','modoc','redding'])routes.sites[k].map=k
const table=checkCountry(routes,terrain)
const origin=xy(routes.sites.city)
const root={routes,encounters:[]}
const ready=table.cells.map((cell,i)=>cell.rate&&center(i)).filter(p=>p&&point(p))
const fixture=(seed=2274,outcome='reformist')=>{
  const state={clockMin:3*DAY+240,story:{act1Outcome:outcome},caps:100}
  const road=newRoad(seed)
  docket(road,state)
  return {state,road}
}
function move(f,n,world=root){
  const {state:s,road:r}=f
  return M.advance(world,r,s,n,t=>{s.clockMin+=t;sync(r,s.clockMin)},24)
}
function restore(f,world=root){
  const v=JSON.parse(JSON.stringify(f))
  inspect(v.road,v,world.routes)
  M.checkSurvey(v,world)
  return v
}
test('Every open square can be approached from the gate without grazing a cliff or walking water',()=>{
  let longest=0
  for(const p of ready){
    const plan=course(routes,origin,p,4000)
    assert(plan,p+' isolated')
    for(let j=1;j<plan.points.length;j++)assert(trace(table.cells,plan.points[j-1],plan.points[j]),p)
    assert.deepEqual(locate(plan,plan.minutes),p)
    longest=Math.max(longest,plan.minutes)
  }
  console.log({reachable:ready.length,longest})
  for(const p of [[3,39],[916,302],[600,597],[577,100],[326,60],[NaN,0],[405,Infinity],null]){
    assert(obstacle(routes,p),String(p));assert(!course(routes,origin,p,0))
  }
})
test('Grid boundary and corner crossings are symmetric and split costs completely',()=>{
  const rng=mix(2141)
  let ok=0,closed=0
  for(let i=0;i<2800;i++){
    const a=[Math.floor(16+rng()*880),Math.floor(16+rng()*560)]
    const b=ready[Math.floor(rng()*ready.length)]
    let span=0
    const f=trace(table.cells,a,b,(j,u,v)=>{span+=v-u})
    const r=trace(table.cells,b,a)
    assert.equal(f,r,JSON.stringify({a,b}))
    if(f){assert(Math.abs(span-1)<1e-9);ok++}else closed++
  }
  console.log({ok,closed})
  assert(ok>300&&closed>300)
})
test('Terrain has real price, time and risk. Refuse a barrier across the paid road',()=>{
  for(const id of ['farm','pine','salt','sage','scree','wash']){
    const a=ready.find(p=>table.at(p).id===id&&!table.at(p).road)
    const b=[a[0]+3,a[1]+3]
    const noon=course(routes,a,b,720),night=course(routes,a,b,0)
    assert.equal(noon.minutes,Math.ceil(table.at(a).rate*Math.hypot(3,3)))
    assert(night.risk>noon.risk&&night.minutes>noon.minutes)
    const dusk=course(routes,a,b,1120)
    assert(noon.minutes<dusk.minutes&&dusk.minutes<night.minutes)
  }
  const blocked=structuredClone(routes)
  blocked.country.edits.push({type:'water',points:[[645,248],[674,248],[674,294],[645,294]]})
  assert.throws(()=>checkCountry(blocked,terrain),/Blocked road/)
})
test('Twenty different redirects and split saves match the same uninterrupted marches down to position, clock and fog',()=>{
  const rng=mix(2241)
  const pick=()=>ready[Math.floor(rng()*ready.length)]
  let paid=0
  for(let i=0;i<20;i++){
    const f=fixture(i,i%2?'gate':'scandal')
    const a=pick(),b=pick()
    const t=M.launchWalk(routes,f.road,f.state,a)
    const h=Math.max(1,Math.floor(t.minutes*(.1+rng()*.7)))
    move(f,h)
    const start=position(routes,f.road)
    assert.notDeepEqual(start,origin)
    const u=M.launchWalk(routes,f.road,f.state,b)
    assert.deepEqual(position(routes,f.road),start)
    let copy=restore(f)
    move(f,u.minutes)
    while(copy.road.trip.done<u.minutes){
      move(copy,1+Math.floor(rng()*257))
      copy=restore(copy)
    }
    assert.deepEqual(copy,f)
    assert.deepEqual(position(routes,copy.road),b)
    assert.equal(copy.state.clockMin-copy.road.filed,h+u.minutes)
    M.arrive(routes,copy.road,copy.state.clockMin)
    assert(M.underGlass(restore(copy).road))
    assert.deepEqual(position(routes,copy.road),b)
    const v=restore(copy);v.road.survey.camp=[0,0]
    assert.throws(()=>restore(v),/position/)
    paid+=h+u.minutes
  }
  console.log({redirects:20,minutes:paid})
})
test('Short clicks never discard an attached call. Freight cannot be redirected or charged again',()=>{
  const world={routes,encounters:[{id:'inspection',kinds:[],weight:1}]}
  for(const mode of ['foot','freight']){
    const f=fixture(),{road:r,state:s}=f
    r.known.gecko=true
    const calls=()=>[{state:'ahead',id:'inspection',due:316,reason:true,bypass:true,east:false}]
    book(routes,r,s,'gecko',mode,calls)
    const prior=structuredClone(r.trip),funds=s.caps
    M.chartParty(routes,r)
    assert.deepEqual(r.trip,prior)
    move(f,278,world)
    const v=restore(f,world)
    assert.deepEqual(position(routes,v.road),locate(journey(routes,r.trip),278))
    if(mode==='freight'){
      assert.throws(()=>M.launchWalk(routes,r,s,[733,210]),/ticket/)
    }else{
      for(let j=0;j<3;j++){
        M.launchWalk(routes,r,s,[755+j,230])
        move(f,10,world)
      }
      assert(r.survey.hooks.length===1)
    }
    move(f,300,world)
    assert.equal(s.clockMin-r.filed,316)
    assert.equal(currentCall(r).id,'inspection')
    assert.equal(s.caps,funds)
    assert.throws(()=>M.launchWalk(routes,r,s,[741,238]),/interruption/)
    restore(f,world)
  }
})
test('Cross-country clock still dispatches on the precise expiry minute',()=>{
  for(const outcome of ['scandal','charter']){
    const f=fixture(123,outcome),{road:r,state:s}=f
    s.clockMin+=r.base*DAY-201
    sync(r,s.clockMin)
    M.launchWalk(routes,r,s,[605,319])
    move(f,200);assert(!r.events.dispatch)
    move(f,1);assert(r.events.dispatch)
    restore(f)
  }
})
