'use strict'
// Let a real pressure loss finish. Load a player export from the instant
// after the light table. No time multiplier or state edits.
const {north,entry}=require('./north_driver.cjs')
const {boot}=require('./checks.cjs')
boot(async ctx=>{
  const {assert,pass,p}=ctx,n=north(ctx)
  await p.locator('#starting').waitFor({state:'hidden',timeout:65000})
  await n.key('F7');await p.locator('#source').setInputFiles(process.argv[3])
  await p.locator('#saves').waitFor({state:'hidden',timeout:30000})
  await p.locator('#starting').waitFor({state:'hidden',timeout:65000})
  let io=await n.field()
  await io.idle()
  await io.exit('to-roll','roll')
  await io.use('part-reader')
  await io.pick('Test the interlocks')
  const a=(await io.read()).flags.air
  await io.pick('Set the first');await io.pick('Master drive');await io.pick('Link the towns')
  await n.show('two-pulls')
  assert.equal((await io.read()).flags.air,a)
  await io.pick('Turn both');await io.pick('Leave')
  await io.idle()
  const start=await n.quick('leak')
  const f=start.field.visit.flags
  assert(start.field.visit.tokens.folio&&f.purging&&f.air>0)
  await n.show('letters')
  io=await n.restart()
  const before=await n.quick('pressure')
  const initial=before.field.visit.flags.air
  assert(initial<=f.air&&initial>=f.air-1000,'Restart meter '+initial+' vs '+f.air)
  const when=Date.now()
  await io.wait(()=>mapperSession.visit.flags.air<=1200,undefined,230000)
  await n.show('last-air')
  await io.wait(()=>mapperSession.visit.here==='waybill'&&!mapperSession.busy,undefined,31000)
  const elapsed=Date.now()-when
  await io.idle()
  await n.show('rescue')
  const end=await n.quick('outside')
  const {tokens:k,flags:q}=end.field.visit
  assert(q.ejected&&!q.purging&&!k.folio&&!k.tracing&&k.notice&&k.case)
  assert.equal(q.air,0)
  assert.equal(end.state.hp,Math.max(1,before.state.hp-12))
  assert(Math.abs(elapsed-initial*10)<4800,'Elapsed '+elapsed+' ms for '+initial)
  await io.use('part-hook')
  await io.pick('Take the counterfoil');await io.idle()
  await io.exit('to-snow-road','snow-road')
  const result=await n.quick('still-alive')
  assert(result.field.visit.tokens.counterfoil&&!result.state.story.v26_halvorsen_page)
  pass('Air pauses, runs down after a process restart, one rescue sled, loose evidence lost, counterfoil kept',
    {initial,elapsed,at:result.state.clockMin,partner:result.state.companion?.waitingZone})
},entry,true)
