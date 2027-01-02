// Executable boundaries from CE e97087b9 item.cc and combat.cc, with the game's own
// item catalog, selectors, chance, AP and damage paths. No assets or random seeds required.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
const engine=read('engine/modules.js'), core=read('engine/core.js')
function section(source,start,end){
  const a=source.indexOf(start), b=source.indexOf(end,a+start.length)
  assert(a>=0 && b>a,'Missing runtime section '+start)
  return source.slice(a,b)
}
const script=new vm.Script([
  read('data/items.js'),
  section(engine,'const goods = {','function newLoadout('),
  section(core,'const AMMO21 = {','const TRAITS21 ='),
  'Object.assign(goods,SERVANTS_ITEMS); for(const [id,item] of Object.entries(goods))if(item.modifiers)AMMO21[id]=item.modifiers;',
  section(core,'function hasTrait21(','function stackWeight('),
  section(core,'function rangedChance21(','const PIPBOY_MONTHS_2274'),
  section(engine,'function weaponState(','function unload18('),
  section(engine,'function modes18(','function energyShotLife2274('),
  section(engine,'function fire18(','const high18='),
  section(engine,'function actorSkill2274(','function stowEnemyWeapon2274('),
  section(engine,'const Unarmed =','// === Build 37 Module 8'),
  section(engine,'function localRange(','function seesIncident('),
  section(engine,'function cellRangeToTarget2274(','function weaponApproachPath2274('),
  section(engine,'function unarmed(','function accessiblePath('),
  section(engine,'function aimAttack(','function moveCombat('),
  section(engine,'function selectCompanionTarget2274(','function runCompanionCombatTurn2274('),
  section(engine,'function weaponStrike(','function isLitByFlare2274('),
  'Object.assign(window,{goods,AMMO21,Rules,Unarmed})'
].join('\n'))

function bench(){
  const profile={strength:6,perception:5,agility:8,luck:5,level:6,skills:{unarmed:75,smallGuns:70,throwing:70,bigGuns:70}}
  const target={isNpc:true,x:12*84,y:0,hp:100,dt:0,dr:0,ac:0}
  const state={clockMin:1440,profile,perks:[],traits:[],combat:{modes:[0,0],ap:8,active:true,target},active:0,gunMode:0,rounds:12}
  const stub=()=>{},w=vm.createContext({
    state,player:{x:0,y:0},target,HEX_DX:84,modal:{open:false},audio:{play:stub},tracked:false,
    handAction:()=>w.id,armed18:()=>!!w.goods[w.id]?.weapon,id:'punch',activeTarget:()=>target,
    range18:()=>12,moveStepCost2274:()=>w.stepCost,stepCost:1,meleePathToTarget:()=>[1,2],
    effectiveStat2274:k=>profile[k],hasPerk2274:k=>state.perks.includes(k),
    perkRank2274:k=>state.perks.filter(t=>t===k).length,crippledArmCount2274:()=>0,isLimbCrippled2274:()=>false,
    traceChannel:()=>false,traceWall:()=>false,coverAC2274:()=>0,crittersInLineOfFire21:()=>0,
    startAudio:stub,renderSlot:stub,hint:stub,canManage:()=>true,startCombat:()=>true,
    showAim:(mode,cost,choose)=>{w.selection={mode,cost,choose}},moveCombat:()=>{w.moving=true},
    warn:msg=>{w.warning=msg}
  })
  w.window=w
  script.runInContext(w)
  return w
}

