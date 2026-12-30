import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {
  seededCourtyardMap,
  seedCourtyardUnit,
  ensureCourtyardSeed,
  validCourtyard,
  trackDepositDelta,
  applyCourtyardWitness
} from './frontier/districts/courtyard.mjs'

function loadRealItemCatalog(){
  const itemsSrc=readFileSync(new URL('../data/items.js',import.meta.url),'utf8')
  const sandbox={window:{SERVANTS_ITEMS:{}}}
  vm.runInNewContext(itemsSrc,sandbox)
  // Core base items defined in modules.js (`goods`)
  const baseGoods={
    pistol:{name:'10mm pistol',kind:'Small Guns',value:250},
    ammo:{name:'10mm JHP',kind:'Ammo',value:3},
    ammoAP:{name:'10mm AP',kind:'Ammo',value:5},
    shot:{name:'Stimpak',kind:'Medical',value:175},
    super:{name:'Super Stimpak',kind:'Medical',value:400},
    soda:{name:'Nuka-Cola',kind:'Food',value:25},
    wrench:{name:'Heavy Wrench',kind:'Tool',value:65},
    jacket:{name:'Leather Jacket',kind:'Armor',value:250},
    leather:{name:'Leather Armor',kind:'Armor',value:700},
    metal:{name:'Metal Armor',kind:'Armor',value:1100},
    combat:{name:'Combat Armor',kind:'Armor',value:2500},
    power:{name:'Power Armor',kind:'Armor',value:4500},
    radio:{name:'Radio',kind:'Misc',value:150},
    tail:{name:'Radscorpion Tail',kind:'Misc',value:50},
    key:{name:'Key',kind:'Access',value:0},
    tag:{name:'Tag',kind:'Access',value:0}
  }
  return {...baseGoods,...sandbox.window.SERVANTS_ITEMS}
}

const CATALOG=loadRealItemCatalog()
const BANNED=new Set([
  'shot','super','firstAidKit','fieldMedicKit','doctorsBag','radAway','radX',
  'psycho','jet','buffout','mentats','pistol','smg10','huntingRifle','combatShotgun',
  'pistol223','plasmaPistol','laserRifle','spear','sharpenedSpear','throwingSpear',
  'crowbar','jacket','leather','metal','combat','power','bookGuns','bookScience',
  'bookFirstAid','bookElectronics','bookOutdoorsman','connarKey','connarLedger',
  'annexCard','notarySeal','downtownPass','bondReceipt','wrench','tail','cellKey',
  'vault8Pass','plasticExplosives','dynamite','mine','motionSensor',
  'electronicLockpick','electronicLockpickMk2'
])

