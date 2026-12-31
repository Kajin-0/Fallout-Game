// Reference: CE e97087b9 item.cc 1438-1583, inventory.cc 5469-5515,
// combat.cc 5643-5669 and the supplied base item prototypes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {refill,expend} from './tactics.mjs'
import {validate,fromDistrict,readCampaign} from './frontier/records.mjs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const engine=read('engine/modules.js'),core=read('engine/core.js')
function section(first,last,src=engine){
  const i=src.indexOf(first),end=src.indexOf(last,i)
  assert(i>=0&&end>i,first)
  return src.slice(i,end)
}
const script=new vm.Script([
  read('data/items.js'),
  section('const goods = {','function newLoadout('),
  section('const AMMO21 =','const TRAITS21 =',core),
  section('function crippledMap2274','function crippledLegCount2274',core),
  section('function localRange(','function seesIncident('),
  section('function cellRangeToTarget2274(','function weaponApproachPath2274('),
  section('function weaponState(','function energyShotLife2274('),
  section('function warn(line)','function currentMode('),
  section('function commitWeaponStrike2274(','function shotPose26('),
  section('function makeImpact(','function battleTick('),
  section('function selectCompanionTarget2274(','function runCompanionCombatTurn2274('),
  section('const COMPANION_ROSTER_2274=','function companionCanWearArmor2274('),
  'Object.assign(goods,window.SERVANTS_ITEMS);this.goods=goods;this.ammo=AMMO21',
  'for(const [id,g] of Object.entries(goods))if(g.modifiers)AMMO21[id]={id,...g.modifiers}'
].join('\n'))

