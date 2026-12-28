'use strict'
// Check the freight stop without introducing a companion before his quest.
const {boot}=require('./checks.cjs'),{entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {site,read,resume}=await studio(ctx)
  await site('bh-gate','hills')
  const saved=await read()
  const io=await resume(saved)
  ctx.assert.equal((await io.read()).id,'bh-gate')
  ctx.assert.equal((await read()).road.known.hills,true)
  ctx.assert.ok(await io.f.evaluate(()=>{
    const objects=mapperSession.map.objects
    return !window.SERVANTS_TALKING_HEADS?.['bh-latch'] &&
      !objects.some(o=>o.id==='bh-latch'||o.landmark==='Latch') &&
      objects.some(o=>o.id==='bh-cart'&&!o.action) &&
      objects.some(o=>o.id==='bh-crate'&&o.action?.regional==='freight')
  }))
  await io.click('part-bh-crate')
  await ctx.p.locator('#road').waitFor({state:'visible',timeout:10000})
  ctx.pass('Broken Hills reload and caravan access without the scout')
},entry+'&f05=1')
