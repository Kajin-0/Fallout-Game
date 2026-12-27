'use strict'
// Stage hires and dates. Use the actual orders screen, conversation, sale,
// and quick slot. No staged hire is counted as a character playthrough.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  for(const [id,ask,k] of [['bex',/cap under my blanket/,'coin'],['jora',/pocketful/,'beans'],['kess',/spool of/,'string']]){
    const ok=await d.ev(id=>{
      if(!recruitCompanion2274(id))return false
      openCompanionControl2274()
      return true
    },id)
    assert(ok)
    await d.pick(/A word before/)
    await d.pick(ask)
    await n.show('crew-'+id)
    await d.pick(/Let’s go/)
    await d.still()
    const record=await n.quick(id)
    assert(record.state.story.trailTalk[id][k])
    pass(id+' remembers a personal question in the quick slot')
  }
  await d.ev(()=>{
    state.profile.intelligence=1
    openCompanionControl2274()
  })
  await d.pick(/Talk\?/)
  await d.pick(/wheels/)
  await n.show('crew-low')
  await d.pick(/Go\./)
  assert(await d.ev(()=>state.story.trailTalk.kess.toy))
  await d.ev(()=>{
    state.companion.waitingZone='processingGate'
    travelToZone('vcSpittoon',undefined,true)
    Travellers.witness('pocket')
  })
  assert(!await d.ev(()=>state.story.trailTalk.kess.lifted))
  await d.ev(()=>{
    const cp=state.companion
    cp.waitingZone=null
    cp.zoneId=ACTIVE_ZONE_ID
    placeCompanionNearPlayer(cp,true)
    Travellers.witness('pocket')
    state.story.joraFreed=true
    cp.playerGiven={whiskey:1}
    cp.bag.whiskey=1
    runZoneAction('vcSpittoon','dornBounty')
  })
  assert(await d.ev(()=>state.story.trailTalk.kess.lifted))
  await d.pick(/Pay me 180/)
  await n.show('crew-betrayal')
  await d.pick(/Pocket 180/)
  const failed=await d.ev(()=>{
    const allowed=recruitCompanion2274('kess')
    Travellers.witness('sale')
    return [allowed,state.companion?.id||null,state.story.dornResolved,state.bag.whiskey,state.story.leftCompany?.kess]
  })
  assert.deepEqual(failed,[false,null,'soldJora',1,true])
  pass('Low comprehension, absent witness, observed theft and departure after selling out Della',failed)
},entry)