function game(){
  const state={bag:{pistol:1,smg10:1},hands:['pistol','smg10'],active:0,rounds:0,
    ammoType:'ammo',gunMode:2,profile:{strength:5},combat:{active:true,ap:5}}
  const log=[],actions=[],noop=()=>{}
  const env={window:{},combatId2274:t=>t.key||t.id||null,applyWound2274:()=>"",landStrays2274:()=>"",state,modal:{open:false},log,actions,
    handAction:()=>state.hands[state.active],activeTarget:()=>null,hasTrait21:()=>false,
    inBattle:()=>state.combat.active,canManage:()=>true,update:s=>log.push(s),
    nextAction:k=>actions.push(k),startAudio:noop,audio:{play:noop},renderVitals:noop}
  script.runInNewContext(env)
  return env
}
test('Ammunition modifiers, quantity, weight and price per box match the base prototypes',()=>{
  const {goods,ammo}=game()
  // AC, DR, multiplier, box size, weight, cost, in prototype order.
  const checks={
    ammo:[0,25,2,24,1,75],ammoAP:[0,-25,.5,24,1,100],ammo44JHP:[0,20,2,20,1,50],
    flamerFuel:[-20,25,1,10,10,250],ammo14mmAP:[0,-50,.5,30,1,150],fmj223:[-20,-20,1,50,2,200],
    ammo5mmJHP:[0,35,2,50,1,100],ammo5mmAP:[0,-35,.5,50,1,120],rocketAP:[-15,-50,1,1,3,400],
    smallCell:[0,0,1,40,3,400],fusionCell:[0,0,1,50,5,1000],shells12:[-10,0,1,20,1,225],
    ammo44FMJ:[0,-20,1,20,2,50],ammo9mmBall:[0,0,1,20,2,100],ammo45:[0,0,1,10,1,75],
    ammo2mmEC:[-30,-20,1.5,50,1,400],ammo47mm:[-5,-10,1.5,50,1,600],ammo9mm:[0,10,.5,20,1,100],
    needlerCartridge:[-10,0,1,30,1,250],ammo762:[-5,-10,1,20,1,150],rocketExplosive:[0,-25,1,1,3,200]
  }
  for(const [id,expected] of Object.entries(checks)){
    const a=ammo[id],g=goods[id]
    assert.deepEqual([a.acMod,a.drMod,a.dmgMult,g.box,g.weight,Math.round(g.value*g.box)],expected,id)
    assert.equal(a.dtDelta,undefined,id)
  }
})
test('Pistol and thrown weapon bounds, burst-only selectors, partial bursts and arm restrictions',()=>{
  const g=game()
  for(const [id,values] of Object.entries({pistol:[5,12,25,5],molotov:[8,20,12,5],fragGrenade:[20,35,15,4]})){
    const mag=g.weaponState(id)
    mag.gunMode=0
    const m=g.mode18(id)
    assert.deepEqual([m.minDamage,m.maxDamage,m.maxRange,m.ap],values,id)
  }
  for(const [id,size] of Object.entries({bozar:15,lightSupportWeapon:10,m60:10,vindicatorMinigun:25,gatlingLaser:10})){
    const w=g.goods[id].weapon,actor={weapon:id,rounds:size+2}
    assert.equal(expend(actor,w).shots,size,id)
    assert.equal(expend(actor,w).shots,2,id)
    assert.equal(actor.rounds,0,id)
  }
  g.state.crippled='arm'
  for(const id of ['smg10','spear','sharpenedSpear','pistol'])assert.equal(g.armLocked(id),false,id)
  assert.equal(g.armLocked('huntingRifle'),true)
  g.state.crippled={leftArm:true,rightArm:true}
  assert.equal(g.armLocked('smg10'),true)
})
test('Reload and drag never silently replace a loaded type or spend AP on failure',()=>{
  const g=game(),s=g.state
  s.rounds=3
  Object.assign(s.bag,{ammoAP:8,shells12:4})
  assert.equal(g.load18('shells12'),false)
  assert.equal(g.load18('ammoAP'),false)
  g.reload18()
  assert.deepEqual([s.rounds,s.ammoType,s.bag.ammoAP,s.combat.ap,g.actions.length],[3,'ammo',8,5,0])
  assert.match(g.log.at(-1),/Unload/)
  assert(g.unload18('pistol'))
  assert.equal(s.bag.ammo,3)
  assert(g.load18('ammoAP'))
  assert.deepEqual([s.rounds,s.ammoType,s.bag.ammoAP,s.combat.ap],[8,'ammoAP',undefined,5])
  s.bag.ammoAP=2
  g.reload18()
  assert.equal(g.log.at(-1),'10mm AP loaded. 0 rounds in reserve.')
  assert.deepEqual([s.rounds,s.ammoType,s.bag.ammo,s.combat.ap,g.actions.length],[10,'ammoAP',3,3,1])
  s.bag.ammoAP=4
  s.combat.ap=1
  g.reload18()
  assert.deepEqual([s.rounds,s.bag.ammoAP,s.combat.ap],[10,4,1])
  s.combat.active=false
  g.reload18()
  assert.deepEqual([s.rounds,s.bag.ammoAP,s.combat.ap],[12,2,1])
  g.reload18()
  assert.deepEqual([s.rounds,s.bag.ammoAP,s.combat.ap,g.actions.length],[12,2,1,1])
})
test('Fallback on empty, independent magazines and partial reloads conserve both ammunition types',()=>{
  const g=game(),s=g.state
  const n=g.weaponState('smg10')
  s.active=1
  s.bag.ammoAP=8
  g.reload18()
  assert.deepEqual([s.rounds,n.rounds,n.ammoType,s.bag.ammoAP,s.combat.ap],[0,8,'ammoAP',undefined,3])
  s.bag.ammo=13
  assert(g.unload18('smg10'))
  g.reload18()
  assert.deepEqual([s.rounds,n.rounds,n.ammoType,s.bag.ammo,s.combat.ap],[0,8,'ammoAP',13,1])
  assert(g.load18(null,'pistol'))
  assert.deepEqual([s.rounds,n.rounds,s.bag.ammo],[12,8,1])
})
test('Companions and regional actors preserve the current type and fill only free space',()=>{
  const g=game()
  const w=g.goods.smg10.weapon
  const mag={rounds:28,ammoType:'ammoAP'}
  const cp={id:'kess',bag:{ammo:20},weapons:{smg10:mag}}
  const enemy={rounds:28,fieldAmmo:'ammoAP',loot:{ammo:20}}
  for(const [actor,stock,load] of [[mag,cp.bag,()=>g.companionReloadWeapon2274(cp,'smg10')],[enemy,enemy.loot,()=>refill(enemy,w)]]){
    assert.equal(load(),0)
    stock.ammoAP=5
    assert.equal(load(),2)
    assert.equal(load(),0)
    assert.deepEqual([actor.rounds,stock.ammo,stock.ammoAP],[30,20,3])
    actor.rounds=0
    assert.equal(load(),3)
    assert.deepEqual([actor.rounds,stock.ammo,stock.ammoAP],[3,20,undefined])
  }
})

