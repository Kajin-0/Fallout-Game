// The physical hitch uses the same eligibility and settlement as Mira.
// No renderer, item fixtures or private town required.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {exchange} from './frontier/districts/workday.mjs'
import {searchCourtyard} from './frontier/districts/courtyard.mjs'

const env={window:{}}
for(const key of ['life','counterweight']){
  runInNewContext(readFileSync(new URL('../data/'+key+'.js',import.meta.url),'utf8'),env)
}
const life=env.window.DistrictLife
function route(skills={}){
  const p={caps:15,clockMin:510,bag:{},story:{day:1}},gone=new Set()
  let xp=0
  const api={player:()=>p,dead:id=>gone.has(id),zone:()=>'outerCourtyard',
    low:()=>false,stat:()=>5,skill:k=>skills[k]||0,work:n=>p.clockMin+=n,
    standing(){},karma(){},award:n=>xp+=n}
  const run=life.bind(api)
  const choose=id=>life.choose(run.current(),life.rows.get(id))
  return {p,run,choose,gone,xp:()=>xp}
}
for(const [key,skills,time] of [
  ['railStone',{},60],['railSeal',{lockpick:32},10],['railSling',{repair:30},15],['railSwitch',{steal:34},20]
]){
  test(key+' shares the lift and freight locks through day two',()=>{
    const {p,run,choose,xp}=route(skills)
    assert.equal(choose('hoist'),null)
    p.story.metBram=true
    assert.equal(choose(key),null)
    assert.ok(choose('hoist'))
    assert.ok(choose(key))
    assert.equal(p.clockMin,510+time)
    assert.equal(run.offers('packRail').length,0)
    assert.equal(choose('roundTrip'),null)
    assert.equal(choose('weighedIn'),null)
    assert.equal(p.caps,15)
    p.story=JSON.parse(JSON.stringify(p.story))
    p.story.day=2
    assert.ok(choose('weighedIn'))
    assert.equal(choose('weighedIn'),null)
    assert.equal(choose('payPave'),null)
    assert.equal(p.caps,18)
    assert.equal(xp(),55)
    assert.equal(p.story.districtLife.outcomes.freight,'weighedIn')
    const lines=period=>exchange(p.story,period,true)
    assert.ok(lines(2).some(a=>a[0]==='boot'))
    for(const t of [3,4])assert.ok(!lines(t).some(a=>a[0]==='boot'))
  })
}
test('missed work cannot be reopened at the hitch and an interrupted trip does not count',()=>{
  for(const actor of ['caravanScout','courtyardTrader','caravanMira','ending']){
    const {p,choose,gone,run}=route({lockpick:31,repair:29,steal:33})
    p.story.metBram=true
    choose('hoist')
    assert.deepEqual(Array.from(run.offers('packRail'),r=>r.id),['railStone'])
    if(actor==='ending')p.story.act1Outcome='auction'
    else gone.add(actor)
    run.event('arrival')
    assert.equal(choose('railStone'),null)
    assert.equal(p.clockMin,510)
    assert.equal(p.story.districtLife.outcomes.freight,'missed')
  }
})

test('P07 interiors keep their contents, independent notes and custody after interrupted access',t=>{
  let near=false,opened,notices=0
  const m={hidden:()=>false,closeTo:()=>near,fixtureImage:()=>null}
  const z={id:'outerCourtyard',zoneProps:{},mapper:m}
  const vars={window:{ACTIVE_ZONE_ID:z.id},state:{story:{courtyardStorage:{}},caps:7,bag:{}},
    player:{},inBattle:()=>false,warn:()=>false,update:()=>notices++,goods:{},
    loose16:()=>0,totalWeight21:()=>0,carryWeight21:()=>20,
    loot22:(_key,_title,_bag,_dead,stock,options)=>{opened={stock,...options}}}
  for(const [k,v] of Object.entries(vars)){
    const old=Object.getOwnPropertyDescriptor(globalThis,k)
    t.after(()=>{if(old)Object.defineProperty(globalThis,k,old);else delete globalThis[k]})
    globalThis[k]=v
  }
  const s=vars.state.story
  for(const [subject,note] of [['survey-56056','bread'],['survey-121472','mug'],['shared','hem'],['survey-57640',null]]){
    const key='outer-court/0/'+subject,id='part-'+subject
    const item=z.zoneProps[id]={id,subject,courtyard:key}
    const stock=s.courtyardStorage[key]={caps:3,bag:{soda:1}}
    const before=notices
    near=false
    assert.equal(searchCourtyard(z,m,item),false)
    assert.equal(notices,before)
    near=true
    searchCourtyard(z,m,item)
    assert.equal(opened.stock,stock)
    if(note)assert.equal(s.courtScraps[note],true)
    searchCourtyard(z,m,item)
    assert.equal(notices,before+Number(!!note))
    near=false
    assert.equal(opened.storage.take({kind:'caps',key:'caps',n:1}),false)
    assert.deepEqual(stock,{caps:3,bag:{soda:1}})
  }
  assert.deepEqual(s.courtScraps,{bread:true,mug:true,hem:true})
  assert.equal(s.courtyardTheft,undefined)
  assert.equal(vars.state.caps,7)
  assert.deepEqual(vars.state.bag,{})
})
