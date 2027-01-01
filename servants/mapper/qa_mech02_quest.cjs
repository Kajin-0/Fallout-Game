'use strict'
const {boot}=require('./checks.cjs')
const {controls}=require('./field_driver.cjs')
boot(async({p,engine,snap,assert,pass})=>{
  let io=await controls(p,engine,snap)
  async function read(){
    const s=await io.read()
    return {caps:s.cash,xp:s.xp,journal:s.jobs.toll,stub:s.keys.stub||0,
      seen:!!s.flags['toll-call'],paid:!!s.flags['paid-up'],standing:s.standing.families||0}
  }
  async function returnTrip(){
    const old=await read()
    await io.exit('square','square');await io.exit('yard','yard')
    await io.idle();await io.quick()
    await p.reload()
    io=await controls(p,engine,snap);await io.idle()
    assert.deepEqual(await read(),old)
  }
  const first=await read()
  const approach=async()=>io.use('dw-tithe')
  await approach();await io.pick('What if I refuse');await io.pick('Mark me delinquent')
  await io.idle();assert.deepEqual(await read(),first)
  await returnTrip();pass('Refusal kept money, no receipt, no early quest',first)
  await approach();await io.pick('Pay the four');await io.pick('Goodbye')
  await io.idle()
  const paid=await read()
  assert.equal(paid.caps,first.caps-4);assert.equal(paid.stub,1)
  assert.equal(paid.journal.state,'open');assert(!paid.seen)
  await returnTrip()
  await approach()
  assert(!/Keep it|Pay the four/.test((await io.read()).options.join(' ')))
  await io.pick('Goodbye');await io.idle()
  await io.use('dw-brass');await io.pick('Show him the receipt');await io.pick('Goodbye')
  await io.idle();await approach();await io.pick('Keep it');await io.pick('Goodbye')
  await io.idle()
  const done=await read()
  assert.deepEqual([done.caps,done.stub,done.journal.ending,done.journal.state,done.xp,
    done.standing,done.seen,done.paid],[first.caps-4,0,'gift','done',first.xp+28,first.standing+1,true,true])
  await returnTrip();await approach()
  assert(!/Keep it|Pay the four/.test((await io.read()).options.join(' ')))
  await io.pick('Goodbye');await io.idle();assert.deepEqual(await read(),done)
  pass('Paid once, one receipt, existing callback, irreversible outcome and one reward across exits and reloads',done)
},'game.html')
