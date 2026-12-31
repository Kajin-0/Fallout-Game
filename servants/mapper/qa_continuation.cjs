'use strict'
// Installed M01 fixture. Prepare a day-one legacy chamber and interrupt a
// real field launch once, after the arrival hooks have run. All inventory,
// XP, docket and clock assertions use the campaign's own slot decoder.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,assert,pass})=>{
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  const current=()=>p.evaluate(()=>frontierTrial.repo.unpack(JSON.stringify(frontierTrial.record())))
  const arrived=()=>p.waitForFunction(()=>frontierTrial.field?.visit.here==='scales'&&frontierTrial.free())
  const restore=async slot=>p.evaluate(k=>frontierTrial.resume(frontierTrial.repo.read(k).record),slot)
  await d.ev(()=>{
    Object.assign(state.story,{day:1,downtownCleared:true,rookBriefed:true,origin:'raided',joraFreed:true})
    state.bag.raidLedger=1
    recruitCompanion2274('bex')
    travelToZone('vcCouncilChamber',[940,530],true)
  })
  await d.still()
  const start=await p.evaluate(()=>frontierTrial.write('one'))
  assert.equal(start.state.companion.id,'bex')
  await restore('one')
  d=await district(p)
  await d.visit('auctionLectern')
  await d.pick('Step forward')
  const at=await d.ev(()=>state.clockMin)
  await p.evaluate(()=>{
    const a=frontierTrial.live,launch=a.launch
    a.launch=async(...args)=>{
      await launch(...args)
      throw Error('Simulated interrupted attachment')
    }
  })
  await d.pick('NCR Bid')
  await p.waitForFunction(()=>!frontierTrial.busy&&frontierTrial.live.modal&&!frontierTrial.field)
  d=await district(p)
  assert(await d.ev(()=>pane.textContent.includes('Crossing interrupted')))
  const kept=await p.evaluate(()=>frontierTrial.repo.read('auto').record)
  assert.equal(kept.state.story.act1Outcome,'ncr')
  assert.equal(kept.state.xpEarned,start.state.xpEarned+250)
  assert.equal(kept.state.caps,start.state.caps)
  assert.equal(kept.road.filed,undefined)
  await d.pick('Try again')
  await arrived()
  const check=r=>{
    assert.equal(r.road.filed,at)
    assert.equal(r.state.clockMin,at)
    assert.equal(r.state.story.day,1)
    assert.equal(r.state.story.origin,'raided')
    assert.equal(r.state.story.act1Outcome,'ncr')
    assert.equal(r.state.xpEarned,kept.state.xpEarned)
    assert.equal(r.state.caps,start.state.caps+18)
    assert.equal(r.state.bag.raidLedger,1)
    assert.equal(r.state.companion.id,'bex')
    assert(r.state.story.joraFreed&&r.state.story.rookBriefed)
    assert.equal(r.field.visit.tokens.cylinder,1)
    assert.equal(r.field.visit.tokens['pass-ncr'],1)
    assert(!r.road.events.fitch)
  }
  check(await current())
  await p.evaluate(()=>frontierTrial.write('two'))
  await restore('two')
  await arrived()
  check(await current())
  pass('Early legacy hearing, failed launch, retry, witness, party and post-verdict save',at)
  // Imported v21 district with an old ruling but no road or origin.
  await p.evaluate(async r=>{
    const raw={v:21,...r.city,state:r.state}
    raw.state.story.origin='unverified'
    await frontierTrial.resume(frontierTrial.convert(JSON.stringify(raw)))
  },kept)
  d=await district(p)
  await d.pick('Let her keep working')
  await arrived()
  const quiet=await current()
  assert.equal(quiet.state.story.origin,'unverified')
  assert(quiet.state.story.declinedLaundryQuestion)
  assert.equal(quiet.state.xpEarned,kept.state.xpEarned)
  assert.equal(quiet.road.filed,at)
  assert.equal(quiet.state.caps,start.state.caps+18)
  pass('Unfiled district import, silence without an invented origin')
},'frontier.html?dev=1&m01=1')
