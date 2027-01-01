import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'
import {matches} from './ledger.mjs'
import {validTreatmentTimers} from './saves.mjs'
const core=readFileSync(new URL('../engine/core.js',import.meta.url),'utf8')
const dry=JSON.parse(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'))
const noop=()=>{}
function block(a,b){
  const i=core.indexOf(a),j=core.indexOf(b,i+1);assert(i>=0&&j>i,a);return core.slice(i,j)
}
const script=new vm.Script([
  block('function generalSkillMod2274(','function baseStrength2274('),
  block('window.fo2CanSee2274 =','function rollMeter16('),
  block('function sneakInterval2274(','const HEAVY_MODES16'),
  block('function gameTicks2274(','function nextTick2274('),
  block('function wantsRun16(','function wireYardControls16('),
  block('function targetLight2274(','function combatSettings2274(')
].join('\n'))
function run(){
  const state={clockMin:600,clockTick:17,perks:[],sneak:true,profile:{luck:5,skills:{sneak:65,steal:99,speech:45}}}
  const g=vm.createContext({state,player:{x:420,y:0},toward:()=>0,inBattle:()=>false,traceChannel:()=>null,HEX_DX:84,
    localRange:(a,b)=>Math.abs(a.x-b.x)/84,soundRange2274:(a,b)=>Math.abs(a.x-b.x)/84,
    CharacterStats:{open:s=>({skills:Object.entries(s.profile.skills).map(([id,value])=>({id,value}))})},
    hasPerk2274:id=>state.perks.includes(id),perkRank2274:id=>+state.perks.includes(id),
    isLimbCrippled2274:()=>false,renderStatus16:noop,update:noop,isOverloaded21:()=>false})
  g.window=g;script.runInContext(g);return g
}
test('P11.01 signed chance, exact margin, critical draw and separate steal limit',()=>{
  const g=run()
  for(const chance of [-5,0,5,95,96,100,105])for(const roll of [1,5,95,96,100]){
    let n=0
    const r=g.skillRoll16('speech',chance-45,()=>{n++;return (roll-.5)/100})
    assert.equal(r.ok,roll<=chance)
    assert.equal(r.margin,chance-roll);assert(!r.critical);assert.equal(n,1)
  }
  assert.equal(g.attemptSkill2274('steal',15,()=>.95).chance,95)
  g.state.clockMin=1440
  for(const [roll,second,crit] of [[35,6,true],[35,7,false],[95,5,true],[95,6,false]]){
    const tape=[roll,second]
    const result=g.skillRoll16('speech',0,()=>(tape.shift()-.5)/100)
    assert.equal(result.critical,crit);assert.equal(tape.length,0)
  }
})
test('P11.04–05 the stored roll controls the same observer and persists at tick precision',()=>{
  const g=run(),s=g.state,o={x:0,y:0,dir:0,perception:3}
  for(const [rating,expected] of [[80,600],[81,400],[100,400],[101,300],[135,300],[136,200],[170,200],[171,150],[200,150],[201,120],[250,120],[251,100]]){
    assert.equal(g.sneakInterval2274(rating,false),expected)
    assert.equal(g.sneakInterval2274(rating,true),600)
  }
  for(const [r,sight,radius] of [[.64,false,3],[.65,true,10]]){
    g.checkSneak2274(()=>r)
    const saved=structuredClone(s)
    assert(validTreatmentTimers(saved));assert.equal(saved.sneakDue,360617)
    g.resumeSneak2274(saved);assert.deepEqual(saved,structuredClone(s))
    assert.equal(g.fo2PerceptionRadius2274(o),radius)
    assert.equal(g.fo2WithinPerception2274(o),sight)
  }
  o.dir=3;assert.equal(g.fo2PerceptionRadius2274(o),2);assert.equal(g.fo2PerceptionRadius2274(o,g.player,{inCombat:true}),4)
  g.player.x=84;o.blind=true
  assert(!g.fo2WithinPerception2274(o));assert(g.fo2Heard2274(o))
  o.blind=false;g.traceChannel=(a,b,k)=>k==='sound'?{opacity:.5}:true
  assert(!g.fo2WithinPerception2274(o));assert(g.fo2Heard2274(o))
  s.profile.skills.sneak=121;g.checkSneak2274(()=>.9)
  assert.equal(g.sneakRadius2274(20),4)
  assert(!validTreatmentTimers({...s,sneakDue:-1}))
})
test('P11.06 Ghost follows the strict raw tile threshold and Silent Running only preserves a legal run',()=>{
  const g=run(),s=g.state
  s.perks=['ghost','nightVision']
  for(const [n,skill] of [[45874,65],[45875,65],[45876,85],[16384,65],[65536,85]]){
    g.player.lightIntensity=n;assert.equal(g.skillVal16('sneak'),skill)
  }
  g.player.lightIntensity=1;g.isLitByFlare2274=()=>true;assert.equal(g.skillVal16('sneak'),85)
  s.perks.push('silentRunning');g.checkSneak2274(()=>.1)
  assert(g.wantsRun16(true)&&s.sneak)
  s.perks=[];g.isOverloaded21=()=>true;assert(!g.wantsRun16(true)&&s.sneak)
  g.isOverloaded21=()=>false;assert(g.wantsRun16(true)&&!s.sneak);assert.equal(s.sneakDue,undefined)
})
test('P11.08 the authored Dry Wells barrel option checks Speech 45 without a draw',()=>{
  const g=run(),s=g.state
  const test=Object.values(dry.dialogues).flatMap(d=>Object.values(d.nodes||{}))
    .flatMap(n=>n.choices||[]).find(c=>c.apply?.set?.ceiling&&c.test?.skills?.speech===45)?.test
  assert(test)
  let draws=0
  g.Math={...Math,random:()=>{draws++;return .44},min:Math.min,floor:Math.floor}
  assert(matches({visit:{},api:{state:s,skill:g.skillVal16}},test));assert.equal(draws,0)
  assert.equal(g.skillRoll16('speech').roll,45);assert.equal(draws,1)
})
