'use strict'
// Earn the jacket, wear it across a doorway, put it away. No story or
// inventory setup. The pack (and not just the hands) must still hold it.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
boot(async ctx=>{
  const {p,pass,assert}=ctx,n=north(ctx),d=await n.districtStart()
  await d.click('hatch')
  await d.wait(()=>!state.room&&ACTIVE_ZONE_ID==='processingGate'&&!player.moving)
  const ask=async (pattern,picture)=>{
    await d.wait(()=>modal.open)
    for(let page=0;page<5;page++){
      const captions=await d.f.locator('.choices button span:last-child').allTextContents()
      if(captions.some(x=>pattern.test(x)))break
      const next=/Can we talk about something else|Something else\.|“More\?/
      assert(captions.some(x=>next.test(x)),captions.join(' / '))
      await d.pick(next)
    }
    await d.pick(pattern)
    await n.show(picture)
    await d.pick(/^Leave\./)
    await d.still()
  }
  await d.click('keeper')
  await ask(/wanted that number covered/,'collar')
  await d.key('i')
  const from=await d.f.locator('.inv-armor').boundingBox()
  const to=await d.f.locator('.inv-pack').boundingBox()
  await p.mouse.move(from.x+from.width/2,from.y+from.height/2)
  await p.mouse.down()
  await p.mouse.move(to.x+to.width/2,to.y+22,{steps:8})
  await p.mouse.up()
  await d.frames()
  await d.key('i')
  await d.still()
  assert(await d.ev(()=>!state.armor&&state.bag.jacket===1))
  await d.click(await d.ev(()=>{const t=crew.find(a=>a.id==='clerk');return [t.x,t.feet-68]}))
  await ask(/take the number off/,'punched')
  assert(await d.ev(()=>state.story.districtLife.acts.oldCollar===1&&state.story.districtLife.acts.stitchCount===1))
  pass('Intake, work detail and jacket from property. Vance reads the coat. The clerk reads the uncovered number.')
},entry)
