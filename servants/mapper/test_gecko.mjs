import assert from 'node:assert/strict'
import {load,fixture} from './civic_driver.mjs'
import {curtains} from './steam.mjs'
import * as W from './world.mjs'
const {root,reg,audit}=load()
const maps=root.maps.filter(m=>m.site==='gecko')
const rooms=audit.maps.filter(a=>maps.some(m=>m.id===a.id)).flatMap(a=>a.rooms)
const people=maps.flatMap(m=>m.actors)
const stalls=people.filter(a=>a.shop)
const machines=maps.flatMap(m=>m.objects).filter(o=>o.action?.dialogue)
assert.equal(maps.length,8)
assert(rooms.length>=12&&people.length>=25&&stalls.length>=3&&machines.length>=15)
console.log('PASS physical scope',maps.length,rooms.length,people.length,stalls.length,machines.length)
const s=W.compile(maps.find(m=>m.id==='white'),reg)
const curtain=curtains(s.map.steam)
const coverage=new Set()
for(let i=1;i<=240;i++){
  curtain.tick(.05,{},null)
  const {blind,index}=curtain.state
  coverage.add(index+' '+blind)
  for(const y of [9,10,11,12]){
    const a=W.project(s.map,4,y),b=W.project(s.map,6,y-.25)
    for(const k of ['sight','shot','move','damage']){
      const block=blind&&['sight','shot'].includes(k)
      const first=curtain.trace(a,b,k,null),back=curtain.trace(b,a,k,null)
      assert.equal(!!first,block)
      assert.equal(!!back,block)
      if(block)assert(Math.abs(first.t+back.t-1)<1e-8)
    }
  }
}
assert.equal(coverage.size,6)
curtain.tick(1,{},null)
const before=curtain.state
for(let i=0;i<12;i++)curtain.tick(.28,{}, {active:true,round:3})
assert.deepEqual(curtain.state,before)
curtain.tick(.01,{}, {active:true,round:4})
assert.notEqual(curtain.state.index,before.index)
curtain.tick(0,{'g-pressure-off':true},null)
assert(!curtain.live)
console.log('PASS 3 bursts, open and closed, 240 time samples at 4 pitches, 4 channels both ways, frozen during a turn')
let tests=0
for(const dead of [[],['g-dottie','g-mort','g-darius','g-gull']])for(const route of ['vent','scram','bypass']){
  if(dead.length&&route==='bypass')continue
  for(const tap of route==='bypass'?['fried']:['stock','pull','spoof'])for(const start of [1,58]){
    const c=fixture(root,{bag:{wrench:1},stats:{intelligence:tap==='stock'?3:5},skill:86,dead})
    const {move,select,offered,s,r,v,api}=c
    api.time(start*1440)
    if(!dead.length){
      move('hall')
      select('g-wire','Split the tape')
      select('g-dottie','Trace the cold')
    }
    move('sector')
    assert(!offered('g-emergency','Wheel it'))
    const now=s.clockMin
    select('g-remote','Take the watch')
    assert.equal(s.clockMin-now,5760)
    assert.equal(r.work.gecko,s.clockMin)
    assert(!offered('g-observe','Take the watch'))
    select('g-valve','Pass my wrench')
    select('g-valve','Wipe')
    assert.equal(offered('g-emergency','Cross-feed'),!dead.length)
    select('g-emergency',({vent:'Turn red',scram:'Wheel it',bypass:'Cross-feed'})[route])
    assert.equal(s.story.gecko_reactor_outcome,route)
    assert.equal(v.tokens['map-one'],1)
    assert(!offered('g-emergency','Wheel it'))
    if(tap!=='fried'){
      assert.equal(offered('g-brass','cattle scale'),tap==='stock')
      select('g-brass',({stock:'cattle scale',pull:'Pull it out',spoof:'Send occupied'})[tap])
    }
    assert(!offered('g-brass','Pull it out'))
    assert.equal(s.story.tap1,tap)
    assert.equal(r.deadline,tap==='spoof'&&start===1?63:60)
    assert.equal(!!r.relays.gecko,tap==='spoof')
    assert.equal(!!r.events.stockUntil,tap==='stock')
    assert.equal(!!v.tokens['tap-one'],tap==='pull')
    assert.equal(!!v.deaths['g-mina'],route==='vent')
    if(route!=='vent')select('g-line','Night shift')
    assert.equal(!!s.bag.wrench,route!=='vent')
    assert(!offered('g-line','Night shift'))
    tests++
  }
}
console.log('PASS',tests,'reactor and survey cases, dead guide routes, early and late relays')
for(const k of ['fringe','clinic','arms']){
  const {move,select,v,s,api,offered}=fixture(root,{caps:140,skill:60})
  move('sector')
  select('g-remote','Take the watch')
  select('g-valve','Wipe')
  select('g-emergency','Wheel it')
  select('g-line','Take the road')
  move('return')
  select('g-cart','Sign on')
  if(k==='fringe'){
    move('fringe');select('g-earth','Tie the braid');select('g-salvage','Fish it')
    assert.equal(s.hp,50)
  }else select('g-cart',k==='clinic'?'Give Vault':'Pay Sylvia')
  assert.equal(v.tokens.seat,1)
  move('hall')
  select('g-shift','Dottie can')
  select('g-flange','Send it up')
  assert(!v.tokens.seat)
  assert.equal(s.story.gecko_grow_rooms,true)
  assert.equal(v.journal.pact.ending,k)
  assert(!offered('g-flange','Send it up'))
}
console.log('PASS three sources of gaskets and no repeat installation')
const low=fixture(root,{caps:0,stat:2,skill:6})
low.move('white')
low.select('g-observe','Take the watch')
assert(low.alerts.includes('survey-guns'))
low.move('sector')
low.select('g-valve','Wipe')
assert(!low.offered('g-emergency','Cross-feed'))
const fee=fixture(root,{caps:0})
fee.move('harp')
fee.select('g-darius','get a chair','Sign.')
fee.move('sector')
fee.select('g-remote','Take the watch')
fee.select('g-valve','Wipe')
fee.select('g-emergency','Wheel it')
fee.select('g-line','Hand over the leases')
assert.equal(fee.s.caps,1800)
assert(!fee.offered('g-line','Hand over the leases'))
assert(!fee.s.story.gecko_leased_saved&&fee.r.events.trafficker)
console.log('PASS armed warning, limited reading, exclusive sale and ban on collecting twice')
for(const id of ['drTroy','councilorMarsh','chamberMarsh','troy','marsh','alive']){
  const {s,move,select,offered}=fixture(root,{caps:85})
  s.npcCombat={['district:'+id]:{id,dead:id!=='alive'}}
  move('return')
  select('g-cart','Sign on')
  assert.equal(offered('g-cart','Give Vault'),id==='alive')
  assert(offered('g-cart','Pay Sylvia'))
}
console.log('PASS Living sponsor and both Marsh placements, medical and earlier save identifiers')
for(const name of ['g-mina','g-vic','g-lip']){
  const {s,r,v,move,select,offered,people}=fixture(root,{bag:{wrench:1},caps:196})
  move('sector')
  select('g-remote','Take the watch')
  select('g-valve','Wipe')
  select('g-valve','Pass my wrench')
  select('g-emergency','Wheel it')
  select('g-line','Night shift')
  move('return')
  select('g-cart','Sign on','Give Vault')
  move('hall')
  select('g-shift','Hand it to Mina')
  select('g-flange','Send it up')
  assert.equal(s.story.gecko_grow_rooms,true)
  const xp=s.xp
  v.deaths[name]=true
  people.get(name).dead=true
  move('hall')
  assert(!s.story.gecko_grow_rooms&&!s.story.gecko_leased_saved&&!r.events['aid-gecko'])
  assert(!offered('g-shift','Hand it to Mina'))
  select('g-shift','Buy the bath crew')
  assert.equal(s.caps,36)
  assert.equal(s.story.gecko_grow_rooms,true)
  assert.equal(s.xp,xp)
  assert(!offered('g-shift','Buy the bath crew'))
}
console.log('PASS Each night casualty stops the lamps. Staffed relief restores the crop at cost without XP duplication.')