test('VC03-P07 Courtyard seeded finds maintain ~42% empty ratio, real items, zero banned loot & bounded economy across 50 seeds',()=>{
  const layouts=new Set()
  let maxRetail=0,maxCaps=0
  for(let seed=1;seed<=50;seed++){
    const m=seededCourtyardMap(seed,CATALOG)
    assert.equal(validCourtyard(m,CATALOG),true,'seed '+seed+' passes validCourtyard')
    const entries=Object.entries(m)
    assert.equal(entries.length,19,'all 19 Courtyard units present')
    const isEmpty=s=>s.caps===0&&Object.keys(s.bag).length===0
    const emptyKeys=entries.filter(([,s])=>isEmpty(s)).map(([k])=>k)
    const stockedKeys=entries.filter(([,s])=>!isEmpty(s)).map(([k])=>k)
    assert.equal(emptyKeys.length,8,'seed '+seed+' keeps 8/19 (~42.1%) empty')
    assert.equal(stockedKeys.length,11,'seed '+seed+' stocks 11/19 (~57.9%)')
    for(const mustEmpty of ['outer-court/0/survey-59516','outer-court/0/survey-62236','outer-court/0/survey-79552']){
      assert.equal(isEmpty(m[mustEmpty]),true,mustEmpty+' remains empty')
    }
    for(const mustStock of ['outer-court/0/shared','outer-court/0/survey-184124','outer-court/0/survey-65716','outer-court/0/survey-182392']){
      assert.equal(isEmpty(m[mustStock]),false,mustStock+' is stocked')
    }
    let retail=0,caps=0,uncommons=0
    for(const [k,s] of entries){
      caps+=s.caps
      for(const [id,qty] of Object.entries(s.bag)){
        assert.ok(Object.hasOwn(CATALOG,id),'valid item '+id+' in '+k)
        assert.ok(!BANNED.has(id),'banned item '+id+' never spawns in Courtyard')
        assert.ok((!CATALOG[id].weapon||id==='flare')&&CATALOG[id].kind!=='Armor'&&!CATALOG[id].skillBook&&CATALOG[id].kind!=='Papers'&&CATALOG[id].kind!=='Access',
          'no combat weapon/armor/book/paper/access in Courtyard: '+id)
        if(['tool','lockpicks','mirroredShades','lighter'].includes(id))uncommons++
        retail+=(CATALOG[id].value||0)*qty
      }
    }
    assert.ok(uncommons<=1,'at most 1 uncommon find per campaign (got '+uncommons+')')
    assert.ok(caps<=55,'total loose caps across all 19 Courtyard containers stays modest (got '+caps+')')
    assert.ok(retail<=550,'total raw retail value across all 19 containers stays bounded (got '+retail+')')
    const pubKeys=new Set(['outer-court/0/shared','outer-court/0/survey-145400','outer-court/0/survey-57640','outer-court/0/survey-62236','outer-court/0/survey-184124','outer-court/0/petition'])
    let pubRetail=0
    for(const [k,s] of entries){
      if(!pubKeys.has(k))continue
      pubRetail+=s.caps
      for(const [id,qty] of Object.entries(s.bag))pubRetail+=(CATALOG[id].value||0)*qty
    }
    assert.ok(pubRetail<=160,'public/legal Courtyard finds stay modest so Toma’s Stimpak choice holds (got '+pubRetail+')')
    if(retail>maxRetail)maxRetail=retail
    if(caps>maxCaps)maxCaps=caps
    layouts.add(JSON.stringify(m))
    // Determinism check: calling seedCourtyardUnit matches seededCourtyardMap exactly
    for(const [k,s] of entries){
      assert.deepEqual(seedCourtyardUnit(k,seed,CATALOG),s)
    }
  }
  assert.ok(layouts.size>=45,'distinct seeds produce genuine campaign-to-campaign variety ('+layouts.size+'/50 unique)')
})

test('VC03-P07 ensureCourtyardSeed persists one stable seed per campaign without rerolling',()=>{
  const story={}
  const s1=ensureCourtyardSeed(story,()=>0.42)
  const s2=ensureCourtyardSeed(story,()=>0.99)
  assert.equal(s1,s2)
  assert.equal(story.courtyardSeed,s1)
})

test('VC03-P07 deposit tracking protects player deposits while flagging owned stock withdrawals',()=>{
  const dep={bag:{},caps:0}
  // Empty shelf: player deposits $5 and 2 sodas, then withdraws them -> zero theft
  assert.equal(trackDepositDelta(dep,{kind:'caps',key:'caps',n:5},{bag:{},caps:0},true),false)
  assert.equal(trackDepositDelta(dep,{kind:'bag',key:'soda',n:2},{bag:{},caps:5},true),false)
  assert.equal(trackDepositDelta(dep,{kind:'caps',key:'caps',n:5},{bag:{soda:2},caps:5},false),false)
  assert.equal(trackDepositDelta(dep,{kind:'bag',key:'soda',n:2},{bag:{soda:2},caps:0},false),false)
  // Owned shelf starts with boxOfNoodles: 1. Player deposits soda: 1, then Take All -> tookOwned = true!
  const dep2={bag:{},caps:0}
  assert.equal(trackDepositDelta(dep2,{kind:'bag',key:'soda',n:1},{bag:{boxOfNoodles:1},caps:0},true),false)
  assert.equal(trackDepositDelta(dep2,null,{bag:{boxOfNoodles:1,soda:1},caps:0},false),true)
  assert.deepEqual(dep2,{bag:{},caps:0})
})

