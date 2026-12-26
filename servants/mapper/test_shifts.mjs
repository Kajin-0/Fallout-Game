import assert from 'node:assert/strict'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {load} from './civic_driver.mjs'
import {stamp,currentShift,tradingHours,catchUp,ways} from './rotations.mjs'
import {residents} from './residents.mjs'
import {initialState,localState} from './session.mjs'
import {destination} from './zone.mjs'
const {root,reg}=load()
const lookup=(m,k)=>m.actors.find(a=>a.id==='dw-'+k)
const yard=X.page(root,'yard'),grease=lookup(yard,'grease'),shop=lookup(yard,'latch')
assert.equal(stamp(13*60+5),'13:05')
assert.equal(currentShift(grease,1441).kind,'sleep')
assert.equal(currentShift(grease,1440+300).kind,'work')
assert.equal(tradingHours(shop,12*60+59),'')
assert.match(tradingHours(shop,13*60),/14:00/)
assert.match(tradingHours(shop,21*60),/06:00/)
for(const mutate of [
  a=>a.shifts[1].at=a.shifts[0].at,a=>a.shifts[1].kind='war',
  a=>a.shifts[0].cell=[0,0,1],a=>a.friends=['bad-id'],a=>a.friends=[a.id],
  a=>a.shifts[0].at=1440,a=>a.patrol=[],a=>a.shifts[2].when={invented:true}
]){
  const project=structuredClone(root)
  mutate(lookup(X.page(project,'yard'),'grease'))
  assert.throws(()=>X.validate(project,reg))
}
console.log('PASS midnight, open counter, hours, bad tasks, contacts and patrol data')
function sample(m,minute,s=W.compile(m,reg)){
  const actors=new Map(m.actors.map(a=>[a.id,{...a,cell:s.at(a),hp:24}]))
  const visit=initialState(root,m.id)
  const api={actor:k=>actors.get(k),player:{...s.start,cell:s.start},facing:()=>2,sync(){},road:()=>[],
    distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/84,battle:()=>false,live:()=>true,free:()=>true,state:{clockMin:minute}}
  const mapper={scene:s,actors:()=>[...actors.values()],hidden:()=>false,trace:()=>null,reserved:()=>[]}
  const session={root,map:m,visit,area:localState(visit),zone:{mapper},api,options:{},telemetry:{enters:[]},
    installShops(){},seenDeaths(){},triggers(){}}
  Object.assign(session,residents(session))
  return {actors,api,mapper,session,s}
}
const days=new Set(),users=new Set()
let plans=0,admissions=0,capacity=0,services=0,approaches=0
for(const m of root.maps.filter(m=>m.actors?.some(a=>a.shifts))){
  // In Sector B no assignment starts until the pressure door opens.
  // Test both the locked approach and the two ways out of the lock.
  const grid=W.compile(m.id==='sector'?X.unlocked(m):m,reg)
  if(m.id==='sector'){
    const locked=W.compile(m,reg)
    for(const a of m.actors){
      assert(!currentShift(a,810,sample(m,810,locked).session))
      assert(!W.route(locked.at(a),locked.start))
    }
  }
  for(const a of m.actors)if(a.shifts){
    users.add(a.id)
    for(const slot of a.shifts){
      days.add(slot.kind)
      const targets=slot.cell?[slot.cell]:a.patrol
      for(const c of targets)assert(W.route(grid.at(a),grid.at(W.hex(m,...c))),a.id+' unreachable '+c)
      plans++
    }
  }
  const states=m.id==='sector'?[{'g-letter':true},{'g-letter':true,'g-leased':'sold'}]:
    m.id==='harp'?[{},{'g-title':'empty'}]:[{}]
  for(const flags of states)for(let minute=0;minute<1440;minute+=30){
    const {actors,api,session}=sample(m,1440+minute,grid)
    Object.assign(session.visit.flags,flags)
    catchUp(session,()=>true,false)
    const all=[...actors.values()],occupied=W.occupancy(grid,all)
    assert.equal(occupied.size,all.length)
    const {cost}=W.paths(grid.start,{occupied})
    for(const a of m.actors){
      const t=api.actor(a.id)
      const shift=currentShift(a,minute,session)
      if(shift?.cell&&minute-shift.at>=30){
        capacity++
        if(grid.at(t)===grid.at(W.hex(m,...shift.cell)))admissions++
        else console.warn('miss',m.id,a.id,minute,shift.cell)
      }
      if(a.dialogue||a.shop){
        assert(t.cell.near.some(c=>cost.has(c)),m.id+' '+minute+' inaccessible '+a.id)
        services++
      }
    }
    for(const e of m.exits)assert(cost.has(grid.at(W.hex(m,...e.cell))),m.id+' '+minute+' blocked '+e.id)
    for(const e of grid.groundObjects){
      if(!e.o.action&&!e.o.container)continue
      if(W.approach(grid,destination(e),grid.start)){
        assert(W.approach(grid,destination(e),grid.start,occupied),m.id+' '+minute+' blocked '+e.o.id)
        approaches++
      }
    }
  }
}
assert.equal([...users].filter(id=>id.startsWith('dw-')).length,9)
assert.equal(users.size,17);assert.equal(days.size,6)
assert.equal(capacity,admissions)
console.log('PASS all scheduled arrivals, live shop and story reach, exits and open containers',{plans,admissions,services,approaches})
{
  const {api,mapper,session,s}=sample(yard,11*60+58)
  session.initRoster()
  const t=api.actor(grease.id),p=api.actor('dw-pail')
  assert.equal(t.cell,s.at(W.hex(yard,10,18)))
  api.state.clockMin=12*60+4
  const orig=t.cell
  let last=t.cell,edges=0
  for(let n=0;n<500;n++){
    session.advance(1/30)
    if(last!==t.cell){
      assert(last.near.includes(t.cell))
      assert(!W.ray(s,'move',last,t.cell))
      last=t.cell;edges++
    }
  }
  assert.equal(t.cell,s.at(W.hex(yard,20,14)))
  assert(t.cell!==orig&&edges>=8)
  const at=t.cell
  api.state.clockMin+=540
  catchUp(session,()=>true,true)
  assert.equal(t.cell,at)
  session.area.lastActive=api.state.clockMin-1
  catchUp(session,()=>true,false)
  assert(at.near.includes(t.cell))
  const goal=s.at(W.hex(yard,18,20))
  const plan=ways(s,t.cell,goal,new Set([goal]))
  assert(goal.near.includes(plan.at(-1)||t.cell))
  assert(!plan.includes(goal))
  const isolated=W.changeDoor(s,'store-front-2',false,[])
  const room=isolated.at(W.hex(yard,20,14))
  assert(!ways(isolated,isolated.start,room,new Set()))
  const before=p.cell
  p.dead=true
  catchUp(session,()=>true,false)
  assert.equal(before,p.cell)
  console.log('PASS active step continuity, blocked destination, closed store, load and return step caps',{edges})
}
