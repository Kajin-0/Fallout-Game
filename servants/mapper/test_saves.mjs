import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {initialState,localState} from './session.mjs'
import {station} from './specimen.mjs'
import {snapshot,decodeSave,hydrate,repository} from './saves.mjs'
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
const root=station(reg),map=X.page(root),visit=initialState(root),r=localState(visit)
const world=JSON.stringify(root)
r.visits=1
const point=W.hex(map,...map.spawn)
const npc={x:579,y:608,dir:2,dead:false,hp:33,hostile:false,loot:{ammo:2},caps:0}
const state={hp:58,maxHP:90,active:0,baseStrength:5,levelUps:0,xpEarned:0,ac:10,dt:0,dr:0,appearance:'B',poison:0,
  doctorUses:2,firstAidUses:3,clockMin:960,armor:null,hands:['pistol',null],reserved:[1,0],
  bag:{pistol:1,shot:1},caps:36,rounds:5,gunMode:0,ammoType:'ammo',traits:[],perks:[],chems:{active:{},addicted:{}},drops:[],traps:[],
  profile:{strength:5,agility:10,level:5},merchants:{'stall-engineer':{caps:35,bag:{ammo:3}}},npcCombat:{'mapper-apron:engineer':npc}}
const s={map,visit,root,seenDeaths(){},api:{free:()=>true,state,player:{cell:point,dir:-1,row:0}}}
const fresh=snapshot(s,10)
const results={passed:0,refused:0,recovery:0}
const decode=data=>decodeSave(JSON.stringify(data),root,reg)
const area=v=>v.visit.regions.apron
const t=v=>area(v).actors.engineer
const region=v=>{v.visit.here='turbine';localState(v.visit).visits=1}
const mutate=fn=>{const v=structuredClone(fresh);fn(v);return v}
function legal(label,fn){
  const v=mutate(fn)
  assert.deepEqual(decode(v),v,label)
  results.passed++
  console.log('PASS round trip ·',label)
}
function refuse(label,fn){
  assert.throws(()=>decode(mutate(fn)),Error,label)
  results.refused++
  console.log('PASS rejected ·',label)
}
legal('closed cage, merchant, equipped pistol',()=>{})
const cycle={_baseCaps:55,_baseBag:{ammo:5},_lastRestockMin:600}
const stall={...state.merchants['stall-engineer'],...cycle}
const saved=decode(snapshot({...s,api:{...s.api,state:{...state,merchants:{'stall-engineer':stall}}}},10))
assert.deepEqual(saved.shops.engineer,stall)
const loaded={root,visit:saved.visit,api:{state:{merchants:{}}}}
hydrate(loaded,saved)
const restored=loaded.api.state.merchants['stall-engineer']
assert.deepEqual(restored,{...stall,name:restored.name,barter:restored.barter})
restored.bag.ammo--
assert.equal(restored._baseBag.ammo,5)
assert.equal(saved.shops.engineer.bag.ammo,3)
assert.equal(loaded.api.state.clockMin,960)
legal('active restock clock and original reserves',v=>Object.assign(v.shops.engineer,cycle))
refuse('partial restock data',v=>v.shops.engineer._baseCaps=55)
refuse('future restock',v=>Object.assign(v.shops.engineer,cycle,{_lastRestockMin:v.visit.minute+1}))
refuse('invalid restock item',v=>Object.assign(v.shops.engineer,cycle,{_baseBag:{counterfeit:3}}))
refuse('negative reserve',v=>Object.assign(v.shops.engineer,cycle,{_baseCaps:-1}))
legal('basement arrival',region)
legal('revisit after latch and storage use',v=>{
  region(v);v.visit.here='apron';area(v).visits=2
  area(v).doors.storage={open:true,locked:false}
  area(v).unlocked.locker=true
  area(v).containers.locker={bag:{},tokens:{},caps:0,opened:true}
})
legal('stock split and cash',v=>area(v).containers.locker={bag:{rope:1},tokens:{},caps:2,opened:false})
legal('recipe pocket',v=>{v.visit.tokens={seal:1,cage:1};v.visit.rewards={case:true}})
legal('paid, merchant bought shotgun shells',v=>{v.hero.caps=15;v.shops.engineer={bag:{shells12:5},caps:56}})
legal('arm injury and poisoning',v=>Object.assign(v.hero,{poison:12,crippled:'arm'}))
assert.equal(decode(snapshot({...s,api:{...s.api,state:{...state,rads:73}}},12)).hero.rads,73)
legal('radiation left after one treatment',v=>v.hero.rads=23)
const timers={poison:4,poisonSeconds:15,antidoteSeconds:[45,105],radiationMinutes:30,
  radFlush:[{at:1000,amount:50}],superBacklash:[{targetKey:'player',seconds:55,dmg:3}]}