test('VC03-P07 witness checks respect opaque walls, off-shift/dead owners, Sneak, and one-offense-per-unit cap',()=>{
  const savedGlobals={state:globalThis.state,player:globalThis.player,window:globalThis.window}
  try{
    const barks=[],rxLogs=[]
    globalThis.state={sneak:false,story:{heat:0}}
    globalThis.player={x:100,y:100}
    globalThis.window={
      traceChannel:()=>false,
      Travellers:{witness:kind=>rxLogs.push(kind)}
    }
    globalThis.spawnFloat16=(who,msg)=>barks.push([who.id,msg])
    globalThis.modNpcReaction2274=(who,d)=>rxLogs.push(['rx',who.id,d])
    globalThis.addRep2274=(side,d)=>rxLogs.push(['rep',side,d])
    globalThis.update=()=>{}
    const unit={name:'Wooden shelves',custody:{owner:'courtyardTrader',side:'stacks',bark:'Hands off!'}}
    const bram={id:'courtyardTrader',name:'Bram',x:160,y:100,hp:30,dead:false}
    // 1. Opaque wall blocks sighting -> unwitnessed
    const wallMap={actors:()=>[bram],hidden:()=>false,trace:()=>true}
    assert.equal(applyCourtyardWitness({},wallMap,unit,'outer-court/0/survey-56056'),null)
    assert.equal(globalThis.state.story.heat,0)
    // 2. Hidden / off-shift or dead owner -> unwitnessed
    const hiddenMap={actors:()=>[bram],hidden:()=>true,trace:()=>false}
    assert.equal(applyCourtyardWitness({},hiddenMap,unit,'outer-court/0/survey-56056'),null)
    const deadMap={actors:()=>[{...bram,dead:true,hp:0}],hidden:()=>false,trace:()=>false}
    assert.equal(applyCourtyardWitness({},deadMap,unit,'outer-court/0/survey-56056'),null)
    // 3. Clear sightline -> witnessed ONCE (+1 Heat, reaction -20, burglary witness)
    const clearMap={actors:()=>[bram],hidden:()=>false,trace:()=>false}
    const w=applyCourtyardWitness({},clearMap,unit,'outer-court/0/survey-56056')
    assert.equal(w.id,'courtyardTrader')
    assert.equal(globalThis.state.story.heat,1)
    assert.equal(barks.length,1)
    assert.ok(rxLogs.includes('burglary'))
    // 4. Second item from the SAME shelf never double-penalizes!
    assert.equal(applyCourtyardWitness({},clearMap,unit,'outer-court/0/survey-56056'),null)
    assert.equal(globalThis.state.story.heat,1)
    // 5. Official Field Post locker spots uninstantiated zoneActor guard (`ambientRole: 'guard'`)!
    const officialUnit={name:'Locker',custody:{owner:'fieldClerk',guards:true,official:true,side:'vaultCity',rep:-1,bark:'Guards!'}}
    const guardZoneActor={id:'yardGuard1',name:'Vault City Guard',ambientRole:'guard',x:140,y:100}
    const guardMap={actors:()=>[guardZoneActor],hidden:()=>false,trace:()=>false}
    const gw=applyCourtyardWitness({},guardMap,officialUnit,'outer-court/0/survey-182032')
    assert.equal(gw.id,'yardGuard1')
    assert.equal(globalThis.state.story.heat,3) // +2 official Heat
  }finally{
    globalThis.state=savedGlobals.state
    globalThis.player=savedGlobals.player
    globalThis.window=savedGlobals.window
    delete globalThis.spawnFloat16
    delete globalThis.modNpcReaction2274
    delete globalThis.addRep2274
    delete globalThis.update
  }
})
