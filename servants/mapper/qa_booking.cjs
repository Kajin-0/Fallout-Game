'use strict'
// Disposable M01 fixtures. Only setup uses injected state. Use the campaign
// arrest, booking, escrow, dialogue, travel and real save/load handlers.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {north}=require('./north_driver.cjs')
boot(async ctx=>{
  const {p,assert,pass}=ctx
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  const use=(id,z='vcDowntown')=>d.ev(([id,z])=>{hide();runZoneAction(z,id)},[id,z])
  const reload=async name=>{
    await north(ctx).quick(name)
    await p.reload()
    d=await district(p)
    await d.still()
  }
  await d.ev(()=>{
    Object.assign(state.story,{heat:8,day:3})
    state.clockMin=2*1440+15*60
    state.hp=2
    state.caps=0
    state.profile.intelligence=2
    state.bag={pistol:1,downtownPass:1}
    checkZoneExitAccess({to:'vcDowntown'})
  })
  await d.pick(/Submit to arrest/)
  await d.pick(/Assess Cell B/)
  await d.still()
  await use('correctionsGuard')
  await d.pick(/wait.*money|Wait for processing/i)
  await d.pick(/Keep my place/)
  assert(await d.ev(()=>state.story.imprisoned&&state.clockMin===3780&&!state.bag.pistol&&
    state.hp===2&&!state.caps&&state.correctionsStock.pistol===1))
  await reload('booking')
  await d.ev(()=>{getNpcCombatant('correctionsGuard').dead=true})
  const before=await d.ev(()=>[state.clockMin,state.hp,state.caps,state.xp])
  await use('forceFieldEmitter')
  await d.pick(/wait.*money|Wait for processing/i)
  await d.pick(/I wait|Serve the four/)
  await d.pick(/Finish my last errand/)
  await d.still()
  await d.wait(()=>!SERVANTS_ZONES.vcDowntown.mapper.scene.ids.has('survey-94372'))
  assert.deepEqual(await d.ev(()=>[state.clockMin-240,state.hp,state.caps,state.xp]),before)
  assert(await d.ev(()=>{
    const s=state.story
    return !s.imprisoned&&!s.joraFreed&&!s.cellBReleased&&s.day3Summoned&&
      s.passRevoked&&!s.downtownCleared&&s.correctionsArmoryOpen&&
      !state.bag.pistol&&state.correctionsStock.pistol===1
  }))
  pass('Cancel and reload, incapacitated officer, four hours, prisoner unaffected, summons and separate receipt')
  await d.ev(()=>{hide();travelToZone('vcMaintenance',null,true)})
  await d.still()
  assert.equal(await d.ev(()=>ACTIVE_ZONE_ID),'vcMaintenance')
  await reload('old-floor')
  await use('maintExitDoor','vcMaintenance')
  await d.still()
  assert(await d.ev(()=>ACTIVE_ZONE_ID==='vcDowntown'&&
    SERVANTS_ZONES.vcDowntown.mapper.actors().filter(t=>t.id==='valerieMech').length===1))
  pass('Legacy service floor saved and restored with live exit and one mechanic')
  await d.ev(()=>{state.bag.wrench=1;state.bag.pistol=1;state.caps=245})
  await use('valerieMech')
  await d.pick(/Heavy Wrench/)
  await d.pick(/Inspect weapon/)
  await d.pick(/Tune 10mm/)
  await d.pick(/Nice work/)
  await d.still()
  await reload('tuned')
  await use('weaponBench')
  assert(await d.ev(()=>state.story.weaponMods.pistol&&state.caps===125&&!/Tune 10mm/.test(pane.innerText)))
  pass('One paid D07 pistol tune, same bench after reload, no second purchase')
},'frontier.html?m01=1')
