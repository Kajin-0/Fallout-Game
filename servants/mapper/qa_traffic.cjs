'use strict'
// Two independent encounters from one normal pipeline snapshot. Signal a
// moving contact and use its ordinary conversation, then check retirement.
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
boot(async ctx=>{
  const {open,launchURL,snap,assert,pass}=ctx
  let p=ctx.p
  for(const [id,x,y,answer,flag] of [
    ['caravan',662,288,/Count out equal/,'cups'],
    ['inspection',733,211,/cite the driver/,'body']
  ]){
    if(id==='inspection'){
      p=await open()
      await p.goto(launchURL)
    }
    const d=compass({...ctx,p})
    await d.importing(process.argv[3])
    await d.chart()
    const marker=()=>p.locator('#traffic .'+id).evaluate(node=>node.parentElement.getAttribute('transform'))
    const then=await marker()
    await d.tap(x,y)
    const signal='#hail-'+id
    await d.show(signal)
    await d.key('Space')
    await d.show(signal)
    const here=await marker()
    assert.notEqual(here,then)
    const prior=await d.saved()
    assert.equal(await marker(),here)
    await snap(id+'-signal',p)
    await d.click(signal)
    await d.show('#enterStop')
    const warns=await d.saved()
    assert.equal(warns.state.clockMin,prior.state.clockMin)
    assert.equal(warns.road.trip.calls[0].id,id)
    assert.equal(warns.road.trip.calls[0].due,prior.road.trip.done)
    await d.click('#enterStop')
    const g=await d.field()
    assert.equal((await g.read()).id,'trail-'+id)
    await g.use('trail-'+id+'-lead')
    await snap(id+'-met',p)
    await g.pick(answer)
    const last=await g.read()
    if(last.options.length)await g.pick(/(way|Leave|Go on|road|Keep moving)/i)
    await g.idle()
    assert.equal((await g.read()).flags['stop-'+id],flag)
    await d.chart()
    if(!await d.el('#leaveStop').isEnabled()){
      await d.click('#stayHere');await g.click('part-left-marker')
    }
    await d.click('#leaveStop')
    await d.hide('#leaveStop')
    const after=await d.saved()
    assert.equal(after.road.trip.done,prior.road.trip.done)
    assert(after.road.events['passed-'+id])
    assert.equal(await p.locator('#traffic .'+id).count(),0)
    pass(id+' moved, stopped, met, retired once',{then,here,done:after.road.trip.done})
  }
},require('./north_driver.cjs').entry)
