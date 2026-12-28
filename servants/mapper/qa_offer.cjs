'use strict'
// No story or movement setup. Use the ordinary starting item and
// the hold-click action menu from the opening hex.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
boot(async ctx=>{
  const {assert,p,pass}=ctx,n=north(ctx),d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const rect=await p.locator('iframe').boundingBox()
  async function showReceipt(){
    const [x,y]=await d.ev(()=>{
      const clerk=crew.find(a=>a.id==='clerk')
      const box=field.getBoundingClientRect()
      return [box.x+offsetX+clerk.x*sceneScale,box.y+offsetY+(clerk.feet-68)*sceneScale]
    })
    await p.mouse.move(rect.x+x,rect.y+y)
    await p.mouse.down()
    try{await d.f.locator('#yardMenu16').waitFor({timeout:2300})}
    finally{await p.mouse.up()}
    await n.show('hold')
    await d.f.locator('#yardMenu16 button').filter({hasText:/Use Item/}).click()
    await d.f.locator('.bag16[data-use-target] .inv-pack [data-loot="bondReceipt"]').click()
    await d.wait(()=>modal.open&&!player.moving&&!motion20)
  }
  const read=()=>d.ev(()=>({x:player.x,y:player.y,ask:state.story.districtLife?.acts?.redRisk||0,
    item:state.bag.bondReceipt,xp:state.xpEarned,entry:pane.innerText.slice(0,200)}))
  const before=await read()
  await showReceipt()
  const at=await read()
  console.log(at)
  assert(Math.hypot(at.x-before.x,at.y-before.y)>45)
  assert.equal(at.ask,0)
  await d.pick(/Put it away/)
  await d.still()
  await showReceipt()
  await d.pick(/two holes/)
  await n.show('guarantee')
  const heard=await read()
  assert.equal(heard.ask,1)
  assert.equal(heard.item,before.item)
  assert.equal(heard.xp,before.xp)
  assert.match(heard.entry,/punched it/)
  pass('Hold, approach from intake, cancel, present, keep plate',heard)
},entry)
