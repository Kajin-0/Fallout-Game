import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {decide} from './road_tactics.mjs'
import {expend,refill} from './tactics.mjs'
const m=readFileSync(new URL('../engine/modules.js',import.meta.url),'utf8')
function section(start,end){
  const i=m.indexOf(start),j=m.indexOf(end,i+1)
  assert(i>=0&&j>i,start);return m.slice(i,j)
}
const script=new vm.Script([
  section('const behaviour2274=','function roadsideAction('),
  section('function burstShares2274(','function spray2274('),
  section('function localRange(','function soundRange2274('),
  section('function combatDice2274(','function attackRoll2274('),
  section('function armLocked(','function energyShotLife2274('),
  section('function emptyLoad2274(','function loadIndex2274(')
].join('\n'))
const actor=(n,props={})=>({x:n*84,y:0,dead:false,hp:40,maxHP:40,...props})
function setup(){
  const source=actor(0,{weapon:'smg',rounds:0,skill:70,loot:{smg:1,pike:1},hostile:true})
  const player=actor(4),state={combat:{round:3,guard:0},hp:30}
  const goods={smg:{minST:4,weapon:{range:20,burst:10,ap:5,burstAp:6,capacity:30,ammo:['JHP','AP'],skill:'smallGuns'}},
    rifle:{minST:7,weapon:{range:20,twoHanded:true,capacity:8,ammo:['AP'],skill:'smallGuns'}},
    pike:{weapon:{capacity:0,range:2,skill:'meleeWeapons'}}}
  const w=vm.createContext({goods,source,state,player,traceChannel:()=>false,
    combatId2274:t=>t===player?'@player':t.id,magazineCapacity18:w=>w?.capacity||0,
    crippledArmCount2274:e=>e.arms||0,allCompanions2274:()=>[],
    Rules:{npcAttack:(e,ac,t,rng,o)=>{assert(o.preview);return {odds:e.skill-ac-(o.part==='head'?40:0)}}}})
  w.window=w;script.runInContext(w);return w
}
test('P09.01–03 no implicit ammo after empty pickup, reload, change back, fire or disarm',()=>{
  const w=setup(),a=w.source,gun=w.goods.smg.weapon
  w.stowEnemyWeapon2274(a)
  assert(!refill(a,gun))
  assert.equal(w.bestBackup2274(a,6),'pike')
  assert(w.drawEnemyWeapon2274(a,'smg',{rounds:0,ammoType:'AP'}))
  assert.equal(a.rounds,0);assert(!w.npcChoice2274(a,w.player,10))
  a.loot.AP=6
  assert.equal(refill(a,gun),6)
  assert(!w.npcChoice2274(a,w.player,4))
  assert.equal(w.npcChoice2274(a,w.player,5).cost,5)
  assert(!w.npcChoice2274(a,w.player,5,true))
  assert.equal(w.npcChoice2274(a,w.player,6,true).cost,6)
  assert.equal(expend(a,gun).shots,1)
  assert(w.drawEnemyWeapon2274(a,'pike'))
  assert.equal(a.weapons.smg.rounds,5)
  assert(w.drawEnemyWeapon2274(a,'smg'));assert(!a.weapons.smg)
  assert.equal(a.fieldAmmo,'AP');assert.equal(expend(a,gun,true).shots,5)
  assert.equal(refill(a,gun),0)
  assert.deepEqual(a.loot,{smg:1,pike:1});assert.equal(a.rounds,0)
  a.loot.AP=5;a.loot.rifle=1
  assert.equal(w.weaponScore2274({...a,arms:1},'rifle',4),-Infinity)
  assert.equal(w.weaponScore2274({...a,strength:1},'rifle',4),-Infinity)
  assert.equal(w.weaponScore2274({...a,isDog:true},'smg',4),-Infinity)
  assert.equal(w.weaponScore2274({...a,arms:2},'smg',4),-Infinity)
})
test('P09.04 profile, IN, minimum odds and charge for an aimed attack',()=>{
  const w=setup(),e=w.source
  Object.assign(e,{rounds:10,skill:75,intelligence:5,faction:'vcSecurity'})
  assert.equal(w.npcChoice2274(e,w.player,6,false,()=>0).part,'head')
  assert.equal(w.npcChoice2274(e,w.player,5,false,()=>0).part,'body')
  w.state.combatDifficulty=0
  assert.equal(w.npcChoice2274(e,w.player,6,false,()=>0).part,'body')
  w.state.combatDifficulty=1;e.skill=35
  assert.equal(w.npcChoice2274(e,w.player,6,false,()=>0).part,'body')
  e.faction='scavenger';assert(!w.npcChoice2274(e,w.player,7,false,()=>0))
  e.flee=true;assert.equal(w.behaviourFor2274(e).call,20)
  assert.equal(w.behaviourFor2274({...e,isRat:true}).min,0)
})
test('P09.05 six runaway settings and loss of sight use strict health cutoffs',()=>{
  const w=setup(),a=w.source
  for(const [runAway,expected] of Object.entries({coward:40,finger_hurts:30,bleeding:24,not_feeling_good:16,tourniquet:10,never:0})){
    a.runAway=runAway
    const min=w.minimumHealth2274(a)
    assert.equal(min,expected)
    const plan=hp=>decide({a:{...a,hp,minHP:min},visible:[],all:[],spec:t=>t})
    assert(!plan(min))
    if(min)assert(plan(min-1).withdraw)
  }
})
test('P09.06–08 a door keeps the last cell, dead marks cannot update it, safe and reckless lanes differ',()=>{
  const w=setup(),a=w.source,t=w.player,gun=w.goods.smg.weapon
  assert(w.observeTarget2274(a,t));const before={...a.investigate}
  t.x+=84;w.traceChannel=()=>true
  assert(!w.observeTarget2274(a,t))
  assert.deepEqual({...a.investigate},before)
  w.traceChannel=()=>false
  assert(!w.observeTarget2274(a,actor(3,{dead:true})))
  assert(w.observeTarget2274(a,t));assert.equal(a.investigate.x,t.x)
  const ally=actor(2,{hostile:true})
  w.rocketPeople=()=>[a,t,ally]
  assert(w.riskyLane2274(a,t,gun,true))
  a.reckless=true;assert(!w.riskyLane2274(a,t,gun,true))
  a.reckless=false;ally.y=220
  assert(!w.riskyLane2274(a,t,gun,false))
  assert(w.riskyLane2274(a,t,{capacity:1,aoe:5},false))
})
