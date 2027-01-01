// Numeric vectors from CE e97087b critter.cc 88–134. Onset offset is
// measured from the midnight event, recovery from actual onset.
import {setup} from './test_medical_clock_fixture.mjs'
import {validTreatmentTimers} from './saves.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const profile={strength:10,perception:10,endurance:10,charisma:10,intelligence:10,agility:10}
const fixture=(rads,extra={})=>setup({hp:98,maxHP:100,clockMin:1440,profile:{...profile},rads,...extra})
const rolls=(...draws)=>()=>{assert(draws.length);return draws.shift()}
test('P14.01 warning at 66 is independent from illness and clears on treatment',()=>{
  const g=fixture(65,{bag:{radAway:1}}),s=g.state
  for(const n of [65,66,67]){
    if(n>65)g.applyRadiation2274(1)
    const r=g.radiationStage2274()
    assert.deepEqual([r.rads,r.warning,r.tier,g.effectiveStat2274('strength'),g.effectiveStat2274('endurance')],[n,n>=66,0,10,10])
  }
  g.useChem2274('radAway')
  assert.equal(s.rads,42);assert(!g.radiationStage2274().warning)
  assert.equal(s.hp,98)
})
test('P14.02 all five boundaries, EN bonuses, capped armor and Rad-X resistance',()=>{
  for(const [j,min] of [100,200,400,600,1000].entries())for(const delta of [-1,0,1]){
    const band=j+Number(delta>=0),adjust=[2,0,-2,-4,-6,-8][band]
    for(const en of [1,10])for(const draw of [0,.9999]){
      const g=fixture(min+delta,{profile:{endurance:en}})
      const result=g.checkRadiation2274(g.state,rolls(draw,0))
      const wanted=band+Number((draw?10:1)>en+adjust)
      assert.deepEqual([result.band,result.chance,result.tier],[band,en+adjust,wanted])
      assert.equal(g.state.exposure.pending||0,wanted)
      assert(!g.checkRadiation2274(g.state,rolls()))
      assert.equal(g.state.events2274?.length||0,Number(wanted>0))
      assert(validTreatmentTimers(g.state))
    }
  }
  const g=fixture(0,{armor:'power',bag:{radX:1}})
  assert.equal(g.applyRadiation2274(100),50)
  g.useChem2274('radX')
  assert.equal(g.radResist2274(),95);assert.equal(g.applyRadiation2274(100),5)
})
test('P14.03 only new exposure rolls at midnight, RadAway before check and after scheduling',()=>{
  const g=fixture(100,{clockMin:1439,clockTick:598,bag:{radAway:1}})
  g.advanceTicks2274(1);assert(!g.state.events2274)
  g.advanceTicks2274(1)
  assert.equal(g.state.exposure.pending,1)
  const wait=g.state.events2274[0].due-g.gameTicks2274()
  assert(wait>=4*36000&&wait<=18*36000)
  g.useChem2274('radAway');g.advanceTicks2274(wait-1)
  assert.equal(g.radiationStage2274().tier,0)
  g.advanceTicks2274(1);assert.equal(g.radiationStage2274().tier,1)
  assert.equal(g.state.rads,0)
  g.advanceClock21(1440);assert.equal(g.state.events2274.filter(e=>e.kind==='radiation').length,1)
  const h=fixture(100,{clockMin:1439,bag:{radAway:1}})
  h.useChem2274('radAway');h.advanceClock21(1);assert.equal(h.state.exposure.pending,undefined)
})
test('P14.03 exact onset and reversal for all six stages after saves, no double healing',()=>{
  const expected=[[0,0,0,0,0,0,0,0],[-1,0,0,0,0,0,0,0],[-1,0,0,0,0,-1,0,-3],
    [-2,0,-1,0,0,-2,-5,-5],[-4,-3,-3,-3,-1,-5,-15,-10],[-6,-5,-5,-5,-3,-6,-20,-10]]
  for(const [i,dose] of [100,200,400,600,1000,1000].entries())for(const delay of [4,18]){
    const g=fixture(dose)
    g.checkRadiation2274(g.state,rolls(i===5?.99:0,delay===4?0:.99999))
    g.advanceTicks2274(delay*36000-1)
    assert.equal(g.radiationStage2274().tier,0)
    const h=setup(structuredClone(g.state))
    h.advanceTicks2274(1)
    const stats=['st','pe','en','ch','in','ag','hp','heal'].map(k=>k==='hp'?h.state.hp-98:h.radMod2274(k))
    assert.deepEqual(stats,expected[i]);assert.equal(h.radiationStage2274().tier,i+1)
    assert.equal(h.healingRate2274(),i<2?3:0)
    assert(validTreatmentTimers(h.state))
    h.advanceTicks2274(7*864000-1);assert.equal(h.state.hp,98+expected[i][6])
    const k=setup(structuredClone(h.state))
    k.advanceTicks2274(1);assert.equal(k.state.hp,98)
    assert.equal(k.radiationStage2274().tier,0)
    k.advanceClock21(8*1440);assert.equal(k.state.hp,98)
    assert.equal(k.state.events2274.length,0)
  }
})
test('P14.03 higher tier replaces earlier illness once. Lesser new exposure never stacks',()=>{
  const g=fixture(600),s=g.state
  g.checkRadiation2274(s,rolls(0,0))
  g.advanceClock21(240);assert.equal(s.hp,93)
  s.rads=200;s.exposure.dirty=true;g.checkRadiation2274(s,rolls(0));assert.equal(s.events2274.length,1)
  s.rads=1000;s.exposure.dirty=true;g.checkRadiation2274(s,rolls(.999,0))
  g.advanceClock21(240);assert.equal(s.hp,78)
  assert.equal(s.events2274.length,1);assert.equal(g.radMod2274('ag'),-6)
  g.advanceClock21(7*1440);assert.equal(s.hp,98)
  const weak=fixture(1000,{profile:{...profile,agility:6}})
  weak.checkRadiation2274(weak.state,rolls(.99,0))
  weak.advanceClock21(240);assert.equal(weak.state.hp,0)
})
