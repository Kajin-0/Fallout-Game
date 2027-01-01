import assert from 'node:assert/strict'
import test from 'node:test'
import {setup} from './test_medical_clock_fixture.mjs'
import {travelTime} from './frontier/roads.mjs'
import {validTreatmentTimers} from './saves.mjs'

test('P03.01 twelve five-second rounds and a minute pay the same deadlines',()=>{
  const initial={clockMin:419,hp:50,poison:3,poisonSeconds:50,superBacklash:[{targetKey:'player',seconds:55,dmg:3}]}
  const a=setup(structuredClone(initial)),b=setup(structuredClone(initial))
  for(let i=0;i<11;i++)a.advanceClock21(5/60,{combat:true})
  assert.deepEqual([a.state.clockMin,a.state.clockTick,a.state.hp],[419,550,46])
  a.advanceClock21(5/60,{combat:true})
  b.advanceClock21(1)
  assert.deepEqual(JSON.parse(JSON.stringify(a.state)),JSON.parse(JSON.stringify(b.state)))
  assert.equal(a.state.clockMin,420)
})
test('P03.02,03,06,07 absolute deadlines retain owner, order and cancellation over a save',()=>{
  const g=setup({clockMin:1259,clockTick:599,story:{districtLife:true}})
  const a=g.schedule2274('fuse','old',1)
  g.cancelEvent2274(a)
  g.state.traps=['north','south'].map(zoneId=>({
    id:'dynamite',zoneId,x:42,y:42,armed:true,playerPlanted:true,min:30,max:50,
    fuseId:g.schedule2274('fuse','@charge',1,{item:'dynamite',zoneId})
  }))
  assert(!validTreatmentTimers({...g.state,traps:[]}))
  g.schedule2274('recover','away',601)
  const h=setup(structuredClone(g.state)),events=[],times=[]
  h.window.notifyDistrictLife=()=>times.push(h.state.clockMin)
  h.fireFuse2274=h.recoverActor2274=e=>events.push([h.gameTicks2274(),e.data.zoneId??e.owner])
  assert(validTreatmentTimers(h.state))
  h.advanceTicks2274(601)
  h.advanceTicks2274(1440*600)
  assert.deepEqual(events,[[756000,'north'],[756000,'south'],[756600,'away']])
  for(const minute of [1260,1440,1860,1920,2700])assert.equal(times.filter(t=>t===minute).length,1)
  assert(!validTreatmentTimers({...g.state,clockTick:600}))
  assert(!validTreatmentTimers({...g.state,events2274:[g.state.events2274[0],g.state.events2274[0]]}))
})
test('P03.04 interrupted paid leg has no second fare or roll and only earns elapsed distance',()=>{
  const g=setup({clockMin:1439,hp:1,poison:2,poisonSeconds:70,caps:18})
  const t={done:0,minutes:20,fare:7,calls:[{state:'ahead',due:14}]}
  const tick=n=>g.advanceClock21(n)
  assert.equal(travelTime(t,g.state,10,tick),1)
  assert.deepEqual([g.state.clockMin,g.state.clockTick,t.done,t.partialTicks,g.state.hp],[1440,100,1,100,0])
  assert.equal(t.calls[0].state,'ahead')
  // Independent clock interruption with a nonlethal scheduled stop.
  const state={clockMin:1439,clockTick:0},leg={done:0,fare:7,calls:structuredClone(t.calls)}
  travelTime(leg,state,10,()=>Object.assign(state,{clockMin:1440,clockTick:100}))
  travelTime(leg,state,9,n=>{
    assert.equal(Math.round(n*600),5300)
    Object.assign(state,{clockMin:1449,clockTick:0})
  })
  assert.deepEqual(leg,{done:10,fare:7,calls:t.calls})
})
test('P03.05 treatment damage interrupts before a coincident rest award',()=>{
  const g=setup({hp:8,superBacklash:[{targetKey:'player',seconds:30,dmg:3}]})
  const r=g.restAlarm2274(180)
  assert.equal(r.healed,0);assert(r.interrupted)
  assert.deepEqual([g.state.hp,g.state.clockMin,g.state.clockTick],[5,600,300])
})