const queued=decode(snapshot({...s,api:{...s.api,state:{...state,...timers}}},12))
for(const [k,v] of Object.entries(timers))assert.deepEqual(queued.hero[k],v)
legal('legacy delayed doses',v=>Object.assign(v.hero,{radFlush:[{at:1000,amount:40}],superBacklash:[{targetKey:'player',atMin:961,turns:2,dmg:3}]}))
refuse('out-of-order antidote',v=>v.hero.antidoteSeconds=[120,60])
refuse('invalid future dose',v=>v.hero.superBacklash=[{targetKey:'player',seconds:0,dmg:3}])
refuse('negative venom delay',v=>v.hero.poisonSeconds=-1)
refuse('negative radiation exposure',v=>v.hero.rads=-10)
legal('stowed rifle and alternate ammo',v=>{v.hero.bag.huntingRifle=1;v.hero.weapons={huntingRifle:{rounds:5,gunMode:1,ammoType:'fmj223'}}})
legal('worn leather and empty hand',v=>{v.hero.bag.leather=1;Object.assign(v.hero,{armor:'leather',ac:25,dt:2,dr:25,active:1})})
legal('mines across levels',v=>{region(v);v.hero.traps=[{id:'mine',zoneId:'mapper-apron',x:385,y:500,armed:true}]})
legal('dropped bandages',v=>v.hero.drops=[{id:'shot',qty:1,zoneId:'mapper-apron',x:576,y:574}])
legal('remember requested part',v=>{area(v).memory.engineer='open';v.visit.seen.engineer=3;v.visit.flags.broken=true})
legal('standing loss after disagreement',v=>v.visit.standing.yard=-10)
legal('job left open',v=>v.visit.journal.leak={state:'open',since:910,updated:952})
legal('repair complete',v=>{v.visit.journal.leak={state:'done',ending:'sealed',since:892,updated:942};v.visit.flags.fitted=true})
legal('job failed after turning hostile',v=>{t(v).hostile=true;v.visit.journal.leak={state:'failed',since:905,updated:960}})
legal('death and one-time XP',v=>{v.visit.deaths.engineer=true;Object.assign(t(v),{xpGiven:true,hp:0,dead:true,faceDown:true})})
legal('recovering, stolen pockets',v=>Object.assign(t(v),{hp:1,prone:true,loot:{}}))
legal('overnight time and partial walking',v=>{v.visit.minute=2426;v.visit.walked=3.2})
legal('active ally with gun',v=>{
  v.visit.away.engineer=true;delete area(v).actors.engineer
  v.hero.companion={id:'engineer',x:579,y:608,zoneId:'mapper-apron',hp:12,bag:{pistol:1},weapon:'pistol'}
})
refuse('mismatched project',v=>v.project='different')
refuse('newer revision',v=>v.revision=3)
refuse('unknown format',v=>v.format='servants.map')
refuse('future schema',v=>v.version=83)
refuse('non-numeric timestamp',v=>v.updated='yesterday')
refuse('invalid hour',v=>v.visit.minute=-2)
refuse('missing current area',v=>v.visit.here='unknown')
refuse('foreign level',v=>v.visit.regions.fake={})
refuse('deleted map delta',v=>delete v.visit.regions.apron)
refuse('off-grid position',v=>v.at.cell=[98,4])
refuse('west of first column',v=>v.at.cell=[-1,2])
refuse('above the first row',v=>v.at.cell=[1,-1])
refuse('inactive level has an actor inside a solid',v=>{
  region(v)
  const {x,y}=W.compile(map,reg).denied[0]
  Object.assign(t(v),{x,y})
})
refuse('actor on player',v=>v.at.cell=[6,14])
refuse('bad facing',v=>v.at.dir=7)
refuse('standing above ceiling',v=>v.visit.standing.hill=200)
refuse('unregistered quest',v=>v.visit.journal.eye={})
refuse('orphan outcome',v=>v.visit.journal.leak={state:'done',ending:'spare',updated:900,since:828})
refuse('invalid event date',v=>v.visit.journal.leak={state:'open',updated:1010,since:810})
refuse('negative key',v=>v.visit.tokens.seal=-1)
refuse('unregistered dialogue owner',v=>area(v).memory.hiker='start')
refuse('missing door',v=>area(v).doors.fence={open:true,locked:false})
refuse('locked open',v=>area(v).doors.storage.open=true)
refuse('foreign disarm entry',v=>area(v).disarmed.locker=true)
refuse('patrol out of range',v=>area(v).paths.engineer={index:3,seed:1})
refuse('unknown storage item',v=>area(v).containers.locker={tokens:{},bag:{bad:4},caps:5,opened:true})
refuse('unregistered resident',v=>area(v).actors.missing=t(v))
refuse('invalid health',v=>t(v).hp=-1)
refuse('live flag on corpse',v=>t(v).hp=0)
refuse('floating home',v=>t(v).x+=13)
refuse('foreign NPC weapon',v=>t(v).weapon='wrong')
refuse('merchant negative till',v=>v.shops.engineer.caps=-2)
refuse('merchant counterfeit',v=>v.shops.engineer.bag.spare=1)
refuse('dead player',v=>v.hero.hp=0)
refuse('impossible HP',v=>v.hero.hp=901)
refuse('invalid hand',v=>v.hero.hands[1]='spear')
refuse('absent armor',v=>v.hero.armor='jacket')
refuse('invalid magazine',v=>v.hero.rounds=13)
refuse('no character sheet',v=>v.hero.profile=null)
refuse('negative ammo',v=>v.hero.bag.ammo=-1)
refuse('floating perk list',v=>v.hero.perks='object')
refuse('foreign drop',v=>v.hero.drops=[{id:'ammo',zoneId:'processingGate',x:20,y:20,qty:1}])
refuse('live fuse',v=>v.hero.traps=[{id:'dynamite',zoneId:'mapper-apron',x:42,y:63,armed:true}])
refuse('malformed status',v=>v.hero.chems={})
refuse('unknown hero fields',v=>v.hero.nextZone='x')
refuse('spoofed visitor',v=>v.hero.companion={id:'intruder',hp:9,bag:{}})
refuse('markup',v=>v.visit.flags.info='<form>')
const recover=(label,fn)=>{fn();results.recovery++;console.log('PASS recovery ·',label)}
recover('old pixel anchor migrates to hex',()=>{
  const old=mutate(v=>{v.version=1;v.at={x:point.x,y:point.y,dir:-1,row:0};delete area(v).paths;delete v.visit.walked})
  assert.deepEqual(decode(old),fresh)
})
recover('truncated and oversized JSON',()=>{
  assert.throws(()=>decodeSave('{',root,reg));assert.throws(()=>decodeSave(' '.repeat(2000001),root,reg))
})
recover('no writes while moving or during an exchange',()=>assert.throws(()=>snapshot({...s,api:{...s.api,free:()=>false}})))
const records=new Map(),store={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)}
const db=repository(root,reg,store)
const revised=mutate(v=>{v.updated=11;v.hero.caps=1})
recover('previous version survives corruption',()=>{
  db.write('quick',fresh);db.write('quick',revised)
  assert.deepEqual(db.latest().record,revised)
  records.set(db.prefix+'quick','...')
  assert.deepEqual(db.latest().record,fresh)
})
recover('restored write quarantines raw damaged slot',()=>{
  db.write('quick',revised)
  assert([...records].some(([k,v])=>k.includes('damaged.quick.')&&v==='...'))
  assert.deepEqual(db.read('prior.quick').record,fresh)
})
recover('failed write leaves old value intact',()=>{
  const broken=repository(root,reg,{...store,setItem(){throw Error('Quota')}})
  assert.throws(()=>broken.write('quick',fresh),/Quota/)
  assert.deepEqual(db.read('quick').record,revised)
})
recover('other tab cannot overwrite a newer entry',()=>{
  const second=repository(root,reg,store)
  second.read('quick');db.write('quick',fresh)
  assert.throws(()=>second.write('quick',revised),/another window/)
})
recover('delete only the displayed manual entry, keep recovery and allow reuse',()=>{
  const db=repository(root,reg,store,'manual')
  db.write('one',fresh);db.write('two',fresh);db.write('one',revised)
  const expected=new Map(records)
  expected.delete(db.prefix+'one')
  for(const id of ['auto','quick','prior.one','unknown'])assert.throws(()=>db.remove(id))
  db.remove('one')
  assert.deepEqual(records,expected)
  assert.throws(()=>db.remove('one'))
  db.write('one',fresh)
  assert.deepEqual(db.read('one').record,fresh)
})
recover('stale, unreadable, missing and failed deletions cannot report success',()=>{
  const db=repository(root,reg,store,'stale')
  db.write('one',fresh);db.write('two',fresh)
  const stale=repository(root,reg,store,'stale')
  stale.read('one')
  db.write('one',revised)
  assert.throws(()=>stale.remove('one'),/changed/)
  assert.throws(()=>stale.remove('two'),/changed/)
  for(const removeItem of [()=>{},()=>{throw Error('Denied')}]){
    const blocked=repository(root,reg,{...store,removeItem},'stale')
    blocked.read('one')
    assert.throws(()=>blocked.remove('one'),/verify deletion|Denied/)
  }
  assert.deepEqual(db.read('one').record,revised)
  records.set(db.prefix+'three','{')
  assert(db.read('three').error)
  assert.throws(()=>db.remove('three'))
  assert.equal(records.get(db.prefix+'three'),'{')
})
recover('release, local project, and legacy save namespaces isolated',()=>{
  records.set('servants.mapper.v1.draft','untouched')
  const published=repository(root,reg,store,'release')
  assert(!published.latest().record);published.write('quick',revised)
  assert.deepEqual(db.latest().record,fresh);assert.equal(records.get('servants.mapper.v1.draft'),'untouched')
})
assert.equal(JSON.stringify(root),world)
console.log('Distinct save checks',results)
