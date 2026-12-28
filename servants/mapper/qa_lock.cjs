'use strict'
// Staged industrial workday. Every decision below is made at the actual
// control or desk. Follow the crew out, then return and look for ghosts.
const {boot}=require('./checks.cjs'),{entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {assert,pass,snap}=ctx
  const {site,read,resume}=await studio(ctx)
  let io=await site('harp','gecko')
  async function act(id,...choices){
    await io.use(id)
    for(const c of choices)await io.pick(c)
    await io.idle()
  }
  await io.inside('harp')
  await act('g-darius','get a chair','Sign.','Leave')
  await io.exit('shift-gate','return')
  await io.exit('drain','sector')
  await act('part-remote','Take the watch','Leave')
  await act('part-glass','Wipe','Leave')
  const ids=['g-mina','g-lip','g-vic']
  const positions=()=>io.f.evaluate(ids=>ids.map(id=>{
    const t=getNpcCombatant(id)
    return [t.cell.col,t.cell.row]
  }),ids)
  const shut=await positions()
  await act('part-wheel','Wheel it open','Leave')
  const muster=async index=>{
    try{
      await io.wait(i=>mapperSession.map.actors.every(a=>{
        const t=getNpcCombatant(a.id),p=a.shifts[i].cell
        return !t.movingPose&&t.cell.col===p[0]&&t.cell.row===p[1]
      }),index,24500)
    }finally{console.log(index,await positions())}
  }
  await muster(0)
  const open=await positions()
  assert.equal(new Set(open.map(String)).size,3)
  assert(open.every((p,i)=>p[1]>shut[i][1]))
  await snap('free')
  const middle=await read()
  assert.deepEqual(Object.values(middle.field.visit.regions.sector.doors),[{open:true,locked:false}])
  pass('Pressure release changes the walkable lock. Three distinct occupied muster positions.')
  const confirm=async sell=>{
    await act('part-call',sell?'Hand over the leases':'Take the road','Leave')
    await muster(1)
    await snap(sell?'pickup':'escape')
    await io.exit('wet','return')
    await io.exit('drain','sector')
    await io.idle()
    const save=await read()
    assert.equal(save.field.visit.flags['g-leased'],sell?'sold':'free')
    assert.equal(save.state.caps-middle.state.caps,sell?600:0)
    assert.equal(save.state.story.gecko_leased_saved,!sell)
    assert.equal(!!save.state.story.brokerWrit,sell)
    assert.equal(save.field.visit.tokens.writ||0,sell?1:0)
    if(sell){
      // A pre-fix game already paid the driver but omitted the credential.
      const old=structuredClone(save)
      delete old.state.story.brokerWrit
      delete old.field.visit.tokens.writ
      const fixed=await ctx.p.evaluate(r=>frontierTrial.repo.unpack(JSON.stringify(r)),old)
      assert.deepEqual(fixed,save)
      pass('Prior Gecko sale restores one Writ without replaying the transaction')
    }
    io=await resume(save)
    const check=await io.f.evaluate(()=>[getZoneHumanCombatants().map(t=>t.id),
      [...document.querySelectorAll('[data-zone-prop]')].map(b=>b.dataset.zoneProp)])
    for(const list of check)assert(!list.some(k=>ids.includes(k)))
    await io.use('part-call')
    assert.deepEqual((await io.read()).options,['1Leave.'])
    await io.pick('Leave')
    pass('Departure persists on the outward and return crossings without duplicate people or payment',sell)
  }
  await confirm(false)
  io=await resume(middle)
  await confirm(true)
},entry)
