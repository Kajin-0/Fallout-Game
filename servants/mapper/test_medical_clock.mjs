import test from 'node:test'
import assert from 'node:assert/strict'
import {setup} from './test_medical_clock_fixture.mjs'
test('venom events use elapsed game time, integer resistance and changing delays',()=>{
  const g=setup(),s=g.state
  g.applyPoison16(5)
  assert.equal(s.poison,4)
  for(let i=0;i<12;i++)g.tickPoison16(true)
  assert.deepEqual([s.poisonSeconds,s.hp],[425,20])
  g.advanceClock21(7)
  assert.equal(s.poisonSeconds,5)
  g.tickPoison16(true)
  assert.deepEqual([s.poison,s.hp,s.poisonSeconds],[2,19,495])
  const r=setup(structuredClone(s))
  r.advanceClock21(9)
  assert.deepEqual([r.state.poison,r.state.hp],[0,18])
  assert.equal(g.state.hp,19)
})
test('emergency stop wakes the player before the first recovery interval',()=>{
  const g=setup({hp:6,poison:4})
  const report=g.restAlarm2274(360)
  assert.deepEqual([report.elapsed,report.interrupted,report.healed,g.state.hp],[9,true,0,5])
})
test('complete rest intervals, individual companion rates, no healing by ordinary waiting',()=>{
  const cp={hp:10,maxHP:20,healingRate:3},dead={hp:0,maxHP:20,dead:true},down={hp:0,maxHP:20,downed:true}
  const g=setup({traits:['fastMetabolism'],companion:cp,party:[cp,dead,down]})
  g.advanceClock21(180)
  g.restAlarm2274(120)
  assert.deepEqual([g.state.hp,cp.hp],[20,10])
  g.restAlarm2274(60)
  assert.deepEqual([g.state.hp,cp.hp,dead.hp,down.hp],[24,13,0,0])
  g.state.hp=g.state.maxHP
  assert.equal(g.restAlarm2274(0,'self').elapsed,0)
  assert.equal(g.restAlarm2274(0,'party').elapsed,540)
  assert.equal(cp.hp,20)
  assert.equal(g.restAlarm2274(0,'party').elapsed,0)
})
test('antidote removes 25 poison now, then 25 twice, without adding HP',()=>{
  const g=setup({bag:{antidote:1},poison:70}),s=g.state
  g.useChem2274('antidote')
  assert.deepEqual([s.hp,s.poison],[20,45])
  g.advanceClock21(1)
  assert.equal(s.poison,20)
  g.advanceClock21(1)
  assert.deepEqual([s.hp,s.poison,s.antidoteSeconds.length],[20,0,0])
})
test('Stimpak rolls both endpoints, Super Stimpak never cures poison and costs 3 then 6 HP',()=>{
  const g=setup({bag:{super:1},poison:4}),s=g.state
  assert.equal(g.medicalGain2274(g.goods.shot,s,()=>0),10)
  assert.equal(g.medicalGain2274(g.goods.shot,s,()=>0.999),20)
  assert.equal(g.medicalGain2274(g.goods.shot,{hp:17,maxHP:20}),3)
  g.consume(s,'super')
  assert.deepEqual([s.hp,s.poison],[95,4])
  for(let i=0;i<11;i++)g.tickSuperStimpak2274(0,true)
  assert.equal(s.hp,95)
  g.tickSuperStimpak2274(0,true)
  assert.equal(s.hp,92)
  g.advanceClock21(1)
  assert.deepEqual([s.hp,s.superBacklash.length],[86,0])
})
test('RadAway has two absolute deadlines and Rad-X decays in halves',()=>{
  const g=setup({bag:{radAway:1,radX:2},rads:250}),s=g.state
  g.useChem2274('radAway')
  assert.equal(s.rads,225)
  g.advanceClock21(119)
  assert.equal(s.rads,225)
  g.advanceClock21(1)
  assert.equal(s.rads,175)
  g.advanceClock21(120)
  assert.equal(s.rads,100)
  g.useChem2274('radX')
  assert.equal(g.radResist2274(),62)
  g.advanceClock21(720)
  g.useChem2274('radX')
  assert.equal(g.radResist2274(),95)
  for(const value of [87,62,37,12]){
    g.advanceClock21(720)
    assert.equal(g.radResist2274(),value)
  }
})
test('Chem Resistant halves treatment delays, not dose strength',()=>{
  const g=setup({bag:{radAway:1,super:1},rads:250,traits:['chemResistant']})
  g.useChem2274('radAway')
  g.consume(g.state,'super')
  g.advanceClock21(1)
  assert.equal(g.state.hp,86)
  g.advanceClock21(59)
  assert.equal(g.state.rads,175)
  g.advanceClock21(60)
  assert.equal(g.state.rads,100)
})
test('a high dose alone never causes passive hourly damage across short clock operations',()=>{
  const a=setup({hp:100,rads:1000}),b=setup({hp:100,rads:1000})
  for(let n=0;n<60;n++)a.advanceClock21(1)
  b.advanceClock21(60)
  assert.equal(a.state.hp,100)
  assert.equal(a.state.hp,b.state.hp)
})
test('CE carrying weight rounds loose and loaded boxes separately and never duplicates one magazine',()=>{
  const g=setup({bag:{pistol:2,ammo:25,power:2,super:1},rounds:7,ammoType:'ammo'})
  assert.equal(g.totalWeight21(),6+2+84+1+1)
  assert.equal(g.stackWeight('pistol',2),6)
  const cp={bag:{ripper:1,smallCell:1},weapons:{ripper:{rounds:30,ammoType:'smallCell'}}}
  assert.equal(g.totalWeight21(cp),2+3+3)
  cp.weapons.ripper.rounds=0
  cp.bag.smallCell=31
  assert.equal(g.totalWeight21(cp),2+3)
})
test('armor resistance and fractional radiation mitigation follow perk and critter rules',()=>{
  const g=setup({armor:'combat'})
  assert.equal(g.radResist2274(),32)
  assert.equal(g.applyRadiation2274(2),2)
  g.state.armor='power'
  assert.equal(g.radResist2274(),42)
  assert.equal(g.applyRadiation2274(10),6)
  assert.equal(g.state.rads,8)
})
