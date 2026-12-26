'use strict'
// Start on the west bank once. After the tagged arrival, change the
// crossing at the barn and return through the game's actual warm cache.
const {boot}=require('./checks.cjs')
const {entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {assert,snap,pass}=ctx
  const {site,read,resume}=await studio(ctx)
  let io=await site('creek','modoc')
  const banks=()=>io.f.evaluate(async()=>{
    const W=await import('./mapper/world.mjs')
    const s=mapperSession.zone.mapper.scene
    const feet=[],deck=[]
    for(const cell of s.cells){
      const [u,v]=W.unproject(s.map,cell)
      if(u>2.25&&u<4.75&&v>10.6&&v<14.4)(v<12?feet:deck).push([cell.col,cell.row])
    }
    return {feet,deck,phase:s.map.phaseKey,water:s.map.terrain['3,13']}
  })
  const full=await banks()
  assert.equal(full.feet.length,4)
  assert.equal(full.deck.length,12)
  await io.walk(...full.deck[5])
  await snap('freight')
  await io.exit('seed','barn')
  await io.use('part-slate')
  for(const cue of ['Take the four','Move the children','Strip the planks','Ring the night','Hold the porch','Leave'])
    await io.pick(cue)
  await io.idle()
  const lifted=(await io.read()).flags['m-lifted']
  assert(lifted)
  await io.exit('creek','creek')
  const light=await banks()
  assert.deepEqual(light,{feet:full.feet,deck:[],phase:'m-lifted',water:'green'})
  await io.walk(...light.feet[2])
  await snap('footboard')
  const saved=await read()
  const rejected=structuredClone(saved)
  rejected.field.at.cell=full.deck[5]
  assert(await ctx.p.evaluate(save=>{
    try{frontierTrial.repo.unpack(JSON.stringify(save));return false}
    catch(e){return /solid ground/.test(e.message)}
  },rejected))
  pass('Deck removed after the night bell, old position refused on load',light)
  io=await resume(saved)
  assert.deepEqual(await banks(),light)
  assert.deepEqual((await io.read()).at,light.feet[2])
  await io.exit('patrol','patrol')
  await io.exit('ford','creek')
  await io.exit('seed','barn')
  await snap('returned')
  pass('Save on the tie, restart, eastern bank, then back west to the barn')
},entry,true)
