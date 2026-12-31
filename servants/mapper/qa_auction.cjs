'use strict'
// A matrix fixture. Set the district inputs only, then travel through the
// live lectern, read the actual ruling and use the field controls. Separate
// qa_north.cjs starts without staged input or developer hooks.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs'),{controls}=require('./field_driver.cjs')
const rules={
  reformist:[{},'Reformist Bid'],charter:[{patronCharterFound:true},'Estate Charter'],
  citizenExam:[{citizenshipPassed:true},'Exam Hash'],mainframe:[{vault8ComputerHacked:true},'query the Vault'],
  scandal:[{murderOutcome:'exposed'},'murder evidence'],ncr:[{rookBriefed:true},'NCR Bid'],
  forged:[{stampLifted:true},'Forged Manumission'],gate:[{conduitOpened:true},'Vault the rear'],
  bell:[{bellRelayReported:true},'Trip the Council'],chiefServant:[{chiefServant:true},'appointment as Chief'],
  outlaw:[{},'Flee Vault'],indentured:[{},'Yield to']
}
const origins=['voluntary','raided','slaver','outsideBorn','expelled','dontRemember']
const replies=['key on the table','packed the tents down','bought my contract','hand-me-down sleeves','held the door','cloth tumbling in a wash tub']
boot(async({engine,p,snap,assert,pass,file})=>{
  let d=await district(p)
  await d.pick(/^Take /);await d.still()
  const current=()=>p.evaluate(()=>frontierTrial.repo.unpack(JSON.stringify(frontierTrial.record())))
  const gallery=process.env.GATE_GALLERY==='1'
  const room=gallery?'vcCouncil':'vcCouncilChamber'
  const podium=gallery?'auctionPodium':'auctionLectern'
  const base=await current(),coverage=[]
  const list=process.argv.slice(3)
  for(const id of list.length?list:Object.keys(rules)){
    const [flags,answer]=rules[id]
    const i=Object.keys(rules).indexOf(id)%6
    console.log('ruling',id)
    if(coverage.length)await p.evaluate(s=>frontierTrial.resume(s),base)
    d=await district(p)
    const choose=Object.keys(rules).indexOf(id)<6
    await d.ev(({id,flags,origin,room})=>{
      Object.assign(state.story,{day:3,day3Summoned:true,downtownCleared:true,origin,...flags})
      state.clockMin=4000
      if(id==='outlaw')Object.assign(getNpcCombatant('auctionClerk','vcCouncilChamber'),{hp:0,dead:true})
      if(id==='bell')state.profile.intelligence=2
      if(id==='indentured')state.bag.shovel=1
      window.travelToZone(room,room==='vcCouncil'?SERVANTS_ZONES.vcCouncil.galleryArrival:[940,530])
    },{id,flags,room,origin:choose?'unverified':origins[i]})
    await d.wait(room=>window.ACTIVE_ZONE_ID===room&&!player.moving,room)
    if(gallery){
      assert(await d.ev(()=>!state.story.plazaCalled&&!modal.open))
      await d.visit(podium)
      await d.pick('Call the clerk')
      await d.still()
      assert(await d.ev(()=>state.story.plazaCalled&&ACTIVE_ZONE_ID==='vcCouncil'&&!state.story.act1Outcome))
    }
    const before=await current()
    await d.visit(podium)
    if(id!=='outlaw')await d.pick('Step forward')
    assert(await d.ev(()=>pane.querySelectorAll(".th-stage").length===1&&!!pane.querySelector(".th-npc")&&!pane.querySelector(".talkrow,#speaker,.cap")))
    if(id==='chiefServant'){
      const body=await d.f.locator('.choices').innerText()
      assert(!/Bell Blackout|Reformist Bid|NCR Bid/.test(body))
    }
    const minute=await d.ev(()=>state.clockMin)
    await d.pick(answer)
    if(choose)await d.pick(replies[i])
    // No travel command, summary page or confirmation between the verdict
    // (or the player's one origin reply) and a controllable field.
    await p.waitForFunction(()=>frontierTrial.field&&frontierTrial.free())
    let io=await controls(p,engine,snap)
    await io.idle()
    assert(!await d.ev(()=>modal.open||state.story.plazaCalled))
    assert.equal((await io.read()).minute,minute)
    if(id==='indentured'){
      const pen=await current()
      assert.equal(pen.field.visit.here,'chain')
      assert.equal(pen.road.filed,undefined)
      assert.equal(pen.field.visit.tokens.chain,1)
      assert(!pen.field.visit.tokens.cylinder)
      await p.evaluate(async()=>{
        frontierTrial.write('one')
        await frontierTrial.resume(frontierTrial.repo.read('one').record)
      })
      d=await district(p)
      io=await controls(p,engine,snap)
      await io.idle()
      const cart=await current()
      assert.equal(cart.road.filed,undefined)
      assert.equal(cart.field.visit.tokens.chain,1)
      assert.equal(cart.state.clockMin,minute)
      await snap('cart')
      await io.click('way-east');await io.idle()
      assert.equal((await io.read()).id,'chain')
      await io.use('part-wheel')
      await io.pick('Chock the axle')
      await io.pick('Look up')
      await io.pick('Follow the arrow')
      await io.exit('east','scales')
      assert(!(await io.read()).bag.shovel)
    }
    const r=await current(),v=r.field.visit,s=r.state
    assert.equal(v.here,'scales')
    assert.equal(r.road.events.crossed,true)
    assert.equal(r.road.base,id==='scandal'?55:60)
    assert.equal(r.road.filed,s.clockMin)
    assert.equal(s.story.act1Outcome,id)
    assert.equal(await d.ev(()=>frontierExit.standing()),
      ['outlaw','gate','bell','indentured'].includes(id)?'Wanted':'Marked Dead')
    assert.equal(s.story.origin,origins[i])
    assert.equal(v.tokens.cylinder,1)
    assert.equal(v.tokens['pass-'+id.toLowerCase()],1)
    assert.equal(s.caps-before.state.caps,id==='ncr'?18:0)
    assert.equal(s.xpEarned-before.state.xpEarned,id==='indentured'?60:250)
    if(id==='outlaw')assert(r.road.events.blood&&r.road.events.wanted)
    if(id==='gate')assert(s.bag.tunnelMap&&r.road.events.bounty===500)
    if(id==='indentured')assert(r.road.events['aid-city']&&v.journal['work-detail'].state==='done'&&!v.tokens.chain)
    coverage.push({id,origin:s.story.origin,sponsor:r.road.events.sponsor,pursuit:r.road.events.tail,deadline:r.road.deadline})
    if(id==='reformist')await snap('scale')
    if(id==='bell'||id==='charter'){
      await io.use('fitch')
      if(id==='bell'){
        await io.pick('Come back then')
        await io.pick('Get clear')
        const tipped=await current()
        assert.equal(tipped.road.events.fitch,'tip')
        assert.equal(tipped.field.visit.tokens.carbon,1)
        assert(tipped.field.visit.flags['fitch-spill'])
        const old=structuredClone(tipped)
        delete old.field.visit.tokens.carbon
        delete old.field.visit.flags['fitch-spill']
        const fixed=await p.evaluate(r=>frontierTrial.repo.unpack(JSON.stringify(r)),old)
        assert.deepEqual(fixed,tipped,'restore a missing carbon and spilled drink without issuing XP')
      }else{
        await io.pick('Draw on him')
        await io.wait(()=>inBattle())
        await snap('rifles')
        const fighters=await d.ev(()=>Object.values(state.npcCombat).filter(t=>t.zoneId===ACTIVE_ZONE_ID&&t.hostile).map(t=>t.id))
        assert(fighters.includes('fitch')&&fighters.includes('scale-west')&&fighters.includes('scale-east'))
      }
    }
    if(id==='mainframe'){
      await io.use('part-gallery')
      await io.pick('Keep low')
      await io.pick('Step onto')
      await io.idle()
      await io.press('F2')
      await p.locator('#returnCity').click()
      await p.waitForFunction(()=>frontierTrial?.free()&&!frontierTrial.field)
      const returned=await current()
      assert.equal(returned.city.zoneId,'outerCourtyard')
      assert.equal(returned.road.events.fitch,'run')
      assert.equal(returned.road.filed,r.road.filed)
      assert.equal(returned.field.visit.tokens.cylinder,1)
      await snap('return')
      await p.evaluate(r=>frontierTrial.resume(r),returned)
      assert.equal(await p.evaluate(()=>frontierTrial.offer()),false)
      const again=await current()
      assert.equal(again.location,'city')
      assert.equal(again.road.filed,r.road.filed)
      assert.equal(again.field.visit.tokens.cylinder,1)
    }
    if(!['bell','charter','mainframe'].includes(id)){
      const at=(await io.read()).at
      await io.use('part-gallery')
      await io.pick('Stay on this side')
      await io.idle()
      assert.notDeepEqual((await io.read()).at,at)
      assert.equal((await current()).road.filed,r.road.filed)
    }
    pass('Ruling · '+id,coverage.at(-1))
  }
  require('node:fs').writeFileSync(file('outcomes.json'),JSON.stringify(coverage,null,2))
},'frontier.html?dev=1'+(process.env.GATE_M01_TEST==='1'?'&m01=1':process.env.GATE_F06_TEST==='1'?'&f06=1':''))
