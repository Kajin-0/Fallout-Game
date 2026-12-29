'use strict'
// Exercise both jurisdictions and a mid-walk F7 restart. Load only an actual
// earlier export from the scales. Controls here cannot assign reputation.
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
boot(async ctx=>{
  const {open,launchURL,snap,assert,pass}=ctx
  let d=compass(ctx)
  await d.importing(process.argv[3])
  await d.chart()
  async function approach(choice,x,y){
    await d.tap(x,y)
    for(let n=0;n<32;n++){
      await d.frames(2)
      await d.p.waitForFunction(()=>!document.querySelector('#road').open||
        !document.querySelector('#route').innerText.includes('Making the crossing'))
      if(await d.el('#enterStop').isVisible()||await d.landed())await d.stop()
      else if(await d.el('#duty-'+choice).isVisible())return
      else if(await d.el('#coverMiles').isVisible())await d.click('#coverMiles')
      else break
    }
    assert.fail('Did not find '+choice)
  }
  await approach('rinse',795,172)
  const before=await d.saved()
  assert(!before.road.survey.lines.water.duty)
  await snap('cloth',d.p)
  await d.click('#duty-rinse')
  const work=await d.saved()
  assert.equal(work.road.survey.lines.water.duty,'rinse')
  assert.equal(work.road.trip.done,before.road.trip.done)
  assert.equal(work.state.clockMin,before.state.clockMin+60)
  assert.equal(work.field.visit.standing.gecko,(before.field.visit.standing.gecko||0)+3)
  assert.equal(work.state.caps,before.state.caps)
  await snap('service',d.p)
  pass('A single clean-up shift. Time and standing persist on the interrupted walk.')
  const fresh=await open({},true)
  await fresh.goto(launchURL)
  d=compass({...ctx,p:fresh})
  await d.show('#road')
  const after=await d.saved()
  assert.deepEqual(after.road,work.road)
  assert.equal(after.field.visit.standing.gecko,work.field.visit.standing.gecko)
  assert.equal(await d.el('#duty-rinse').count(),0)
  await approach('stamp',257,335)
  const gate=await d.saved()
  assert(!gate.road.survey.lines.rail.duty)
  await snap('crossing',d.p)
  await d.click('#duty-stamp')
  const stamped=await d.saved()
  assert.equal(stamped.road.survey.lines.rail.duty,'stamp')
  assert.equal(stamped.state.clockMin,gate.state.clockMin)
  assert.equal(stamped.state.caps,gate.state.caps-2)
  assert.equal(await d.el('#duty-stamp').count(),0)
  await d.click('#roadLog')
  await snap('duties',d.p)
  await d.click('#roadLog')
  await d.go('city')
  assert.equal(await d.until(),'land')
  const home=await d.field()
  assert.equal((await home.read()).id,'scales')
  assert.deepEqual((await d.saved()).road.survey.lines,stamped.road.survey.lines)
  pass('A paid mark on the freight cordon and a return without a second toll',stamped.road.survey.lines)
},require('./north_driver.cjs').entry,true)
