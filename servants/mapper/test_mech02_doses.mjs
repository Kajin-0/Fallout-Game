import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {setup} from './test_medical_clock_fixture.mjs'
import {validTreatmentTimers} from './saves.mjs'
const zeros=[0,0,0,0,0,0,0,0,0],keys=['ap','st','pe','ag','en','in','ch','dr','crit']
const vector=g=>keys.map(k=>g.chemMod2274(k))
const stages=[
  ['jet',5,1440,[2,1,1,0,0,0,0,0,0],[-2,-3,-3,0,0,0,0,0,0]],
  ['buffout',360,1080,[0,2,0,2,3,0,0,0,0],[0,-2,0,-2,-1,0,0,0,0]],
  ['psycho',240,480,[0,0,0,3,0,-3,0,50,0],[0,0,0,0,0,-2,0,25,0]],
  ['mentats',1440,5760,[0,0,2,0,0,2,1,0,0],[0,0,-2,0,0,-2,-2,0,0]],
  ['beer',30,0,[0,0,-1,0,0,0,0,0,0],zeros],
  ['gammaGulpBeer',30,0,[0,0,-1,0,0,0,0,0,0].slice(0,9),zeros],
  ['roentgenRum',30,0,[0,0,-2,0,0,0,0,0,0],zeros],
  ['rotGut',30,0,[0,0,-2,0,0,0,0,0,0],zeros]
]
const facts=(g,id)=>[vector(g),g.state.hp,g.state.bag[id]||0,!!g.state.chems.addicted[id]]
function cold(g){
  assert(validTreatmentTimers(g.state))
  return setup(JSON.parse(JSON.stringify(g.state)))
}
test('P14.04–05 two cumulative stages from ingestion. Exact ticks, actor, HP, inventory, risk and next due over reloads',()=>{
  for(const [id,first,last,a,b] of stages)for(const half of [false,true]){
    let g=setup({clockTick:399,bag:{[id]:2},traits:half?['chemResistant']:[]})
    const start=g.gameTicks2274(),rate=half?300:600
    assert(g.useChem2274(id,()=>.99))
    assert.deepEqual(facts(g,id),[a,20,1,false])
    assert(g.activeChemSummary2274().active[0].includes(g.goods[id].name))
    for(const [at,x,y] of [[first,a,b],...last?[[last,b,zeros]]:[]]){
      const e=g.state.events2274[0]
      assert.deepEqual([e.owner,e.data.item,e.due],['@player',id,start+rate*at])
      g.advanceTicks2274(e.due-g.gameTicks2274()-1)
      assert.deepEqual(facts(g,id),[x,20,1,false])
      const h=cold(g)
      h.advanceTicks2274(1);assert.deepEqual(facts(h,id),[y,20,1,false])
      g=cold(h);g.advanceTicks2274(1);assert.deepEqual(facts(g,id),[y,20,1,false])
    }
    assert.equal(g.state.chems.doses.length,0);assert(!g.state.chems.active[id]);assert.equal(g.activeChemSummary2274().active.length,0)
  }
})
test('P14.05 existing low-intelligence dialogue and a high gate use current Mentats, never a permanent change',()=>{
  const script=readFileSync(new URL('../data/dialogs.js',import.meta.url),'utf8')
  const g=setup({profile:{intelligence:5,endurance:6},bag:{mentats:1}})
  const core=readFileSync(new URL('../engine/core.js',import.meta.url),'utf8')
  vm.runInContext(core.slice(core.indexOf('function dialogueStat2274('),core.indexOf('function hasPerk2274(')),g)
  vm.runInContext(script.slice(script.indexOf('  function hasStat('),script.indexOf('  const verdicts =')),g)
  const check=(high,low)=>assert.deepEqual([g.hasStat('IN',7),g.isLowInt(),g.state.profile.intelligence],[high,low,5])
  check(false,false);g.useChem2274('mentats',()=>.99);check(true,false)
  g.advanceClock21(1440);check(false,true)
  g.state.perks=['smoothTalker']
  check(false,false)
  g.advanceClock21(4320);check(false,false)
  g.state.perks.push('smoothTalker')
  check(true,false)
})
test('P14.06 risk boundary, fractional rounding, delayed withdrawal effects and independent traits',()=>{
  for(const [id,risk,onset,penalty] of [['jet',50,2880,{ap:-1,st:-1,pe:-1}],['buffout',25,2880,{st:-2,ag:-3,en:-2}],
    ['mentats',15,10080,{in:-3,ag:-2}],['psycho',20,10080,{in:-2}],['radAway',10,14400,{radRes:-20}],['soda',10,30,{}]])
  for(const [traits,perk,mult] of [[[],0,1],[['chemReliant'],0,2],[['chemResistant'],0,.5],[['chemResistant','chemReliant'],0,1],[[],1,.5],[['chemReliant'],1,1]]){
    const limit=Math.floor(risk*mult)
    for(const [draw,hooked] of [[(limit-1)/100,true],[limit/100,false]]){
      if(draw>=1)continue
      const g=setup({bag:{[id]:1},traits,clockTick:37}),s=g.state
      g.perkRank2274=k=>k==='flowerChild'?perk:0
      assert.equal(g.addictionRisk2274(g.doseSpec2274(id)),limit)
      if(id==='soda')g.takeDose2274(id,s,s,()=>draw)
      else g.useChem2274(id,()=>draw)
      assert.equal(!!s.chems.addicted[id],hooked,id+' '+draw+' '+traits)
      if(!hooked)continue
      g.advanceTicks2274(onset*600-1);assert.equal(s.chems.withdrawal[id],'waiting')
      assert.deepEqual(vector(g),zeros);assert.equal(g.chemMod2274('radRes'),0)
      g.advanceTicks2274(1);assert.equal(s.chems.withdrawal[id],'active')
      for(const k of [...keys,'radRes'])assert.equal(g.chemMod2274(k),penalty[k]||0)
      assert(validTreatmentTimers(s))
      const duration=10080*600/(traits.includes('chemReliant')?2:1)/(perk?2:1)
      g.advanceTicks2274(duration-1);assert(s.chems.addicted[id]);g.advanceTicks2274(1)
      assert.equal(!!s.chems.addicted[id],id==='jet')
      assert(validTreatmentTimers(s))
    }
  }
})
test('P14.06 two simultaneous Jet doses, consumed ineffective third, new high, redose after withdrawal and exact antidote',()=>{
  let g=setup({bag:{jet:5,jetAntidote:1,mentats:1}}),s=g.state
  const jet=()=>assert(g.useChem2274('jet',()=>0))
  jet();jet();jet()
  assert.equal(s.bag.jet,2);assert.equal(s.chems.doses.length,2)
  assert.equal(s.events2274.filter(e=>e.kind==='chem').length,4)
  assert.equal(s.events2274.filter(e=>e.kind==='withdrawal').length,1)
  assert.deepEqual(vector(g).slice(0,3),[4,2,2])
  g.advanceClock21(5);jet()
  assert.deepEqual(vector(g).slice(0,3),[-2,-5,-5]);assert.equal(s.bag.jet,1)
  g=cold(g);s=g.state;g.advanceClock21(2880)
  assert.deepEqual(vector(g).slice(0,3),[-1,-1,-1])
  g.useChem2274('mentats',()=>0);assert.equal(g.cureAddiction2274(),1)
  assert(s.chems.addicted.jet);assert(!s.chems.addicted.mentats)
  jet();assert.equal(g.chemMod2274('ap'),2)
  assert.equal(s.chems.withdrawal.jet,'waiting');assert.equal(s.events2274.filter(e=>e.kind==='withdrawal').length,1)
  g.useChem2274('jetAntidote');assert.equal(g.chemMod2274('ap'),2)
  g.advanceClock21(10080);assert.deepEqual(vector(g),zeros);assert(!s.chems.addicted.jet)
  assert.equal(s.events2274.length,0);assert(validTreatmentTimers(s))
})
test('P14.04–06 reject forged deadlines, owners, extra or missing dose events, invalid recovery and withdrawal',()=>{
  const g=setup({bag:{jet:1},rads:200})
  g.useChem2274('jet',()=>0);g.checkRadiation2274(g.state,()=>0)
  assert(validTreatmentTimers(g.state))
  for(const fn of [s=>s.events2274.shift(),s=>s.chems.doses[0].until++,s=>s.chems.doses.push(s.chems.doses[0]),
    s=>s.events2274[0].owner='@party/bex',s=>s.events2274[0].data.item='beer',s=>s.exposure.pending=7,
    s=>s.chems.withdrawal.jet='active',s=>s.exposure.onset++,s=>s.events2274.pop()]){
    const copy=structuredClone(g.state);fn(copy);assert(!validTreatmentTimers(copy))
  }
  const old=setup({hp:50,maxHP:40,chems:{active:{buffout:610},tempHP:{buffout:15},addicted:{}}})
  assert.equal(old.chemMod2274('st'),2);old.advanceClock21(10)
  assert.equal(old.state.hp,35);assert.equal(old.chemMod2274('st'),0)
})
test('P14.07 exact subminute RadAway and Rad-X with offset cures, poison clock and resistance',()=>{
  const g=setup({rads:330,clockTick:583,bag:{radAway:2,radX:1,antidote:1}})
  g.useChem2274('radAway',()=>.99);g.advanceTicks2274(50);g.useChem2274('radAway',()=>.99)
  g.advanceTicks2274(120*600-51);assert.equal(g.state.rads,280)
  g.advanceTicks2274(1);assert.equal(g.state.rads,230);g.advanceTicks2274(50);assert.equal(g.state.rads,180)
  g.advanceTicks2274(120*600-50);assert.equal(g.state.rads,105);g.advanceTicks2274(50);assert.equal(g.state.rads,30)
  g.useChem2274('radX');g.advanceTicks2274(1440*600-1);assert.equal(g.chemMod2274('radRes'),50)
  g.advanceTicks2274(1);assert.equal(g.chemMod2274('radRes'),25);g.advanceClock21(1440);assert.equal(g.chemMod2274('radRes'),0)
  for(const v of [1,2,55,100])assert.equal(g.poisonDelay2274(v),505-5*v)
  g.state.poison=10;g.state.poisonSeconds=455
  g.advanceClock21(455/60);assert.equal(g.state.hp,19);assert.equal(g.state.poison,8)
  g.useChem2274('antidote');assert.equal(g.state.poison,0)
})
test('P14.08 all edible goods, benefits, surviving delayed fruit and powder, no transferred effect',()=>{
  const g=setup({bag:{mutatedFruit:1,healingPowder:1},clockTick:50}),s=g.state
  const foods=Object.entries(g.goods).filter(([,v])=>v.heal).map(([id])=>id).sort()
  assert.deepEqual(foods,['shot','super','soda','healingPowder','iguanaOnAStick','mutatedFruit','meatJerky','boxOfNoodles','cheezyPoofs'].sort())
  for(const [id,a,b] of [['soda',5,5],['mutatedFruit',1,4],['healingPowder',8,18],['iguanaOnAStick',5,5],
      ['meatJerky',4,4],['boxOfNoodles',4,4],['cheezyPoofs',3,3]]){
    assert.equal(g.medicalGain2274(g.goods[id],s,()=>0),a);assert.equal(g.medicalGain2274(g.goods[id],s,()=>.9999),b)
  }
  g.consume(s,'mutatedFruit');g.consume(s,'healingPowder')
  assert.equal(g.chemMod2274('pe'),-1);assert.equal(s.rads||0,0)
  const h=cold(g);h.advanceClock21(120);assert.equal(h.state.rads,1)
  h.advanceClock21(240);assert.equal(h.chemMod2274('pe'),0)
  h.advanceClock21(120);assert.equal(h.state.rads,2);assert.equal(h.state.events2274.length,0)
  const patient={id:'B',key:'place:B',hp:10,perception:6}
  h.state.npcCombat={[patient.key]:patient}
  h.takeDose2274('healingPowder',patient);assert.equal(patient.perception,5);assert.equal(h.chemMod2274('pe'),0)
  const saved=cold(h);saved.advanceClock21(360)
  assert.equal(saved.state.npcCombat[patient.key].perception,6)
  assert.equal(saved.state.events2274.length,0)
})
