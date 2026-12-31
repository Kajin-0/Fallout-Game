'use strict'
// Installed M01. Boundary fixtures replace the candidate's starting conditions,
// never the answers, the score, the exam record or the ruling under test.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,pass,assert})=>{
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  await d.ev(()=>{
    state.bag.downtownPass=1
    state.story.origin="unverified"
    state.clockMin=540
    travelToZone('vcCouncil',[9399,4480])
  })
  await d.still()
  const base=await d.ev(()=>structuredClone({
    story:state.story,bag:state.bag,profile:state.profile,xpEarned:state.xpEarned,chems:state.chems
  }))
  const first=/take the Vault City Citizenship Test/
  const answer=re=>d.pick(re)
  const text=()=>d.ev(()=>pane.innerText)
  const close=async()=>{await d.key('Escape');await d.still()}
  const snapshot=()=>d.ev(()=>{
    const s=state.story
    return [s.citizenshipPaper||0,!!s.citizenshipAttempted,!!s.citizenshipPassed,
      state.bag.citizenshipHash||0,!!s.vault8Access,state.xpEarned||0,s.rep?.vaultCity||0,
      !!s.lowIntMercer,!!s.plazaCalled,!!s.day3Summoned,!!s.act1Outcome]
  })
  const talk=async()=>{
    await d.ev(()=>runZoneAction('vcCouncil','proconsulExam'))
    assert(await d.ev(()=>modal.open&&!!pane.querySelector('.th-stage .th-npc')&&!player.moving))
  }
  const start=async(intelligence,perception,luck,science)=>{
    await d.ev(([base,intelligence,perception,luck,science])=>{
      Object.assign(state,base,{rads:0})
      Object.assign(state.profile,{intelligence,perception,luck})
      state.profile.skills.science=science
    },[base,intelligence,perception,luck,science])
    assert.equal(await d.ev(()=>skillVal16('science')),science)
    await talk()
    await answer(first)
  }
  const roundTrip=async(gallery=false)=>{
    const data=await snapshot()
    await d.ev(gallery=>{
      travelToZone('vcDowntown',null,true)
      travelToZone('vcCouncil',gallery?SERVANTS_ZONES.vcCouncil.galleryArrival:[9399,4480],true)
    },gallery)
    await d.still()
    await p.evaluate(()=>frontierTrial.write('one'))
    await p.evaluate(()=>frontierTrial.resume(frontierTrial.repo.read('one').record))
    d=await district(p)
    await d.still()
    assert.deepEqual(await snapshot(),data)
  }
  const initial=await snapshot()
  await talk()
  await answer(/on the test/)
  await close()
  await talk()
  await answer(/Not ready/)
  assert.deepEqual(await snapshot(),initial)
  for(const [rads,jet,pattern] of [[66,false,/66 rem/],[0,true,/chemical dependency/],[120,true,/120 rem and chemical dependency/]]){
    await d.ev(([r,j])=>{state.rads=r;state.chems.addicted=j?{jet:true}:{}},[rads,jet])
    await talk()
    await answer(first)
    assert.match(await text(),pattern)
    await close()
    assert.deepEqual(await snapshot(),initial)
  }
  await d.ev(()=>{state.rads=65;state.chems.addicted={}})
  await talk()
  await answer(first)
  assert.match(await text(),/Bioscan nominal/)
  await close()
  assert.equal((await snapshot())[0],1)
  pass('Consent, 65/66 rem, dependency, combined hold and clean return')
  for(const [stats,part,answerKey] of [
    [[3,9,9,65],0,null],[[4,9,9,65],1,/seal proves/],[[8,9,9,65],1,/First Citizen outranks/],
    [[9,7,9,65],2,/Approve the drawing/],[[9,8,9,49],2,/forgot to sign/],
    [[9,8,8,65],3,/printed tariff/],[[9,9,7,64],3,/Clause 14-B/],
    [[9,9,9,80],3,/printed tariff/]
  ]){
    await start(...stats)
    if(part>=2)await answer(/Sub-Clause III/)
    if(part===3)await answer(/optical watermark/)
    if(part===1)assert.doesNotMatch(await text(),/Sub-Clause III/)
    if(part===2)assert.doesNotMatch(await text(),/optical watermark/)
    if(part===3&&stats[1]===8)assert.doesNotMatch(await text(),/Clause 14-B|gut/)
    if(answerKey)await answer(answerKey)
    const result=await snapshot()
    assert.deepEqual(result,[0,true,false,0,false,initial[5]+(part?0:25),initial[6],!part,false,false,false])
    await close()
    await talk()
    assert.match(await text(),/No second sitting/)
    await close()
    assert.deepEqual(await snapshot(),result)
  }
  await roundTrip()
  pass('Eight failures including wrong choice with qualifying stats, no retries, no call')
  for(const stats of [[9,8,9,50],[9,9,7,65],[9,9,8,0]]){
    await start(...stats)
    await answer(/Sub-Clause III/)
    if(stats[1]===8){
      await close()
      await roundTrip()
      await talk()
      await answer(/Resume/)
      assert.match(await text(),/Part II/)
    }
    await answer(/optical watermark/)
    await answer(stats[1]===8?/my gut/:/Clause 14-B/)
    assert.match(await text(),/100% PASSED/)
    await answer(/Take Proconsul/)
    const result=await snapshot()
    assert.deepEqual(result,[0,true,true,1,true,initial[5]+150,initial[6]+2,false,false,false,false])
    await talk()
    await answer(/Keep my copy/)
    assert.deepEqual(await snapshot(),result)
  }
  await roundTrip(true)
  await d.visit('auctionPodium')
  await answer(/Call the clerk/)
  await d.still()
  await d.visit('auctionPodium')
  await answer(/Step forward/)
  await answer(/Exam Hash/)
  await answer(/key on the table/)
  await p.waitForFunction(()=>frontierTrial.field?.visit.here==='scales'&&frontierTrial.free())
  assert.equal(await d.ev(()=>state.story.act1Outcome),'citizenExam')
  pass('PE8 Science50 LK9, PE9 Science65 or LK8, save and resume, earned proof at live podium')
},'frontier.html?dev=1&m01=1')