test('District reload preserves the actual ammunition type for the next damage roll',()=>{
  const g=game(),w=g.goods.pistol.weapon
  const npc={rounds:0,fieldAmmo:'ammoAP',loot:{ammoAP:15,ammo:7,shells12:4}}
  assert(g.reloadDistrictStock18(npc,w))
  assert.deepEqual([npc.rounds,npc.fieldAmmo,npc.loot.ammoAP],[12,'ammoAP',3])
  assert(!g.reloadDistrictStock18(npc,w))
  npc.rounds=0
  assert(g.reloadDistrictStock18(npc,w))
  assert.deepEqual([npc.rounds,npc.fieldAmmo,npc.loot.ammoAP],[3,'ammoAP',undefined])
  npc.rounds=0
  assert(g.reloadDistrictStock18(npc,w))
  assert.deepEqual([npc.rounds,npc.fieldAmmo,npc.loot.ammo],[7,'ammo',undefined])
  npc.rounds=0
  assert(!g.reloadDistrictStock18(npc,w))
  assert.deepEqual(npc.loot,{shells12:4})
})

// CE combat.cc 3899, 5349, 5679 and item.cc _item_w_compute_ammo_cost.
// A committed melee strike spends cells once, independently of hit and damage.
for(const [id,capacity,cost,ap,skill] of [['ripper',30,1,4,'meleeWeapons'],['megaPowerFist',25,2,3,'unarmed']]){
  test(id+' reload, AP, melee contact, final cell, dry attack and magazine persistence',()=>{
    const g=game(),s=g.state,c=s.combat,noop=()=>{}
    const enemy={hp:1000,x:84,y:0,isNpc:true}
    Object.assign(g,{player:{x:0,y:0},HEX_DX:84,dist:Math.hypot,toward:()=>0,reduced:true,
      maleMotion:{timing:()=>({wind:.3,span:.9}),thrustClip:()=>id},frameDuel:noop,renderSlot:noop,
      hint:noop,previous:0,performance:{now:()=>0},engageTarget:noop,witnessImpact:noop,
      spawnFloat16:noop,formatCombatLog16:noop,roadImpact:{flash:noop},setTimeout:noop,
      weaponStrike:()=>({hit:true,damage:1}),canAimAttack2274:()=>true})
    g.window.traceChannel=()=>false
    s.hands=[id,null];s.bag={[id]:1,smallCell:40,fusionCell:10}
    s.weapons={[id]:{rounds:0,gunMode:0}} // old save without an ammunition type
    const mag=g.weaponState(id),w=g.goods[id].weapon
    assert.equal(mag.ammoType,'smallCell')
    assert.equal(w.capacity,0)
    assert.equal(g.magazineCapacity18(w),capacity)
    assert.deepEqual([...g.modes18(id)],[0,1,2])
    assert.equal(g.load18('fusionCell'),false)
    assert.equal(g.commitWeaponStrike2274(id,'torso',enemy),false)
    assert.equal(c.ap,5)
    mag.gunMode=2
    assert.equal(g.mode18(id,enemy).ap,2)
    g.reload18()
    assert.deepEqual([c.ap,mag.rounds,s.bag.smallCell,mag.gunMode],[3,capacity,40-capacity,0])
    mag.gunMode=1
    assert.equal(g.mode18(id,enemy).ap,ap+1)
    mag.gunMode=0
    g.window.traceChannel=()=>true
    assert.equal(g.commitWeaponStrike2274(id,'torso',enemy),false)
    assert.deepEqual([c.ap,mag.rounds],[3,capacity])
    g.window.traceChannel=()=>false
    for(let left=capacity;left>0;left-=cost){
      c.ap=ap
      assert(g.commitWeaponStrike2274(id,'torso',enemy))
      const a=c.action
      assert.deepEqual([a.kind,a.mode.skill,a.mode.thrust,a.mode.maxRange,c.ap,mag.rounds],['punch',skill,true,1,0,left])
      if(left%3===0)a.pending={hit:false,damage:0}
      g.makeImpact(a)
      g.makeImpact(a)
      assert.equal(mag.rounds,Math.max(0,left-cost))
      c.action=null
    }
    c.ap=ap
    g.fire18(false,enemy)
    assert.match(g.log.at(-1),/Out of ammo/)
    assert.deepEqual([c.ap,mag.rounds,c.action],[ap,0,null])
    assert(g.load18('smallCell'))
    assert(g.unload18(id))
    assert.equal(s.bag.smallCell,40-capacity)
  })
  test(id+' companion and regional attacks spend a charge without adding projectiles',()=>{
    const g=game(),w=g.goods[id].weapon,foe={x:84,y:0,hp:200}
    const cp={id:'guard',hp:25,x:0,y:0,weapon:id,bag:{[id]:1,smallCell:cost+1}}
    const contacts=[],c=g.state.combat
    Object.assign(g,{getLivingHostiles:()=>[foe],activeNearest:()=>null,HEX_DX:84,dist:Math.hypot,
      toward:()=>0,companionBestWeapon2274:()=>null,spawnFloat16:()=>{},moveStepCost2274:()=>1,
      resolveCompanionFire:(actor,target,recover,shots)=>{contacts.push([actor.weapon,shots])}})
    g.window.traceWall=g.window.traceChannel=()=>false
    c.enemyAP=2
    assert.equal(g.runSingleCompanionTurn2274(cp),true)
    assert.equal(c.enemyAP,0)
    assert.equal(cp.weapons[id].rounds,cost+1)
    c.enemyAP=(id==='ripper'?4:3)*2
    assert(g.runSingleCompanionTurn2274(cp))
    assert.equal(cp.weapons[id].rounds,1)
    assert(g.runSingleCompanionTurn2274(cp))
    assert.equal(cp.weapons[id].rounds,0)
    assert.equal(c.enemyAP,0)
    c.enemyAP=5
    assert(g.runSingleCompanionTurn2274(cp))
    assert.equal(c.enemyAP,3)
    assert(g.runSingleCompanionTurn2274(cp))
    assert.deepEqual(contacts,[[id,0],[id,0],[null,0]])
    assert.equal(c.enemyAP,0)
    const actor={rounds:0,weapon:id,loot:{smallCell:40}}
    assert.equal(refill(actor,w),capacity)
    assert.equal(expend(actor,w).shots,1)
    assert.equal(actor.rounds,capacity-cost)
    actor.rounds=1
    assert.equal(expend(actor,w).shots,1)
    assert.equal(actor.rounds,0)
    assert.throws(()=>expend(actor,w))
  })
  test(id+' Frontier save accepts legal current and empty legacy states only',()=>{
    const g=game()
    const root={id:'yard',revision:1}
    const rules={items:g.goods,gear:[],districts:{yard:{width:100,height:100}}}
    const state={profile:{level:1},hp:20,maxHP:20,clockMin:420,caps:0,bag:{[id]:1},active:0,
      combat:{active:false,foe:{}},hands:[id,null],weapons:{[id]:{rounds:0,gunMode:0}}}
    const open=()=>validate(readCampaign(JSON.stringify(fromDistrict({v:21,zoneId:'yard',state,player:{x:1,y:2}},root,10))),root,null,rules)
    assert.equal(open().state.weapons[id].rounds,0)
    state.weapons[id].rounds=1
    assert.throws(open,/Invalid magazine/)
    state.weapons[id].ammoType='smallCell'
    for(const n of [1,capacity-1,capacity]){
      state.weapons[id].rounds=n
      assert.equal(open().state.weapons[id].rounds,n)
    }
    state.weapons[id].rounds++
    assert.throws(open,/Invalid magazine/)
    state.weapons[id]={rounds:1,ammoType:'fusionCell'}
    assert.throws(open,/Invalid magazine/)
  })
}
test('P06.08 / P08.08 commit locks a magazine and mark, wall or lost target costs exactly one shot',()=>{
  for(const interrupt of ['door','dead','moved','switch']){
    const g=game(),s=g.state,c=s.combat,noop=()=>{},enemy={hp:20,x:84,y:0,isNpc:true,cell:{x:84,y:0}}
    let rolls=0
    Object.assign(g,{player:{x:0,y:0},HEX_DX:84,armorSize:145,toward:()=>0,reduced:true,
      maleMotion:{timing:()=>({wind:.3,span:.9}),thrustClip:()=>null},frameDuel:noop,renderSlot:noop,
      hint:noop,previous:0,performance:{now:()=>0},engageTarget:noop,witnessImpact:noop,
      spawnFloat16:noop,formatCombatLog16:noop,roadImpact:{flash:noop},setTimeout:noop,
      weaponStrike:()=>{rolls++;return {hit:true,damage:7}},canAimAttack2274:()=>true})
    s.rounds=4;s.gunMode=0;c.ap=6
    g.window.traceChannel=()=>false
    assert(g.commitWeaponStrike2274('pistol','torso',enemy))
    const a=c.action
    c.target={hp:100};s.active=1
    if(interrupt==='door')g.window.traceChannel=()=>({x:42,y:0,name:'door'})
    if(interrupt==='dead')enemy.dead=true
    if(interrupt==='moved')enemy.cell={x:126,y:32}
    g.makeImpact(a);g.makeImpact(a)
    assert.deepEqual([c.ap,s.rounds,rolls,c.target.hp,enemy.hp],[1,3,1,100,interrupt==='switch'?13:20])
  }
})