test('six automatic-only weapons use burst, partial magazine, reload and no single shot even on old saves',()=>{
  const w=bench()
  for(const [id,count] of Object.entries({minigun:40,bozar:15,lightSupportWeapon:10,m60:10,vindicatorMinigun:25,gatlingLaser:10})){
    w.id=id
    const mag=w.weaponState(id)
    mag.gunMode=1;mag.rounds=100
    assert.deepEqual([...w.modes18(id)],[3,2])
    const mode=w.mode18(id)
    assert.equal(mode.shots,count)
    assert.equal(mode.ap,6)
    assert(mode.burst&&!mode.aimed)
    mag.rounds=2
    assert.equal(w.mode18(id).shots,2)
    w.aimAttack()
    assert.equal(w.mode18(id).reload,true)
    assert.equal(w.mode18(id).ap,2)
    w.aimAttack()
    assert.equal(w.mode18(id).burst,true)
  }
  assert.deepEqual([...w.modes18('smg10')],[0,1,3,2])
})
test('Fast Shot, damage type and throw restrictions agree across the hold menu and forced attacks',()=>{
  const w=bench()
  for(const id of ['flamer','rocketLauncher','fragGrenade','plasmaGrenade','pulseGrenade','molotov','bozar']){
    w.id=id;w.warning=null
    if(w.goods[id]?.weapon)assert(!w.modes18(id).some(m=>m===1||m===4),id)
    assert.equal(w.canAimAttack2274(id),false,id)
    w.attackTarget(true,w.target)
    assert.match(w.warning,/unavailable/)
  }
  assert(w.canAimAttack2274('plasmaPistol'))
  assert(w.canAimAttack2274('throwingSpear'))
  w.weaponState('throwingSpear').gunMode=4
  assert.equal(w.mode18('throwingSpear').ap,7)
  w.state.traits=['fastShot']
  for(const id of ['punch','kick','pistol','spear','throwingSpear']){
    w.id=id;w.warning=null
    if(w.goods[id]?.weapon)assert(!w.modes18(id).some(m=>m===1||m===4),id)
    assert.equal(w.canAimAttack2274(id),false,id)
    w.attackTarget(true,w.target)
    assert.match(w.warning,/unavailable/)
  }
  assert(!w.Unarmed.modes('punch',w.state.profile).some(m=>m.aimed))
  assert.equal(w.mode18('spear').ap,4)
  assert.equal(w.mode18('throwingSpear').ap,5)
  w.state.perks=['bonusRof']
  assert.equal(w.mode18('pistol').ap,3)
  assert.equal(w.mode18('flare').ap,1)
  for(const st of [1,2,4,5,10]){
    w.state.profile.strength=st
    assert.equal(w.mode18('fragGrenade').maxRange,Math.min(3*st,15))
  }
})
test('unarmed aim preview and queued movement consume the same AP after Bonus Move and a leg injury',()=>{
  for(const [stepCost,free,paid] of [[1,2,0],[2,1,3],[2,8,0]]){
    const w=bench(),c=w.state.combat
    w.stepCost=stepCost;c.freeMoveAP=free;c.ap=4+paid
    w.attackTarget(true,w.target)
    assert.equal(w.selection.cost,paid)
    assert.equal(w.selection.mode.ap,4)
    w.selection.choose('torso')
    assert.equal(w.moving,true)
    assert.equal(c.queue.part,'torso')
  }
})
test('at twelve hexes PE 5 gives the NPC 62% and player 46%, with full ranged and half melee location penalties',()=>{
  const w=bench(),t=w.target,p=w.state.profile
  const actor={x:0,y:0,weapon:'pistol',perception:5,skill:70}
  const firearm=w.mode18('pistol')
  for(let roll=1;roll<=100;roll++){
    assert.equal(w.Rules.npcAttack(actor,0,t,()=>(roll-.5)/100).hit,roll<=62)
  }
  assert.equal(w.Rules.chance(firearm,'torso',p,t),46)
  assert.equal(w.Rules.chance(firearm,'head',p,t),6)
  assert.equal(w.Rules.chance(w.Unarmed.modes('punch',p)[0],'head',p,t),55)
  w.traceChannel=()=>true
  assert.equal(w.Rules.chance(firearm,'torso',p,t),0)
})
test('unarmed technique roll is independent and Bonus HtH Damage raises both roll bounds',()=>{
  const w=bench(),p=w.state.profile,t=w.target
  w.state.perks=['bonusHthDmg','bonusHthDmg']
  const jab=w.Unarmed.modes('punch',p).find(m=>m.name==='Jab')
  assert.deepEqual([jab.minDamage,jab.maxDamage],[8,10])
  const attack=(first,second)=>{
    const tape=[.74,first,second,.4,.5]
    return w.Rules.strike(jab,'body',p,()=>tape.shift()??.8,t)
  }
  assert(attack(.8,.095).critical)
  assert(!attack(.095,.8).critical)
  assert(attack(.045,.8).critical)
})
test('penetration reduces threshold only, critical bypass reduces both before ammo, Finesse and EMP hold',()=>{
  const w=bench(),t=w.target
  Object.assign(t,{dt:10,dr:50})
  const hit=(mode,bypass=false,raw=100,multiplier=1)=>w.applyAmmoAndTraitsDamage21(mode,raw,t.dt,bypass,w.state.profile,t,multiplier)
  assert.equal(hit({id:'punch'}),45)
  assert.equal(hit({id:'punch',penetrating:true}),49)
  assert.equal(hit({id:'punch'},true),89)
  w.state.traits=['finesse']
  assert.equal(hit({id:'punch',penetrating:true}),20)
  assert.equal(hit({id:'punch'},true),89)
  assert.equal(hit({id:'pistol',ammoType:'ammoAP'},true),48)
  assert.equal(hit({id:'pistol',ammoType:'ammo'}),0)
  assert.equal(hit({id:'spear',energy:'emp',throwing:true},true),0)
  w.state.traits=[]
  t.dt=0;t.dr=0
  assert.equal(hit({id:'pistol',ammoType:'ammoAP'},false,7),3)
  assert.equal(hit({id:'pistol',ammoType:'ammo'},false,7,1.5),16)
  w.state.perks=['bonusRangedDmg']
  assert.equal(hit({id:'pistol',ammoType:'ammoAP'},false,7,2),9)
  assert.equal(hit({id:'spear',throwing:true},false,7),7)
})
test('post-armor bonuses apply once per burst; Sniper does not upgrade thrown attacks',()=>{
  const w=bench(),p=w.state.profile,t=w.target
  p.skills.smallGuns=200;p.skills.throwing=200;p.luck=10
  w.state.perks=['livingAnatomy']
  const mode={...w.mode18('smg10'),range:2,burst:true,shots:4,minDamage:5,maxDamage:5}
  t.dt=50
  assert.equal(w.weaponStrike(mode,'torso',p,()=>.5,t).damage,5)
  w.state.perks=['sniper']
  assert(w.Rules.strike(mode,'torso',p,()=>.5,t).critical)
  assert(!w.Rules.strike(w.mode18('throwingSpear'),'torso',p,()=>.5,t).critical)
})
test('companions honor single-only orders and expend a full or partial automatic-only burst when clear',()=>{
  const w=bench(),mag={rounds:30},cp={x:0,y:0,hp:45,weapon:'bozar',bag:{bozar:1,pistol:1},burstPref:'safe'}
  const contacts=[],c=w.state.combat
  Object.assign(w,{ensureCompanionInventory2274:()=>{},getLivingHostiles:()=>[w.target],
    activeNearest:()=>null,dist:Math.hypot,districtLaneUnsafe2274:()=>false,toward:()=>0,
    companionWeaponState2274:()=>mag,companionBestWeapon2274:()=>'pistol',
    update:()=>{},nextAction:()=>{},resolveCompanionFire:(actor,target,recover,shots)=>{contacts.push(shots)}})
  for(const n of [30,2]){
    c.enemyAP=w.goods.bozar.weapon.ap
    mag.rounds=n
    assert(w.runSingleCompanionTurn2274(cp))
    assert.equal(mag.rounds,n-Math.min(n,15))
    assert.equal(c.enemyAP,0)
  }
  mag.rounds=10;cp.burstPref='never';c.enemyAP=7
  assert(w.runSingleCompanionTurn2274(cp))
  assert.equal(c.enemyAP,5)
  assert(w.runSingleCompanionTurn2274(cp))
  assert.deepEqual(contacts,[15,2,1])
  assert.equal(c.enemyAP,0)
  assert.equal(cp.weapon,'pistol')
})
test('P08.04 standard and sharpened spears retain thrust and throw, weighted spear throws only',()=>{
  const w=bench(),p=w.state.profile
  for(const id of ['spear','sharpenedSpear']){
    const mag=w.weaponState(id)
    assert.deepEqual([...w.modes18(id)],[0,1,3,4])
    for(const [sel,ap,maxRange] of [[0,4,2],[1,5,2],[3,6,8],[4,7,8]]){
      mag.gunMode=sel
      const m=w.mode18(id)
      assert.deepEqual([m.ap,m.maxRange,m.throwing],[ap,maxRange,sel>=3])
    }
    mag.gunMode=3;p.strength=1;assert.equal(w.mode18(id).maxRange,3)
    w.state.perks=['heaveHo'];assert.equal(w.mode18(id).maxRange,8)
    p.strength=6;w.state.perks=[]
  }
  assert.deepEqual([...w.modes18('throwingSpear')],[3,4])
})
test('P06.06 damage channels, unarmored/armored/robot, caps and zero floor',()=>{
  const w=bench()
  for(const type of ['normal','laser','fire','plasma','electrical','emp','explode']){
    const energy=type==='explode'?'explosive':type
    const mode={id:'spear',energy:type,throwing:true}
    for(const [armor,robot] of [[false,false],[true,false],[false,true]]){
      const target={isNpc:true,robot,dt:armor?6:0,dr:armor?30:0}
      if(armor&&type!=='emp')target.resist={[energy]:[6,30]}
      const n=w.applyAmmoAndTraitsDamage21(mode,20,target.dt,false,w.state.profile,target)
      assert.equal(n,type==='emp'&&!robot?0:armor?10:20,type)
    }
  }
  assert.equal(w.Rules.normalDamage(4,{dt:5,dr:10}),0)
  assert.equal(w.Rules.normalDamage(20,{dt:0,dr:90},{ammo:{drMod:200}}),0)
})

