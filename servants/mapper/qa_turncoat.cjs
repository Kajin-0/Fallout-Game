'use strict'
// Den QA only. Import the yard checkpoint. Stage an active runner with
// the ordinary hiring function. The sale and response use real buttons.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
boot(async ctx=>{
  const {p,pass,assert}=ctx,n=north(ctx)
  await p.locator('#starting').waitFor({state:'hidden',timeout:65000})
  await n.key('F7')
  await p.locator('#source').setInputFiles(process.argv[3])
  await p.locator('#saves').waitFor({state:'hidden',timeout:30000})
  await p.locator('#starting').waitFor({state:'hidden',timeout:65000})
  const io=await n.field()
  await io.idle()
  assert.equal((await io.read()).id,'cages')
  if(await io.f.evaluate(()=>!!state.companion)){
    await io.f.locator('#log').click()
    await io.pick('Make camp')
    await io.pick('Walk with')
    await io.idle()
  }
  assert(await io.f.evaluate(()=>!!recruitCompanion2274('bex')))
  await io.use('part-cask')
  await io.pick('Leave the yard under fire')
  await io.pick('Walk away')
  await io.idle()
  await io.use('part-note')
  const cp=await io.f.evaluate(()=>{
    const {x,y,hp,weapons}=state.companion
    return {x,y,hp,rounds:weapons.pistol.rounds}
  })
  await io.pick('Hand the drivers')
  const other=await io.f.evaluate(()=>{
    const {x,y,hp,rounds,hostile}=getNpcCombatant('yard-runner')
    return {x,y,hp,rounds,hostile,cp:!!state.companion,sold:state.story.trixBetrayed}
  })
  assert.deepEqual(other,{...cp,hostile:true,cp:false,sold:true})
  await n.show('crew-sold')
  pass('The same Trix, same position, HP and loaded rounds, now hostile. No second follower.',other)
},entry,true)
