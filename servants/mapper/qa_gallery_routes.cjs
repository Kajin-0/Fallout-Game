'use strict'
// Private installed-game fixtures. Leave the same disputed case open
// through witness questions and through the optional use of the grate.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
boot(async({p,pass,assert})=>{
  const d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  await d.ev(()=>{
    Object.assign(state.story,{downtownCleared:true,day:3})
    state.clockMin=2*1440+17*60
    travelToZone('vcDowntown',null,true)
    openPipBoy21('rest')
    pane.querySelector('[data-rest="1"]').click()
  })
  await d.pick('Report immediately')
  await d.wait(()=>ACTIVE_ZONE_ID==='vcCouncil'&&!modal.open)
  assert(await d.ev(()=>state.story.day3Summoned&&!state.story.act1Outcome&&!state.story.plazaCalled))
  await d.visit('auctionPodium')
  await d.pick('Call the clerk')
  await d.still()
  const check=async(target,choice,heat)=>{
    const before=await d.ev(({target})=>{
      const z=SERVANTS_ZONES.vcCouncil
      const item=z.zoneProps[target]
      state.story.origin='raided'
      state.story.conduitOpened=target==='chamberHatch'
      state.story.bellRelayReported=target==='chamberRelay'
      travelToZone('vcCouncil',item.anchor,true)
      return state.story.heat||0
    },{target})
    await d.frames(12)
    await d.visit(target)
    await d.pick(choice)
    await d.wait(()=>window.mapperSession?.visit?.here==='scales'&&!modal.open&&mapperSession.api.free())
    assert.deepEqual(await d.ev(()=>[state.story.act1Outcome,state.story.heat,!!state.story.plazaCalled,mapperSession.visit.tokens.cylinder]),
      [target==='chamberHatch'?'gate':'bell',before+heat,false,1])
    pass(target+' retains its own action and cost',heat)
  }
  await d.ev(()=>{
    state.story.patronCharterFound=true
    for(let i=0;i<3200;i++)advance(.05)
  })
  await d.visit('councilorMarsh')
  await d.pick('about my papers')
  await d.pick('counter-sign')
  await d.pick('Take Councilor Marsh')
  assert(await d.ev(()=>state.story.marshVault8Writ&&!state.story.act1Outcome))
  pass('The bell admits the player without auctioning them. The writ remains available on the floor.')
  await d.key('F6')
  await p.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('.quick')))
  if(process.env.GATE_RELAY==='1')await check('chamberRelay','Throw the main breaker',6)
  else await check('chamberHatch','Drop down the Escape Hatch',4)
},'frontier.html?m01=1')
