'use strict'
// Real M01 controls. Start with the offered character, no state writes.
// node qa_expeditions.cjs http://127.0.0.1:PORT/mapper/ [ridge|relay|brood|ledge]
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {north}=require('./north_driver.cjs')
boot(async ctx=>{
  const {p,pass,assert,snap}=ctx
  let d=await district(p)
  await d.pick(/^Take /);await d.still()
  const zone=async id=>{
    await d.wait(id=>ACTIVE_ZONE_ID===id&&!player.moving&&!modal.open,id)
    await d.frames(12)
    assert(!await d.ev(()=>inBattle()||state.story.act1Outcome))
  }
  const use=async id=>{
    await d.key('Home');await d.frames(3);await d.visit(id)
    await d.wait(()=>modal.open||inBattle())
    assert(!await d.ev(()=>player.moving||inBattle()))
  }
  const home=async(id,to)=>{
    await d.visit(id);await zone(to)
  }
  const street='outerCourtyard',pipe='maintenanceTunnels',sump='vcOverflowCistern'
  const route=process.argv[3]||'brood'
  assert(['brood','ridge','ledge','relay'].includes(route))
  if(route==='ridge'||route==='relay'){
    await use('ridgeTrailProp')
    await d.pick(/Follow the ridge/);await zone('vcPerimeterRidge')
    await snap('saddle')
    await use('ridgeWaybill');await d.pick(/Pocket the Stamped/);await d.still()
    assert(await d.ev(()=>state.bag.reddingWaybill===1&&!state.story.haleOutcome&&!state.story.relaySilenced))
    pass('The waybill can be recovered without picking a side')
    if(route==='relay'){
      await use('haldenBos');await d.pick(/Recognize the stamp/)
      await snap('runner');await d.pick(/down to the board/)
      await use('haleEnclave');await d.pick(/Step straight into the sunlight/)
      await d.pick(/Take Navarro/);await d.still()
      assert(await d.ev(()=>state.story.haleOutcome==='talked'&&state.bag.enclaveHolodisk===1&&!state.story.relaySilenced))
      await use('relayBeacon');await d.pick(/Shut down the looping/);await d.still()
      assert(await d.ev(()=>state.story.relaySilenced&&state.bag.enclaveHolodisk===1&&!state.story.bosRecognized))
      await use('haldenBos');await d.pick(/Hand Knight Torrence/);await d.pick(/Take Big Book/)
      await d.still()
      assert(await d.ev(()=>state.story.bosRecognized&&!state.story.rookGotEnclaveDisk))
      pass('Courier follow-up, peaceful log, separate shutdown and Brotherhood copy')
    }
    await home('ridgeExitTrail',street)
    const caps=await d.ev(()=>state.caps)
    await use('courtyardBountyBoard');await d.pick(/Turn in Stamped/);await d.still()
    assert(await d.ev(c=>state.story.bountyWaybill&&!state.bag.reddingWaybill&&state.caps===c+85,caps))
    await use('courtyardBountyBoard')
    assert.doesNotMatch(await d.f.locator('.choices').innerText(),/Turn in Stamped/)
    await snap('settled');await d.pick(/Step back/)
    await d.still();await north(ctx).quick()
    await p.reload();d=await district(p);await zone(street)
    assert(await d.ev(c=>state.story.bountyWaybill&&!state.bag.reddingWaybill&&state.caps===c+85,caps))
    pass('South sign to the Courtyard, one board payment through F6/reload')
    return
  }
  if(route==='ledge'){
    await use('cellarHatch');await d.pick(/Climb down/);await zone(pipe)
    await use('cisternDoor');await d.pick(/Unlatch/);await zone(sump)
    const step=async point=>{
      await d.click(point);await d.still();await zone(sump)
    }
    await step([453,430]);await step([663,334])
    await use('connarFootlocker');await snap('ledge')
    await d.pick(/Back away/);await d.still()
    assert(!await d.ev(()=>state.story.connarLastStandLooted||state.story.cisternCleared))
    await step([663,334]);await step([453,430])
    await home('cisternExitDoor',pipe);await home('stacksLadder',street)
    pass('Dry ledge to the guarded locker and back to the street without a kill or a grant')
    return
  }
  await use('dose');await d.pick(/patrol hit/i);await d.pick(/Inject Toma/);await d.pick(/cookfire safely/)
  await d.packUse('connarKey',/^Use$/i);await d.wait(()=>!player.moving&&!motion20&&state.story.lockerUnlocked)
  await d.visit('cache');await d.take()
  await use('cellarHatch');await d.pick(/Climb down/);await zone(pipe)
  await use('tunnelRunner');await d.pick(/Cover me in the North/);await d.pick(/through the bulkhead/)
  const enter=async()=>{
    await use('cisternDoor');await d.pick(/Unlatch/);await zone(sump)
  }
  await enter()
  await snap('dry')
  await home('cisternExitDoor',pipe)
  await enter()
  pass('Trix and a voluntary retreat with all three alive')
  await use('bexCistern');await d.pick(/flooded bridge/)
  await snap('plan');await d.pick(/Kick the grate/)
  await d.wait(()=>inBattle()&&!modal.open)
  assert.equal(await d.ev(()=>getLivingHostiles().filter(t=>t.skin==='Radscorpion').length),3)
  await snap('brood')
  // A scorpion can win initiative. Sampling once at the screenshot
  // could leave the first player turn open indefinitely.
  await d.wait(()=>state.story.bexServed||inBattle()&&state.combat.turn==='player'&&canManage()&&!modal.open)
  if(!await d.ev(()=>state.story.bexServed))await d.f.locator('#next').click()
  await d.wait(()=>state.story.bexServed)
  assert(await d.ev(()=>!state.story.cisternCleared&&!state.story.act1Outcome))
  pass('Voluntary three-creature battle and actual Trix covering fire')
},'frontier.html?m01=1')
