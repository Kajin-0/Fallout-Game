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
  ctx.assert.ok(await io.f.evaluate(f06=>{
    const objects=mapperSession.map.objects
    // F06 adds a bell wire on the same solid cart. Its only use is Traps.
    const cart=objects.find(o=>o.id==='bh-cart')
    const scout=window.SERVANTS_TALKING_HEADS?.['bh-latch']
    return (!scout||scout.version==='r08-scripted') &&
      !document.querySelector('[data-th-id="bh-latch"]') &&
      !mapperSession.root.dialogues['bh-latch'] &&
      !objects.some(o=>o.id==='bh-latch'||o.landmark==='Latch') &&
      cart?.proto==='cart' && cart.channels?.shot &&
      (f06?cart.action?.skill==='traps' && cart.action.dialogue==='job-bh-gate-bh-cart':!cart.action) &&
      objects.some(o=>o.id==='bh-crate'&&o.action?.regional==='freight')
  },process.env.GATE_M01_TEST==='1'||process.env.GATE_F06_TEST==='1'))
  await io.click('part-bh-crate')
  await ctx.p.locator('#road').waitFor({state:'visible',timeout:10000})
  ctx.pass('Broken Hills reload and caravan access without the scout')
},entry+(process.env.GATE_M01_TEST==='1'?'&m01=1':process.env.GATE_F06_TEST==='1'?'&f06=1':'&f05=1'))
