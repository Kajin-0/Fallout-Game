'use strict'
// Controlled starting towns with enough fare. Every departure is a
// pointer click on the actual load, never a call to the booking API.
const {studio,entry}=require('./settlement_driver.cjs')
const compass=require('./survey_driver.cjs')
const {boot}=require('./checks.cjs')
boot(async ctx=>{
  const {site,read}=await studio(ctx)
  const d=compass(ctx),{pass,assert}=ctx
  for(const [area,town,load,to] of [
    ['scales','city','shelter','gecko'],['meter','gecko','west-shed','city'],
    ['supper','modoc','stall','city'],['platform','redding','truck','modoc'],
    ['yard','wells','trolley','city'],['bh-gate','hills','bh-crate','city']
  ]){
    const g=await site(area,town,{caps:80,events:{fitch:'talk'}})
    const before=await read()
    await g.shot(area+'-cart')
    await g.click('part-'+load)
    await d.show('#road')
    await d.click(d.post(to))
    const mode='[data-mode="freight"]'
    assert.equal(await d.el(mode).getAttribute('aria-pressed'),'true')
    const price=Number((await d.el(mode+' span').textContent()).slice(1))
    assert(price>0&&price<80)
    await d.click('[data-mode="foot"]')
    assert.equal(await d.el(mode).getAttribute('aria-pressed'),'false')
    await d.click(mode)
    await g.shot(area+'-fare')
    assert.equal((await read()).state.caps,before.state.caps)
    await d.click('#go')
    assert.equal(await d.until(),'land')
    const arrived=await read()
    assert.equal(arrived.road.at,to)
    assert(!arrived.road.trip)
    assert.equal(arrived.state.caps,before.state.caps-price)
    assert.equal(arrived.state.story.act1Outcome,before.state.story.act1Outcome)
    assert(arrived.state.clockMin>before.state.clockMin)
    pass('Preselect, compare, charge once and arrive',{town,to,price,minutes:arrived.state.clockMin-before.state.clockMin})
  }
  const broke=await site('scales','city',{caps:0,events:{fitch:'talk'}})
  await broke.click('part-shelter')
  await d.show('#road')
  assert(await d.el('#go').isDisabled())
  await d.click('[data-mode="foot"]')
  assert(await d.el('#go').isEnabled())
  await d.key('Escape')
  await d.chart()
  assert.equal(await d.el('[data-mode="foot"]').getAttribute('aria-pressed'),'true')
  assert.equal((await read()).state.caps,0)
  pass('Insufficient fare still permits walking and F2 opens on foot')
},entry)
