'use strict'
// No editor override, forced draw, replacement deck or test hook in shipping code.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const seed=Number(process.argv[3]||227404)
boot(async({p,assert,pass,snap,file})=>{
  const d=await district(p,snap)
  await d.pick(/^Take /); await d.still()
  const key=k=>p.keyboard.press(k),click=s=>p.locator(s).first().click()
  await key('F2')
  await d.frames(3)
  pass('Start',await d.ev(()=>[ACTIVE_ZONE_ID,state.clockMin,state.hp,state.caps,state.bag]))
  pass('Road access',await p.locator('#notice').innerText())
  assert(!(await p.locator('#road').isVisible()))
  await snap('fresh')
  // Exercise the real travel UI after an Act I outcome, independent of auction dice.
  await d.ev(()=>{state.story.act1Outcome='scandal';state.caps=77})
  await p.evaluate(seed=>{const a=frontierTrial;a.testWire();a.active.road.seed=seed},seed)
  const read=()=>p.evaluate(()=>frontierTrial.record().road)
  pass('Charter',await p.evaluate(()=>[frontierTrial.root.encounters.length,frontierTrial.active.road.known]))
  await key('F2')
  await click('#survey [data-post="gecko"] text')
  await click('#go')
  await click('#coverMiles')
  await p.waitForFunction(()=>!frontierTrial.active.road.trip||frontierTrial.active.road.trip.calls.some(c=>c.state==='warned')||frontierTrial.active.road.trip.done===frontierTrial.active.road.trip.minutes,null,{timeout:45000})
  let r=await read()
  pass('Trip',[seed,r.trip,r.at])
  await snap('road-'+seed)
  if(r.trip?.calls.some(c=>c.state==='warned')){
    await key('F6')
    if(await p.locator('#passStop').isVisible()){
      await click('#passStop')
      await d.frames(4)
      pass('Skirted',(await read()).events)
    }
  }
},'frontier.html?dev=1&m01=1')
