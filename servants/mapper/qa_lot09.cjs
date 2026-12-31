'use strict'
// Installed M01. Only seed a free applicant at the last minute before
// notice. Use the actual podium, field clock, save format and replies.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
boot(async({p,pass,assert})=>{
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  await d.ev(()=>{
    Object.assign(state.story,{day:3,downtownCleared:true})
    state.clockMin=3959
    travelToZone('vcCouncil',SERVANTS_ZONES.vcCouncil.galleryArrival,true)
  })
  await d.still()
  const read=()=>d.ev(()=>{
    const s=state.story
    return [!!s.day3Summoned,!!s.lotDelayed,!!s.plazaCalled,!!s.act1Outcome,s.heat]
  })
  const reload=async()=>{
    await p.evaluate(async()=>{
      frontierTrial.write('one')
      await frontierTrial.resume(frontierTrial.repo.read('one').record)
    })
    d=await district(p)
    await d.still()
  }
  const heat=await d.ev(()=>state.story.heat)
  await d.ev(()=>workDistrictMinutes(1,true))
  await d.wait(()=>modal.open&&pane.innerText.includes('Central Council Bell'))
  await d.key('Escape')
  await d.frames()
  assert(await d.ev(()=>modal.open))
  assert.deepEqual(await read(),[true,false,false,false,heat])
  await d.pick('Finish my last errand')
  await d.still()
  await reload()
  assert.deepEqual(await read(),[true,true,false,false,heat+1])
  pass('18:00 on foot, deliberate delay once and uncalled after load')
  await d.visit('auctionPodium')
  await d.pick('Before I ring')
  await d.pick('Leave the bell')
  await d.still()
  assert(await d.ev(()=>state.story.lotInstructions))
  assert.deepEqual(await read(),[true,true,false,false,heat+1])
  await d.visit('auctionPodium')
  await d.pick('Call the clerk')
  await d.still()
  await reload()
  assert.deepEqual(await read(),[true,true,true,false,heat+1])
  await d.visit('auctionPodium')
  await d.wait(()=>modal.open)
  assert(await d.ev(()=>pane.innerText.includes('hole in your page')))
  await d.pick('Step forward')
  await d.pick('Step back from')
  await d.still()
  assert.deepEqual(await read(),[true,true,true,false,heat+1])
  pass('Leave before assembly, save called party, Swanson remembers and bids remain optional')
},'frontier.html?m01=1')
