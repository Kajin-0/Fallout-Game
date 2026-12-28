'use strict'
// Pin one call at a time on an otherwise ordinary road. The separate
// test_outlying suite checks which terrain and time can deal each one.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {controls}=require('./field_driver.cjs')
boot(async({p,engine,pass,snap,assert})=>{
  const d=await district(p,snap)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='reformist'})
  const {base,cards}=await p.evaluate(()=>{
    const a=frontierTrial
    a.testWire()
    return {base:a.repo.unpack(JSON.stringify(a.record())),
      cards:a.root.encounters.filter(c=>c.seed===227405)}
  })
  assert.equal(cards.length,20)
  const subset=process.argv.slice(3)
  const cases=subset.length?cards.filter(c=>subset.includes(c.id)):cards
  assert.equal(cases.length,subset.length||20)
  const click=selector=>p.locator(selector).first().click()
  const completed=[]
  for(const {id,danger} of cases){
    await p.evaluate(async({base,id})=>{
      const a=frontierTrial
      await a.resume(base)
      a.deal=()=>[{state:'ahead',id,due:172,east:false,bypass:true,reason:false}]
    },{base,id})
    const host=await district(p,snap)
    await host.still()
    await p.keyboard.press('F2')
    await click('#route [data-post=wells]')
    await click('#go');await click('#coverMiles')
    await click('#enterStop')
    await p.waitForFunction(id=>frontierTrial.field?.visit.here==='trail-'+id&&!document.querySelector('#road').open,id)
    const io=await controls(p,engine,snap)
    await io.idle()
    assert.equal((await io.read()).id,'trail-'+id)
    console.log('Read',id)
    await io.click('part-story-trace')
    await io.wait(()=>modal.open||inBattle())
    const active=await io.read()
    await io.shot('approach-'+id)
    if(active.combat){
      assert(danger)
      const risk=await io.f.evaluate(()=>getLivingHostiles().map(n=>n.id))
      assert(risk.includes('trail-'+id+'-lead'))
      pass('Guarding animal interrupted the approach',{id,risk})
      completed.push(id)
      continue
    }
    assert(active.options.length>=2,id)
    await io.pick(/^1/)
    await io.pick(/Leave/)
    await io.idle()
    const paid=await io.read()
    const k='stop-'+id
    assert(paid.flags[k],k)
    await io.use('part-story-trace')
    await io.pick(/Leave/)
    await io.idle()
    const again=await io.read()
    for(const prop of ['xp','bag','cash','standing','health','flags'])
      assert.deepEqual(again[prop],paid[prop],prop+' on second use of '+id)
    await io.click('part-left-marker');await click('#leaveStop')
    await click('#coverMiles')
    await p.waitForFunction(id=>!document.querySelector('#road').open&&frontierTrial.active.road.events['passed-'+id],id)
    await io.idle()
    const end=await p.evaluate(()=>frontierTrial.repo.unpack(JSON.stringify(frontierTrial.record())))
    assert.equal(end.road.at,'wells')
    assert.equal(end.field.visit.flags[k],paid.flags[k])
    completed.push(id)
    pass('A persistent answer, no repeated payment and onward arrival',{id,answer:paid.flags[k]})
  }
  assert.equal(completed.length,cases.length)
},'frontier.html?dev=1&f05=1')
