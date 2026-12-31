'use strict'
// The tunnel hatch and the mechanic's front door are independent routes.
// Start at the live intake, use the actual hatch, save and climb back out.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {north}=require('./north_driver.cjs')
boot(async ctx=>{
  const {p,pass,assert}=ctx
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  const allowed=to=>d.ev(to=>{
    const ok=checkZoneExitAccess({to})
    if(modal.open)hide()
    return ok
  },to)
  const at=()=>d.ev(()=>[ACTIVE_ZONE_ID,player.cell.col,player.cell.row])
  assert(await d.ev(()=>state.story.workStreet&&state.story.courtBuildings&&
    !state.story.tunnelsDiscovered&&SERVANTS_ZONES.outerCourtyard.zoneProps.cellarHatch.subject==='works-hatch'))
  assert.equal(await allowed('maintenanceTunnels'),false)
  await d.visit('cellarHatch')
  await d.pick(/Leave it closed/)
  await d.still()
  assert.equal(await allowed('maintenanceTunnels'),false)
  const lip=await at()
  assert.equal(lip[0],'outerCourtyard')
  assert(['130,162','129,163','130,164'].includes(lip.slice(1).join()))
  await d.visit('cellarHatch')
  await d.pick(/Climb down/)
  await d.wait(()=>ACTIVE_ZONE_ID==='maintenanceTunnels'&&state.story.tunnelsDiscovered)
  await d.still()
  const below=await at()
  await north(ctx).quick('tunnel')
  await p.reload()
  d=await district(p)
  await d.still()
  assert.deepEqual(await at(),below)
  assert(await d.ev(()=>!!state.story.tunnelsDiscovered))
  await d.visit('stacksLadder')
  await d.wait(()=>ACTIVE_ZONE_ID==='outerCourtyard')
  await d.still()
  const back=await at()
  assert.deepEqual(back,['outerCourtyard',130,162])
  assert(await allowed('maintenanceTunnels'))
  assert.equal(await allowed('vcMaintenance'),false)
  assert.equal(await allowed('vcDowntown'),false)
  pass('Discovery, cancellation, saved tunnel, live ladder and separate inner gate',{lip,below,back})

  // The pass and starting street position are fixtures. Open only the
  // surveyed front door, read the actual screen and walk back outside.
  await d.ev(()=>{
    state.bag.downtownPass=1
    // The Downtown mapper itself is lazy until the first transition.
    if(!travelToZone('vcDowntown',[11499,5760]))throw Error('Pass refused')
  })
  await d.wait(()=>ACTIVE_ZONE_ID==='vcDowntown')
  await d.still()
  assert.equal(await allowed('vcMaintenance'),false)
  assert.deepEqual(await at(),['vcDowntown',136,180])
  const door='survey-226576'
  assert(await d.ev(id=>{
    const z=SERVANTS_ZONES.vcDowntown
    return !z.zoneProps.maintenanceDoor&&!z.mapper.scene.ids.get(id).o.door.open&&
      !z.mapper.roomAt(player)&&!accessiblePath(player.cell,z.mapper.scene.byHex.get('136,171'))?.length
  },door))
  await d.visit('part-'+door)
  await d.wait(id=>SERVANTS_ZONES.vcDowntown.mapper.scene.ids.get(id).o.door.open,door)
  await d.still()
  const walk=async key=>{
    const pt=await d.ev(k=>{
      const c=SERVANTS_ZONES.vcDowntown.mapper.scene.byHex.get(k)
      return [c.x,c.y]
    },key)
    await d.click(pt)
    await d.wait(k=>!player.moving&&[player.cell.col,player.cell.row].join()===k,key)
  }
  await walk('136,171')
  await d.wait(()=>SERVANTS_ZONES.vcDowntown.mapper.reveal.get('eave-50-47')===1)
  await d.visit('maintTerminal')
  await d.pick(/Disconnect/)
  await d.still()
  assert(await d.ev(()=>ACTIVE_ZONE_ID==='vcDowntown'&&!state.story.murderClues?.doorLog))
  await walk('136,180')
  await d.wait(()=>SERVANTS_ZONES.vcDowntown.mapper.reveal.get('eave-50-47')===0)
  assert.equal(await allowed('vcMaintenance'),false)
  pass('D07 shop, no old portal or early clue, screen and street return',await at())
},'frontier.html?m01=1')
