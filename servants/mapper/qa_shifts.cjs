'use strict'
// Stage the clock at an arrival, then use the actual journal, movement,
// live clock and return trip. No resident positions are assigned here.
const {boot}=require('./checks.cjs')
const {entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {site,read,resume}=await studio(ctx)
  const {assert,pass}=ctx
  let io=await site('yard','wells',{minute:4320+11*60+12})
  const waitFor=(id,x,y)=>io.wait(([id,x,y])=>{
    const t=getNpcCombatant(id)
    return !t.movingPose&&t.cell?.col===x&&t.cell.row===y
  },[id,x,y],20000)
  const status=id=>io.f.evaluate(id=>{
    const t=getNpcCombatant(id)
    return [t.cell.col,t.cell.row,!!t.resting,!!t.dead]
  },id)
  async function rest(n){
    await io.press('l');await io.pick('Rest here')
    await io.pick(n+' hour');await io.idle()
  }
  async function counter(open){
    await io.use('dw-latch')
    assert.equal((await io.read()).options.some(q=>q.includes('stock')),open)
    if(!open)assert.match(await io.f.locator('dialog[open]').innerText(),/14:00/)
    await io.shot(open?'04-open':'03-meal')
    await io.pick('Goodbye')
  }
  await waitFor('dw-grease',10,18)
  await io.room('bay',11,22)
  await io.shot('01-monitor')
  await rest('One')
  await io.wait(()=>getNpcCombatant('dw-grease').movingPose)
  await io.shot('02-going-to-market')
  await waitFor('dw-grease',20,14)
  pass('Observed departure, live walk and arrival from bay to shop')
  await io.room('store',19,13)
  await rest('One')
  await waitFor('dw-latch',22,12)
  await counter(false)
  await rest('One')
  await waitFor('dw-latch',18,11)
  await counter(true);await io.idle()
  pass('Regular counter closes and reopens on time through journal rest')
  await io.exit('square','square')
  await rest('Eight');await rest('One')
  await io.exit('yard','yard')
  assert.deepEqual(await status('dw-grease'),[9,17,true,false])
  await io.room('bay',11,22)
  const save=await read()
  io=await resume(save)
  assert.deepEqual(await status('dw-grease'),[9,17,true,false])
  const resting=await io.f.evaluate(()=>{
    const a=getNpcCombatant('dw-grease')
    return [!window.unseenActor(a),!!humanFrames[a.skin]['body/Supine'],mapperSession.zone.mapper.roomAt(a)]
  })
  assert.deepEqual(resting,[true,true,'bay'])
  await io.shot('05-night')
  const check=await io.read()
  assert.deepEqual(check.errors,[])
  await io.click('dw-grease')
  await io.wait(()=>!getNpcCombatant('dw-grease').resting)
  await io.idle()
  await io.frames(4)
  await io.shot('06-wake')
  pass('Across-map night shift, body pose, resume and wake on contact',check.minute)
},entry)
