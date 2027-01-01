import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const code=f=>readFileSync(new URL('../engine/'+f,import.meta.url),'utf8')
const modules=code('modules.js'),core=code('core.js')
function body(name,s=core,indent=''){
  const start=s.indexOf('function '+name+'('),end=s.indexOf('\n'+indent+'}',start)
  assert(start>=0&&end>start,name);return s.slice(start,end+2+indent.length)
}
const setup=()=>{
  const player={},ally={},state={party:[ally]},g={state,window:{},player,ally}
  vm.runInNewContext([body('sequenceOrder2274',modules),body('generalSkillMod2274'),
    ...['attackOdds2274','targetLight2274','darkPenalty2274','combatSettings2274'].map(k=>body(k)),
    body('normalDamage',modules,'  ')].join('\n'),g)
  return g
}
test('P06.01–02 opening pair once, stable ties, delayed joins and deaths',()=>{
  const {sequenceOrder2274:order}=setup()
  const rows=[['@player',8,8],['raider',12,5],['ally',12,8],['rival',12,5]].map(([id,sequence,luck])=>({id,sequence,luck}))
  for(const opening of [['@player','raider'],['raider','@player'],['ally','raider'],['raider','rival']])
    assert.deepEqual([...order(rows,opening)],[...new Set([...opening,'@player'])])
  assert.deepEqual([...order(rows)],['ally','raider','rival','@player'])
  rows[2].alive=false;rows.push({id:'joiner',sequence:11,luck:10})
  assert.deepEqual([...order(rows)],['raider','rival','joiner','@player'])
  rows[2].alive=true
  assert.deepEqual([...order([...rows,rows[2]])],['ally','raider','rival','joiner','@player'])
})
test('P06.03 light at the target, exact light limits, flare and Night Sight',()=>{
  const g=setup()
  for(const [value,lo,hi] of [[26214,40,25],[39321,25,10],[52428,10,0]]){
    for(const i of [-1,0,1])assert.equal(g.darkPenalty2274(value+i),i===1?hi:lo)
  }
  const mark={lightIntensity:25000}
  g.window.isLitByFlare2274=t=>t===g.player
  assert.equal(g.targetLight2274(mark),25000)
  assert.equal(g.targetLight2274(mark,{perk:'Night Sight'}),65536)
  g.window.isLitByFlare2274=t=>t===mark
  assert.equal(g.targetLight2274(mark),65536)
  g.window.isLitByFlare2274=()=>false;g.perkRank2274=()=>1
  assert.equal(g.targetLight2274(mark),38107)
  assert.equal(g.attackOdds2274({mine:false,light:1,skill:70}),70)
})
test('P06.04 scoped close penalty, PE, armor, intervening actors, Handling, range and raw trace',()=>{
  const g=setup(),o={skill:70,ranged:true,mine:true,pe:5,range:7,maxRange:15,strength:4}
  const odds=v=>g.attackOdds2274({...o,...v})
  assert.equal(odds({perk:'Scope Range'}),10)
  assert.equal(odds({range:8,perk:'Scope Range'}),95)
  assert.equal(odds({range:15}),34)
  assert.equal(odds({range:16}),0)
  assert.equal(odds({range:12,pe:7}),62)
  assert.equal(odds({range:12,mine:false}),62)
  assert.equal(odds({range:12,blind:true}),0)
  const trace=[]
  // 70 − 4 − 10 − 20 − 4 − 30 + 40 = 42
  assert.equal(g.attackOdds2274({...o,bodies:1,minST:8,handling:true,ac:8,ammoAC:-4,aim:30,prone:true},trace),42)
  assert.equal(trace.at(-1).total,42)
  assert.deepEqual(trace.map(t=>t.key),['skill','range','bodies','cover','handed','strength','accurate','armor','location','size','light','blind','prone','difficulty'])
})
test('P06.05–06 game skills and hostile scaling only, damage rounded before defenses',()=>{
  const g=setup()
  for(const d of [0,1,2]){
    g.state.gameDifficulty=d
    assert.equal(g.generalSkillMod2274('science'),[20,0,-10][d])
    assert.equal(g.generalSkillMod2274('smallGuns'),0)
    assert.equal(g.combatSettings2274({}).hit,0)
    g.state.combatDifficulty=d
    const foe=g.combatSettings2274({})
    assert.equal(foe.hit,[-20,0,20][d])
    for(const actor of [g.player,g.ally,g.state])assert.deepEqual(Object.values(g.combatSettings2274(actor)),[0,100])
    assert.equal(g.normalDamage(13,{dt:3,dr:20},{difficulty:foe.damage}),[5,8,11][d])
    delete g.state.combatDifficulty
  }
})
