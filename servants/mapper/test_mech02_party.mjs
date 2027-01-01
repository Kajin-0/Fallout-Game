// The cast is original. Check the PARTY.TXT schedules and CE's eligible
// level counter against independent boundary examples, including early rolls.
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'
import {formerCompanion} from './handback.mjs'
import {hydrate} from './saves.mjs'
import {deploy} from './frontier/charter/march.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const m=read('engine/modules.js'),c=read('engine/core.js')
function slice(a,b,s=m){
  const i=s.indexOf(a),j=s.indexOf(b,i+1)
  assert(i>=0&&j>i,a)
  return s.slice(i,j)
}
const script=new vm.Script([
  read('data/items.js'),slice('const goods = {','function newLoadout('),
  'Object.assign(goods,SERVANTS_ITEMS);window.goods=goods;',
  slice('const COMPANION_ROSTER_2274=','function syncCompanionMarker2274('),
  slice('function recruitCompanion2274(','function equipCompanionWeapon2274('),
  slice('function selectCompanionTarget2274(','function runCompanionCombatTurn2274('),
  slice('function localRange(','function soundRange2274('),
  slice('function gameTicks2274(','function advanceTicks2274(',c),
  slice('function chemCatalogIds2274(','function effectiveMaxAP2274(',c)
].join('\n'))
function bench(){
  const noop=()=>{},world=Array.from({length:8},(_,i)=>({x:84*i,y:0,near:[]}))
  world.forEach((p,i)=>p.near=world.filter((q,j)=>Math.abs(i-j)===1))
  const player={...world[0],cell:world[0]},target={...world[5],hp:200},paid=[],steps=[]
  const state={story:{},clockMin:480,profile:{charisma:2},perks:[],combat:{active:true,enemyAP:7,attacks:0}}
  const w=vm.createContext({world,state,player,target,paid,steps,structuredClone,followSteps:new WeakMap(),
    audio:{play:noop},syncCompanionMarker2274:noop,spawnFloat16:noop,update:noop,warn:noop,
    effectiveStat2274:key=>state.profile[key],hasPerk2274:id=>state.perks.includes(id),
    ACTIVE_ZONE_ID:'gate',activeGrid:()=>world,foeAlive:()=>false,traceChannel:()=>false,freeGround:()=>true,
    activeNearest:x=>world[Math.round(x/84)],closePath:(a,b)=>world.slice(a.x/84+1,b.x/84),
    toward:()=>0,dist:Math.hypot,HEX_DX:84,magazineCapacity18:w=>w?.capacity||0,armLocked:()=>false,
    moveStepCost2274:()=>1,cellRangeToTarget2274:(a,b)=>Math.abs(a.x-b.x)/84,
    getLivingHostiles:()=>[target],weaponSfx2274:()=>({}),nextAction:noop,districtLaneUnsafe2274:()=>false,
    passengerClear:()=>true,groundPaths:(a,n,score)=>a.cell.near.filter(v=>score(v,1)>score(a,0)),
    queueNpcStep:(t,d,p,k)=>steps.push([d.x,k]),resolveCompanionFire:noop,mechanicsTrace2274:(n,e)=>paid.push([e.action,e.cost,e.left])})
  w.window=w;script.runInContext(w)
  assert.equal(w.recruitCompanion2274('bex'),true)
  w.cp=state.companion
  return w
}
test('P10.01 capacity includes a waiter, no replacement on failure or dismissal on a temporary CH loss',()=>{
  const w=bench(),s=w.state
  w.cp.waitingZone='gate'
  assert.equal(w.recruitCompanion2274('jora'),false)
  assert.equal(s.companion,w.cp);assert.equal(w.partyLimit2274(),1)
  s.perks.push('magneticPersonality');assert(w.recruitCompanion2274('jora'))
  s.profile.charisma=1
  assert.equal(w.partyLimit2274(),1);assert.equal(w.allCompanions2274().length,2)
  assert.equal(w.recruitCompanion2274('kess'),false)
  s.profile.charisma=10;assert.equal(w.partyLimit2274(),5)
  const cp={id:'bex',hp:10},wagon={story:{train:{reserve:{bex:cp}}}}
  globalThis.partyLimit2274=()=>0
  try{assert.equal(deploy(wagon,'bex'),false);assert.equal(wagon.story.train.reserve.bex,cp)}
  finally{delete globalThis.partyLimit2274}
})
test('P10.02 a stray, another resident and deliberate damage have separate records',()=>{
  const w=bench(),cp=w.cp
  w.partyIncident2274(cp,w.player,false);assert.equal(cp.accidents,1);assert(!cp.hostile&&!cp.holdFire)
  w.partyIncident2274(w.target,w.player,true);assert(!cp.grudge)
  w.partyIncident2274(cp,w.player,true);assert.equal(cp.grudge,1);assert(cp.holdFire&&!cp.hostile)
  assert.equal(w.runSingleCompanionTurn2274(cp),false)
})
test('P10.03–04 early at minimum, skip to boundary, second normal interval, plate and carried equipment survive the ceiling',()=>{
  const w=bench(),cp=w.cp
  cp.powerArmorTrained=true;cp.bag.power=1
  assert(w.companionApplyArmor2274(cp,'power'))
  assert.deepEqual([cp.strength,cp.carryMax,cp.ac],[8,225,37])
  let rolls=0
  const training=(level,r=1)=>w.advanceCompanions2274(level,()=>{rolls++;return r*.99999})
  training(4);assert(!cp.training)
  training(5,.25);training(5,.01);training(6);training(7);training(8)
  assert.deepEqual([rolls,cp.training.rank,cp.training.seen,cp.training.early,cp.maxHP,cp.skill],[1,1,4,false,50,87])
  for(let l=9;l<=12;l++)training(l)
  assert.deepEqual([rolls,cp.training.rank,cp.training.seen,cp.apMax],[4,2,8,9])
  cp.waitingZone='gate';training(13);cp.waitingZone=null;cp.downed=true;training(14);cp.downed=false
  assert.equal(cp.training.seen,8)
  for(let l=15;l<80;l++)training(l)
  assert.deepEqual([cp.training.rank,cp.maxHP,cp.natural.strength,cp.strength,cp.ac,cp.carryMax],[6,104,7,10,39,275])
  const restored=JSON.parse(JSON.stringify({...cp,cell:undefined}))
  assert(w.companionApplyArmor2274(restored,null))
  assert.deepEqual([restored.strength,restored.ac,restored.carryMax],[7,14,200])
  assert(w.companionApplyArmor2274(restored,'power'))
  assert.deepEqual([restored.strength,restored.ac,restored.carryMax,restored.weapons.pistol.rounds],[10,39,275,12])
})
test('P10.05 reload plus attack at seven AP, one short, retreat, and one legal step back toward the player',()=>{
  for(const n of [6,7]){
    const w=bench(),cp=w.cp,c=w.state.combat
    cp.id='other';cp.weapons.pistol.rounds=0;c.enemyAP=n
    assert(w.runSingleCompanionTurn2274(cp))
    assert.equal(w.runSingleCompanionTurn2274(cp),n===7)
    assert.deepEqual(w.paid,n===7?[['reload',2,5],['attack',5,0]]:[['reload',2,4]])
    assert.equal(cp.weapons.pistol.rounds,n===7?11:12)
    Object.assign(cp,{chemPref:'never',hp:5,runAway:'hurt',cell:w.world[3],x:252})
    c.enemyAP=1;assert(w.runSingleCompanionTurn2274(cp));assert.deepEqual(w.steps[0],[168,1])
    cp.hp=35;cp.distance='close';assert(w.runSingleCompanionTurn2274(cp));assert.deepEqual(w.steps[1],[168,1])
  }
})
test('P10.06 timed dose survives dismissal and rehire, no stale expiry, no permanent HP or DR increase',()=>{
  const w=bench(),s=w.state,t=w.cp
  t.bag.psycho=2;t.distance='far';t.chemPref='combatChems'
  assert(w.companionDose2274(t,'psycho',()=>.99))
  assert(!w.companionDose2274(t,'psycho'))
  const ev=s.events2274[0],dr=t.dr
  assert(dr>20);assert.equal(t.bag.psycho,1)
  w.dismissCompanion2274(t)
  assert.equal(w.partyOwner2274('bex').dr,dr)
  assert(w.recruitCompanion2274('bex'))
  const cp=s.companion
  assert.deepEqual([cp.dr,cp.distance,cp.bag.psycho],[dr,'far',1])
  w.doseStage2274({...ev,data:{...ev.data,serial:999}},s);assert.equal(cp.dr,dr)
  const dispatch=()=>{const e=s.events2274.shift();s.clockMin=e.due/600;w.doseStage2274(e,s)}
  dispatch();assert.equal(cp.dr,45)
  dispatch();assert.equal(cp.dr,20)
  assert(w.companionDose2274(cp,'psycho',()=>.99))
  dispatch();dispatch()
  assert.deepEqual([cp.dr,cp.maxHP,cp.hp,cp.bag.psycho],[20,42,42,undefined])
  const back=formerCompanion(cp)
  assert.deepEqual([back.rounds,back.distance,back.chemPref,back.formerMember],[12,'far','combatChems',true])
})
test('P10.07–08 only a superior specialist in reach, fixed wait point, no downed or dead teleport on zone change',()=>{
  const w=bench(),cp=w.cp
  w.state.combat.active=false;cp.skills={repair:95,doctor:60,steal:99}
  assert(!w.specialist2274('repair',30,w.target))
  assert(!w.specialist2274('steal',30,w.target))
  cp.skills.steal=0
  assert.equal(w.specialist2274('repair',30,w.target),cp)
  assert(!w.specialist2274('repair',96,w.target))
  assert(!w.specialist2274('repair',30,{...w.target,personal:true}))
  w.traceChannel=(a,b)=>a.x===168&&b.x===252
  assert(!w.specialist2274('repair',30,w.target))
  Object.assign(cp,{x:252,cell:w.world[3],waitingZone:'gate'})
  w.placeCompanionNearPlayer(cp,true);assert.equal(cp.x,252)
  w.ACTIVE_ZONE_ID='road';w.placeCompanionNearPlayer(cp,true)
  assert(!w.companionPresentHere());assert.equal(cp.zoneId,'gate')
  cp.waitingZone=null
  for(const status of ['downed','dead']){
    cp[status]=true;w.placeCompanionNearPlayer(cp,true);assert.equal(cp.zoneId,'gate')
    assert(!w.companionPresentHere());cp[status]=false
  }
  w.placeCompanionNearPlayer(cp,true);assert.equal(cp.zoneId,'road');assert.notEqual(cp.cell,w.player.cell)
})
test('P05.04 every district crossing handles a waiting leader and both other followers independently',()=>{
  const w=bench(),s=w.state
  s.profile.charisma=8
  assert(w.recruitCompanion2274('kess'))
  assert(w.recruitCompanion2274('jora'))
  const lead=s.companion
  lead.waitingZone='gate';lead.weapons.huntingRifle.rounds=3
  const post=[lead.x,lead.y]
  const arrival=slice('if (typeof placeCompanionNearPlayer','if (typeof syncCompanionMarker2274',read('engine/world_scroll.js'))
  const travel=zone=>{w.ACTIVE_ZONE_ID=zone;vm.runInContext(arrival,w)}
  travel('annex')
  assert.deepEqual([...w.companionsPresentHere2274()].map(cp=>cp.id),['kess','bex'])
  assert.equal(new Set(s.party.map(cp=>cp.cell)).size,2)
  assert.equal(lead.zoneId,'gate')
  travel('gate')
  assert.equal(w.companionsPresentHere2274().length,3)
  assert.deepEqual([lead.x,lead.y],post)
  lead.waitingZone=null
  travel('annex')
  assert.equal(w.companionsPresentHere2274().length,3)
  assert.equal(lead.weapons.huntingRifle.rounds,3)
})
test('P10.07 / P13.02 imported specialists can act before visiting inventory',()=>{
  const w=bench(),s=w.state
  s.profile.charisma=8
  assert(w.recruitCompanion2274('jora'))
  s.combat.active=false
  const legacy=structuredClone({companion:s.companion,party:s.party})
  for(const cp of [legacy.companion,...legacy.party]){
    for(const key of ['skills','natural','apMax'])delete cp[key]
  }
  Object.assign(legacy.party[0],{hp:26,crippled:{rightLeg:true}})
  const old=structuredClone(legacy)
  const session={api:{state:s},root:{maps:[]},visit:{minute:521}}
  const prior=globalThis.restorePartyStats2274
  try{
    globalThis.restorePartyStats2274=w.restorePartyStats2274
    hydrate(session,{hero:legacy})
    const [helper,patient]=w.allCompanions2274()
    assert.equal(helper.skills?.doctor,68)
    assert.equal(patient.skills?.repair,49)
    assert.equal(w.specialist2274('doctor',17,patient),helper)
    assert.equal(helper.apMax,8)
    assert.equal(patient.hp,26);assert(patient.crippled.rightLeg)
    assert.deepEqual(legacy,old)
    // A parked member uses the same initializer, even before their first trade.
    const parked=structuredClone(old.companion)
    const wagon={story:{train:{reserve:{[parked.id]:parked}}}}
    assert(deploy(wagon,parked.id))
    assert.equal(wagon.companion.skills.doctor,68)
    // A custom recruit can carry an authored specialty with no training track.
    const custom={id:'resident',hp:11,maxHP:35,skill:41,skills:{repair:79},zoneId:'gate'}
    w.restorePartyStats2274({party:[custom]})
    assert.equal(custom.skills.repair,79)
    assert.equal(custom.natural.skills.smallGuns,41)
    assert.equal(custom.apMax,8)
    assert.equal(custom.hp,11)
    const otherCopy=structuredClone(custom)
    w.restorePartyStats2274({companion:custom})
    assert.deepEqual(structuredClone(custom),otherCopy)
    // The next load keeps an existing trained sheet and does not restock it.
    helper.skills.doctor=helper.natural.skills.doctor=88
    helper.weapons.huntingRifle.rounds=1
    const now=structuredClone({companion:helper,party:[patient]})
    hydrate(session,{hero:now})
    assert.deepEqual(structuredClone({companion:s.companion,party:s.party}),now)
  }finally{
    if(prior)globalThis.restorePartyStats2274=prior
    else delete globalThis.restorePartyStats2274
  }
})
