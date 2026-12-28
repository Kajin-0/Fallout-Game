import assert from 'node:assert/strict'
import {load,fixture} from './civic_driver.mjs'
import {DAY} from './frontier/almanac.mjs'
import * as W from './world.mjs'
import * as R from './frontier/roads.mjs'
import {preflight} from './ledger.mjs'

const {root,reg}=load()
const maps=root.maps.filter(m=>m.site==='redding')
assert.deepEqual(maps.map(m=>m.id),['platform','siding','beds','hoof'])
const people=maps.flatMap(m=>m.actors)
assert.equal(people.length,14)
assert.equal(people.find(a=>a.id==='r-bess').name,'Wash boss')
assert(!people.some(a=>/\bBess\b/i.test(a.name)))
assert.equal(people.filter(a=>a.shop).length,3)
let entrances=0
for(const m of maps){
  const g=W.compile(m,reg),road=W.paths(g.start)
  assert.deepEqual(g.islands,[])
  for(const seat of m.actors)assert(road.cost.has(g.at(seat)),seat.id)
  for(const exit of m.exits){
    const back=maps.find(q=>q.id===exit.to).exits.find(e=>e.id===exit.target)
    assert.equal(back.to,m.id)
    assert.equal(back.target,exit.id)
    assert(road.cost.has(g.byHex.get(exit.cell.join(','))))
    entrances++
  }
  for(const room of new Set(g.roofCells.values())){
    assert(g.cells.some(c=>g.roofCells.get(W.address(m,c))===room&&road.cost.has(c)))
  }
}
assert.equal(entrances,8)
console.log('PASS Four connected wards, eight reciprocal entrances, fourteen residents, three stalls and reachable roofs')

for(const [key,line,minutes,xp] of [['wire','new cable',20,72],['dry','wash wire',60,42],['hand','eight hours',480,64]]){
  const f=fixture(root,{here:'siding',caps:key==='wire'?12:0})
  f.v.deaths['r-bess']=f.v.deaths['r-wade']=true
  if(key==='hand'){
    f.move('beds');f.select('r-boiler','Remember the cut');f.move('siding')
  }
  f.select('r-winder','broken end')
  if(key!=='hand'){
    f.move('beds')
    f.select('r-boiler','Match the cut')
    f.move('hoof')
    const charge=f.current('r-cable').choices.find(c=>c.label.includes('spare')).apply
    if(key==='wire'){
      f.select('r-cable','Buy the spare')
      assert(!f.offered('r-wade','Buy the spare'))
      assert(preflight(f.session,charge))
    }else assert.match(preflight(f.session,charge),/12/)
  }
  f.move('siding')
  f.select('r-winder',line)
  f.move('beds');f.move('siding')
  assert.equal(f.v.journal.shift.ending,key)
  assert.equal(f.s.story.redding_bell,key)
  const m=root.maps.find(m=>m.id==='beds')
  const fire=m.objects.find(o=>o.id==='fire')
  const cloth=m.objects.find(o=>o.id==='cold')
  assert.equal(f.v.flags['r-cold'],key==='dry')
  assert.equal(W.visiblePiece(fire,f.v.flags),key!=='dry')
  assert.equal(W.visiblePiece(cloth,f.v.flags),key==='dry')
  assert.throws(()=>W.validate({...m,objects:m.objects.map(o=>o===fire?{...o,effectFlag:'double'}:o)},reg))
  assert.throws(()=>W.validate({...m,objects:m.objects.map(o=>o===fire?{...o,solid:true}:o)},reg))
  assert.equal(f.s.xp,xp)
  assert.equal(f.s.caps,key==='hand'?8:0)
  assert.equal(f.s.clockMin-f.r.filed,minutes)
  assert(!f.r.work.redding&&!f.v.tokens['map-three'])
  assert(!f.offered('r-winder',line))
  console.log('PASS Lift',key,xp,'XP,',minutes,'minutes, no second grant, no hub commitment')
}
const c=fixture(root,{here:'platform'})
c.v.flags['m-corn']='keep'
assert(c.current('r-receiver').text.includes('miners’ kitchen'))
c.v.flags['m-corn']='split'
c.r.events.trial=c.s.clockMin
c.api.time(10*DAY-1);c.move('platform')
assert(c.current('r-receiver').text.includes('coming down'))
c.api.time(1);c.move('platform')
assert(c.current('r-receiver').text.includes('Two gross tonnes'))
assert.equal(c.s.story.trial_tonnes,2)
c.api.time(35*DAY);c.move('platform')
assert(c.current('r-post').text.includes('East road'))
console.log('PASS Kitchen closure, inbound, ten-day receipt and Day 45 staging')
for(const from of ['modoc','redding']){
  const to=from==='modoc'?'redding':'modoc'
  c.r.at=from;c.r.known.redding=true
  for(const active of [true,false]){
    c.r.events.artie=active
    const price=R.quote(root.routes,c.r,c.s,to)
    assert.equal(price.minutes,active?1872:2880)
  }
}
console.log('PASS Both stock roads at full cost and with the earned Artie factor')
