'use strict'
// Staged lamp and disk states, real district windows, clock and slots.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const before=await d.ev(()=>{
    state.story.connarLastStandLooted=true
    state.bag.connarHolotape=1
    for(let i=1;i<=3;i++)Object.assign(getNpcCombatant('cisternScorp'+i,'vcOverflowCistern'),{dead:true,hp:0})
    travelToZone('vcOverflowCistern',undefined,true)
    if(frontierExit.ghost().length||!recruitCompanion2274('kess'))throw Error('Bad company')
    state.companion.waitingZone=ACTIVE_ZONE_ID
    if(frontierExit.ghost().length)throw Error('Remote reconstruction')
    state.companion.waitingZone=null
    runZoneAction(ACTIVE_ZONE_ID,'connarFootlocker')
    return state.clockMin
  })
  await d.pick(/Roxy, hold/)
  await d.pick(/Play the lamp/)
  await d.pick(/Lay his disk/)
  await d.pick(/Fit the strip/)
  await n.show('curfew')
  await d.pick(/Turn the strip/)
  await d.pick(/Did you go back/)
  await n.show('went-home')
  await d.pick(/Stand beside her/)
  await d.still()
  const {state:s}=await n.quick('drill')
  assert(s.story.kessHeardTape&&s.story.kess_drilled&&s.story.kess_lock)
  assert.equal(s.clockMin-before,1440)
  pass('Matched bell and pass with deployed Roxy, 1 day, no waiting proxy')
  await d.ev(()=>runZoneAction(ACTIVE_ZONE_ID,'connarFootlocker'))
  await d.pick(/Roxy, hold/)
  await d.pick(/Put the lamp down/)
  assert.equal(await d.ev(()=>state.clockMin),s.clockMin)
  pass('No second bill')
},entry)
