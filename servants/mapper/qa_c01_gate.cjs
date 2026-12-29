// Untouched new intake, no state writes and no grants.
'use strict'
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
boot(async({p,snap,pass,assert})=>{
  const d=await district(p,snap)
  await d.pick(/^Take /);await d.still()
  const t=Date.now()
  await d.cross(195,745,'stacksTenements')
  await d.visit('cellarHatch');await d.pick(/Climb down/)
  await d.wait(()=>ACTIVE_ZONE_ID==='maintenanceTunnels');await d.still()
  await d.visit('cisternDoor');await d.pick(/Unlatch/)
  await d.wait(()=>ACTIVE_ZONE_ID==='vcOverflowCistern');await d.still()
  const info=()=>d.ev(()=>[ACTIVE_ZONE_ID,state.hp,state.clockMin,state.story.act1Outcome,inBattle(),
    getZoneHumanCombatants().map(a=>[a.id,a.hostile,a.hp])])
  pass('Offered',[await info(),Date.now()-t])
  await snap('optional')
  if(!await d.ev(()=>inBattle()))await d.visit('cisternScorp1')
  await d.wait(()=>modal.open||inBattle())
  if(await d.ev(()=>modal.open))await d.pick(/attack|fight/i)
  await d.wait(()=>inBattle())
  pass('Voluntary',[await info(),Date.now()-t])
  assert(!await d.ev(()=>state.story.act1Outcome))
  await snap('battle')
},'frontier.html?m01=1&dev=1')