test('P11.07 first rear hit, front, prior attacker, alerted, failed sneak, repeat and original critical override',()=>{
  const w=bench(),s=w.state,t=w.target
  Object.assign(w,{toward:()=>2,combatId2274:()=>t.id})
  Object.assign(s,{clockMin:360,sneak:true,sneakSuccess:true})
  Object.assign(t,{dir:2,id:'post',hp:90,x:84})
  const mode={id:'punch',minDamage:8,maxDamage:8}
  const hit=()=>w.Rules.strike(mode,'torso',s.profile,()=>.15,t)
  const plain=hit();assert(plain.hit&&!plain.critical)
  s.perks=['silentDeath']
  for(const d of [1,2,3,0,4,5]){
    t.dir=d
    const r=hit(),rear=[1,2,3].includes(d)
    assert.equal(r.silentDeath,rear);assert.equal(r.damage,plain.damage*(rear?2:1))
  }
  t.dir=2
  for(const [obj,k,v] of [[s,'sneakSuccess',false],[t,'lastDamage',{source:'@player'}],[t,'hostile',true],
    [s.combat,'victims',[t.id]],[s.combat,'damageBy',{post:'@player'}]]){
    const prior=obj[k];obj[k]=v;assert.equal(hit().silentDeath,false,k);obj[k]=prior
  }
  s.perks.push('slayer')
  const critical=hit()
  assert(critical.critical&&!critical.silentDeath)
  s.sneak=false;assert.equal(hit().damage,critical.damage)
})

