'use strict'
// Private installed-game fixture. Set up the visit, absence and alarm in
// isolation. Use the real NPC table, clock, travel, quicksave and reload.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {north}=require('./north_driver.cjs')
boot(async ctx=>{
  const {p,assert,pass}=ctx
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  const enter=async()=>{
    await d.ev(()=>travelToZone('vcCouncil',null,true))
    await d.still()
  }
  const census=()=>d.ev(()=>{
    const z=SERVANTS_ZONES.vcCouncil,m=z.mapper
    const ids=m.actors().filter(a=>!a.dead&&z.zoneActors.some(o=>o.id===a.id)).map(a=>a.id)
    return [new Set(ids).size,ids.length,ids.includes('cnLockdown1'),ids.includes('cnLockdown2'),
      !!state.story.day3Summoned,sceneScale]
  })
  await d.ev(()=>{state.clockMin=540;state.bag.downtownPass=1})
  await enter()
  const normal=await census()
  assert.deepEqual(normal.slice(0,5),[42,42,false,false,false])
  assert(await d.ev(()=>{
    const z=SERVANTS_ZONES.vcCouncil,s=z.mapper.scene
    const visitors=z.zoneActors.filter(a=>['auctionClerk','chamberCorvus','chamberRook','chamberGuard'].includes(a.id))
    return visitors.length===4&&visitors.every(a=>!a.showWhen())&&
      z.zoneActors.length-visitors.length===44&&z.zoneProps.auctionPodium.subject==='survey-84524'&&
      !s.ids.has('at-auction-podium')&&z.mapper.workday.has('cnSon')
  }))
  pass('One gallery podium and two reserve officers off duty',normal)
  await d.ev(()=>{state.clockMin=720})
  await d.wait(()=>SERVANTS_ZONES.vcCouncil.zoneActors.some(a=>a._movingPose))
  await north(ctx).quick('council')
  await p.reload()
  d=await district(p)
  await d.still()
  assert.deepEqual(await census(),normal)
  assert(await d.ev(()=>ACTIVE_ZONE_ID==='vcCouncil'&&
    state.story.plazaPosts&&!!state.npcCombat['vcCouncil:cnWest'].workOrder))
  pass('A live order survived saving and reopening the district')
  await d.ev(()=>{
    const t=state.npcCombat['vcCouncil:cnEast']
    Object.assign(t,{dead:true,hp:0})
    travelToZone('vcDowntown',null,true)
    state.clockMin=1450
    state.story.day=2
    state.story.vcLockdown=true
  })
  await enter()
  assert.deepEqual(await census(),[43,43,true,true,false,normal[5]])
  await d.ev(()=>{state.story.vcLockdown=false})
  assert.deepEqual(await census(),[41,41,false,false,false,normal[5]])
  pass('Alarm changes reserve eligibility without reviving the sentry or starting proceedings')
},'frontier.html?m01=1')
