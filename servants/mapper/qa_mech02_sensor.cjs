'use strict'
// The installed client owns inventory, automap, controls and the quick slot.
const {native}=require('./mech02_native.cjs')
native(async({p,restart,assert,pass,snap})=>{
  const status=()=>p.evaluate(()=>pane.querySelector('[data-sweep]').textContent)
  const charges=()=>p.evaluate(()=>readLoad2274(state,'motionSensor',0).charges)
  const close=async()=>{await p.keyboard.press('Escape');await p.waitForFunction(()=>!modal.open)}
  const key=k=>p.keyboard.press(k)
  await p.evaluate(()=>{delete state.bag.motionSensor;automap16()})
  await key('s')
  assert.match(await status(),/No motion sensor/)
  await close()
  const context=await p.evaluate(()=>{
    state.bag.motionSensor=1
    useItem('motionSensor')
    const map=JSON.stringify(state.automap)
    return {map,weight:goods.motionSensor.weight,equips:goods.motionSensor.equippable}
  })
  assert.equal(context.weight,7);assert(context.equips)
  assert.match(await status(),/Equip/)
  assert.equal(await charges(),150)
  await snap('bag')
  await close()
  const filters=await p.evaluate(()=>{
    const old=getZoneHumanCombatants
    try{
      const examples=['live','ko','dead','hidden','off','withdrawn','zero','gone','party']
      getZoneHumanCombatants=()=>examples.map((id,i)=>({id,x:70,y:80,hp:id==='zero'?0:20,ko:id==='ko',
        hidden:id==='hidden',dead:id==='dead',zoneId:id==='off'?'outerCourtyard':ACTIVE_ZONE_ID,
        withdrawn:id==='withdrawn',hiddenWhen:()=>id==='gone',separated:id==='party'}))
      return motionContacts2274(SERVANTS_ZONES[ACTIVE_ZONE_ID]).map(t=>t.id).filter(k=>examples.includes(k))
    }finally{getZoneHumanCombatants=old}
  })
  assert.deepEqual(filters,['live','ko'])
  assert(await p.evaluate(()=>{const ok=equip(state,'motionSensor',0);openPipBoy21('map');return ok}))
  await p.locator('[data-scan]').click()
  assert.equal(await charges(),149)
  await p.locator('[data-pip-grid]').click()
  await key('s');await key('s')
  assert.match(await status(),/149/)
  assert.equal(await charges(),149)
  await snap('pip')
  await close()
  assert(await p.evaluate(()=>{
    const id='motionSensor'
    const pack={bag:{},weapons:{}}
    const unit=takeCopies2274(state,id,1,0)
    receiveCopies2274(pack,id,1,unit)
    if(readLoad2274(pack,id).charges!==149||state.bag[id])return false
    receiveCopies2274(state,id,1,takeCopies2274(pack,id,1))
    if(readLoad2274(state,id).charges!==149||pack.bag[id]||!equip(state,id,1))return false
    state.active=1
    state.weapons[id].charges=1
    renderSlot()
    return true
  }))
  await key('u')
  assert.match(await status(),/active.*0 charges/)
  assert.equal(await charges(),0)
  await key('s')
  await snap('last')
  await close()
  assert.equal(await p.evaluate(()=>JSON.stringify(state.automap)),context.map)
  p=await restart()
  await p.locator('#grid').click()
  await key('s')
  assert.match(await status(),/No charges left/)
  assert.equal(await charges(),0)
  assert.equal(await p.evaluate(()=>JSON.stringify(state.automap)),context.map)
  await snap('empty',p)
  await close()
  const validation=await p.evaluate(()=>{
    const original=serializeGame21('',false)
    const check=x=>validDistrictSlot2274(x)
    const legacy=structuredClone(original),bad=structuredClone(original)
    delete legacy.state.automap
    Object.values(bad.state.automap)[0].rows[2]='1X'
    return [check(original),check(legacy),check(bad)]
  })
  assert.deepEqual(validation,[true,true,false])
  pass('Scanner in either hand, two invalid activations, filter, copy transfer, one charge per sweep, zero after restart',context.weight)
})