test('P06.07 exact and one-under unarmed gates, normal and aimed AP (combat.cc 6343–6506)',()=>{
  const w=bench(),p=w.state.profile
  let rejected=0
  for(const [attack,expected] of Object.entries({
    punch:[
      ['Punch',1,1,1,0,3,0,0],['Strong Punch',1,1,6,55,3,3,0],
      ['Hammer Punch',6,5,6,75,3,5,5],['Haymaker',9,5,7,100,3,7,15],
      ['Jab',5,5,7,75,3,3,10],['Palm Strike',12,5,7,115,6,7,20],
      ['Piercing Strike',16,5,7,130,8,10,40]
    ],
    kick:[
      ['Kick',1,1,1,0,3,0,0],['Strong Kick',1,1,6,40,4,5,0],
      ['Snap Kick',6,1,6,60,4,7,0],['Power Kick',9,6,6,80,4,9,5],
      ['Hip Kick',6,6,7,60,7,7,0],['Hook Kick',12,6,7,100,7,9,10],
      ['Piercing Kick',15,6,8,125,9,12,50]
    ]
  })){
    for(const [name,level,strength,agility,unarmed,ap,bonus,critical] of expected){
      const minimum={level,strength,agility,unarmed}
      const matching=()=>{
        p.skills.unarmed=p.unarmed
        return w.Unarmed.modes(attack,p).filter(m=>m.name===name)
      }
      Object.assign(p,minimum)
      const [basic,aim]=matching()
      assert(basic&&aim,name)
      assert.deepEqual([basic.ap,aim.ap,basic.bonus,basic.critical],[ap,ap+1,bonus,critical],name)
      for(const [key,value] of Object.entries(minimum)){
        if(value<2)continue
        Object.assign(p,minimum,{[key]:value-1})
        assert.equal(matching().length,0,name+' '+key)
        rejected++
      }
    }
  }
  console.log('14 primary/secondary techniques, 28 AP cases, one-below refusals',rejected)
})

test('ASSET01 weapon flags keep the primary and alternate attacks independent',()=>{
  const w=bench()
  for(const [id,a,b] of [['knife',3,3],['combatKnife',3,3],['sledgehammer',4,5],
    ['superSledge',3,4],['cattleProd',4,4],['throwingKnife',5,4]]){
    w.id=id
    const mag=w.weaponState(id)
    mag.gunMode=0
    const first=w.mode18(id)
    assert.equal(first.ap,a)
    assert.equal(first.throwing,id==='throwingKnife')
    assert.equal(first.swing,id!=='throwingKnife')
    mag.gunMode=3
    const next=w.mode18(id)
    assert.equal(next.ap,b)
    assert(!next.burst&&!next.throwing&&next.thrust)
    assert.equal(next.swing,id==='throwingKnife')
    assert.equal(next.skill,'meleeWeapons')
    mag.gunMode=4
    assert.equal(w.mode18(id).ap,b+1)
  }
  for(const [id,burst,ammo] of [['shotgun',0,'shells12'],['hkCaws',5,'shells12'],['fnFal',10,'ammo762'],
    ['pipeRifle',0,'ammo'],['scopedHuntingRifle',0,'fmj223'],['laserPistol',0,'smallCell'],['desertEagle',0,'ammo44JHP']]){
    const gun=w.goods[id].weapon
    assert.equal(gun.burst||0,burst)
    assert.equal(gun.ammo[0],ammo)
    assert.equal(w.modes18(id).includes(3),!!burst)
  }
  for(const id of ['brassKnuckles','spikedKnuckles','powerFist']){
    assert.equal(w.mode18(id).ap,3)
    assert.equal(w.mode18(id).skill,'unarmed')
  }
})
