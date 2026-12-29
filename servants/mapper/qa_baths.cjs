'use strict'
// Installed campaign test. A staged starting district, then normal inputs.
// Check the actual sorted draw lists, including the walk back to the door.
const {boot}=require('./checks.cjs'),{entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx,{site,read,resume}=await studio(ctx)
  const io=await site('meter','gecko'),f=io.f
  // Unknown legacy kinds must not opt out of the current presenter.
  // No field or story state is written by this API compatibility fixture.
  for(const kind of [undefined,'','legacy']){
    await f.evaluate(kind=>mapperSession.api.show('Fixture','Inspection','Object',[['Back',()=>mapperSession.api.hide()]],kind),kind)
    assert.equal(await f.locator('.th-stage .choices').count(),1)
    await io.press('Escape');await io.idle()
  }
  await io.use('g-beth')
  assert.equal(await f.locator('.th-stage .choices').count(),1)
  await io.press('Escape');await io.idle()
  await io.door('bath-front-2',false)
  await io.door('bath-front-2',true)
  await io.inside('bath')
  await f.evaluate(()=>{
    const m=mapperSession.zone.mapper,sort=m.sort
    window.bathChecks={frames:0,walking:0,errors:[]}
    m.sort=function(list){
      sort(list)
      if(m.reveal.get('bath')!==1)return
      const ids=list.map(d=>d.entry?.o.id),at=id=>ids.indexOf(id)
      bathChecks.frames++
      if(player.moving)bathChecks.walking++
      for(const id of ['bath-first','bath-second','broken','bath-shelf','bath-waste']){
        if(at(id)<0)bathChecks.errors.push('missing '+id)
      }
      if(at('ld-screen-2')>=Math.min(at('bath-first'),at('bath-second')))bathChecks.errors.push('screen')
      if(at('ld-wet-end-3')>=at('broken'))bathChecks.errors.push('drums')
    }
  })
  await io.press('Home')
  for(const cell of [[5,22],[9,19],[6,23],[10,22],[5,22],[9,19]]){
    await io.click(cell,false);await io.idle()
  }
  const checks=await f.evaluate(()=>bathChecks)
  assert(checks.walking>0)
  assert.deepEqual(checks.errors,[])
  const count=async()=>(await io.read()).bag.soda||0
  const before=await count()
  async function open(){
    await io.use('part-bath-shelf',false)
    await f.waitForFunction(()=>!modal.classList.contains('opening2274'))
    const panel=f.locator('#modal.dialogue.interaction .th-stage')
    assert.equal(await panel.locator('.choices').count(),1)
    const description=panel.locator('.th-npc')
    assert.match(await description.innerText(),/Lost and found.*Nuka-Cola/s)
    assert(await description.evaluate(el=>el.scrollHeight<=el.clientHeight+1),
      'Show the stored item with the description before the first choice')
    assert.equal(await panel.locator('video').count(),0)
    assert(await panel.locator('.th-barter').isDisabled())
  }
  await open()
  await io.press('Escape');await io.idle()
  assert.equal(await count(),before)
  await open()
  await io.pick('Take everything.');await io.idle()
  assert.equal(await count(),before+1)
  const saved=await read()
  const copy=await resume(saved)
  await copy.use('part-bath-shelf',false)
  await copy.f.waitForFunction(()=>!modal.classList.contains('opening2274'))
  assert.match(await copy.f.locator('.th-npc').innerText(),/Empty\./)
  assert.equal((await copy.read()).options.length,1)
  await copy.press('Escape');await copy.idle()
  assert.equal((await copy.read()).bag.soda,before+1)
  pass('Baths, stationary geometry, storage panel and transfers across reload',checks)
},entry)
