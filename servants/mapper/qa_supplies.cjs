'use strict'
// Staged trading audit. Run test_supplies.mjs with GATE_PROOF first.
// Never run this from the ordinary campaign playthrough driver.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const fs=require('node:fs')
boot(async ctx=>{
  const {assert,pass,file}=ctx
  const {stalls}=JSON.parse(fs.readFileSync(process.argv[3]||file('circuits.json')))
  const n=north(ctx),d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const facts=await d.ev(records=>{
    const book=['jacket','leather','metal','combat','power']
    const inventory=()=>structuredClone(state.merchants.bram)
    travelToZone('outerCourtyard',undefined,true)
    const select=re=>{
      const buttons=[...pane.querySelectorAll('.choices button')]
      const b=buttons.find(b=>re.test(b.innerText))
      if(!b)throw Error(re+' · '+buttons.map(b=>b.innerText.slice(0,44)).join(', '))
      b.click()
    }
    const request=(id,first,second)=>{
      hide()
      runZoneAction('outerCourtyard',id)
      select(first)
      if(second)select(second)
      hide()
    }
    const open=()=>request('courtyardTrader',/supplies/i)
    const appear=()=>SERVANTS_ZONES.outerCourtyard.zoneActors.find(a=>a.id==='caravanScout').showWhen()
    const start={bag:{...state.bag},rounds:state.rounds,hands:[...state.hands],caps:state.caps,
      armor:state.armor,scout:appear(),barter:skillVal16('barter')}
    open()
    const first=inventory()
    state.story.day=2
    const visible=appear()
    state.story.downtownCleared=true
    open()
    const street=inventory()
    state.story.vault8Access=true
    open()
    const inner=inventory()
    // No new item when an eligible shop opens after a purchase.
    state.merchants.bram.bag.laserRifle--
    open()
    const left=inventory().bag.laserRifle
    state.story.caravanUnderUnlocked=state.story.bramUnderUnlocked=true
    request('courtyardTrader',/quiet word/i,/false-bottom/i)
    request('caravanScout',/trading/i)
    request('caravanScout',/quiet word/i,/bolted/i)
    const city=['bram','bramUnder','caravanDay2','caravanUnder'].map(id=>({
      ...(id==='bram'?inner:state.merchants[id]),region:'city',map:'outerCourtyard',id,prior:true
    }))
    const list=records.concat(city).map(d=>{
      const quotes=Object.entries(d.bag).map(([k,n])=>{
        const a=goods[k]
        return {k,n,label:a?.name,category:a?.kind,weapon:!!a?.weapon,
          pay:merchantBuyPrice21(k,d.barter,d.id),receive:playerSellPrice21(k,d.barter,d.id)}
      })
      return {...d,quotes}
    })
    const armor=book.map(id=>{
      const {ac,dt,dr,st}=goods[id]
      const corpses=Object.entries({...NPC_COMBAT_SPECS,...AMBIENT_COMBAT_SPECS})
        .filter(([,x])=>x.loot?.[id]).map(([k])=>k)
      return {id,ac,dt,dr,st,corpses,shops:list.filter(d=>d.bag[id]).map(d=>d.id)}
    })
    return {start,first,visible,street,inner,left,armor,stores:SERVANTS_STORES,list}
  },stalls)
  fs.writeFileSync(file('supplies.json'),JSON.stringify(facts,null,2))
  const {first,street,inner,left,visible,start,list,armor,stores}=facts
  assert(!start.armor&&!start.rounds&&!start.scout&&visible)
  assert(!(start.bag.pistol||start.bag.ammo||start.bag.ammoAP||start.bag.jacket))
  assert(first.bag.pistol===1&&first.bag.ammo===3&&!first.bag.smg10&&!first.bag.mine)
  assert(street.bag.leather===1&&street.bag.huntingRifle===1&&street.bag.ammoAP===6&&!street.bag.combat)
  assert(inner.bag.combat===1&&inner.bag.laserRifle===1&&left===0)
  assert(stores.annex.pistol===1&&stores.annex.ammo===2&&stores.corrections.combatShotgun===1)
  assert.equal(list.length,60)
  for(const d of list)for(const q of d.quotes){
    assert(q.label&&q.n>0&&q.pay>=q.receive&&q.receive>0,JSON.stringify([d.id,q]))
  }
  const gunshops=list.filter(d=>d.quotes.some(q=>q.weapon)).map(d=>d.id)
  pass('Act I clearances, finite shelves and native quotes',{start,gunshops,
    counters:list.length,stock:list.flatMap(d=>d.quotes).length,regions:new Set(list.map(d=>d.region)).size})
  assert.deepEqual(armor.map(a=>[a.ac,a.dt,a.dr,a.st]),[[8,0,20,0],[15,2,25,0],[10,4,30,0],[20,5,40,0],[25,12,40,3]])
  assert.equal(armor[4].shops.length+armor[4].corpses.length,0)
  pass('Normal armor and combat drops',armor)
},entry)
