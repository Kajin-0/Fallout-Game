'use strict'
// Cross the campaign boundary under both orders. Only crossing the road is
// staged. Hiring, orders, the change of room and the saves use game controls.
const {boot}=require('./checks.cjs')
const {controls}=require('./field_driver.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,url,open,engine,snap,pass,assert})=>{
  const d=await district(p,snap)
  await d.pick(/^Take /)
  await d.still()
  let io
  const crew=()=>p.evaluate(()=>frontierTrial.record().state.companion)
  async function to(id){
    await p.evaluate(id=>frontierTrial.enter(id),id)
    io=await controls(p,engine,snap)
    await io.idle()
  }
  async function home(){
    await p.evaluate(()=>frontierTrial.home('outerCourtyard'))
    const city=await district(p,snap)
    await city.still()
    return city
  }
  async function order(text){
    await io.press('l')
    await io.pick('Travel companion')
    await io.pick(text)
    await io.pick('Close.')
    await io.idle()
  }
  await to('yard')
  await io.use('dw-lark')
  await io.pick('Come with me')
  await io.idle()
  const armed=await crew()
  const stock=c=>[c.id,c.bag,c.weapons,c.hp,c.caps]
  assert.equal(armed.id,'dw-lark')
  const court=await home()
  const landing=await court.ev(()=>{
    const c=companionPresentHere()
    // The engine's 72–220 band is measured in ground units. Keep
    // ordinary screen-space pixels separate for visual comparison.
    return {at:c.zoneId,where:[c.x,c.y],distance:dist(c.x-player.x,c.y-player.y),
      pixels:Math.hypot(c.x-player.x,c.y-player.y),
      onCell:c.cell?.x===c.x&&c.cell?.y===c.y,clear:!traceChannel(player,c,'move')}
  })
  console.log('Landing',landing)
  await snap('escort')
  await to('yard')
  await io.exit('square','square')
  await order('Wait right here')
  const post=await crew()
  const address=c=>[c.waitingZone,c.zoneId,c.x,c.y]
  assert.equal(post.waitingZone,'mapper-square')
  await io.exit('yard','yard')
  assert(await io.f.evaluate(()=>!companionPresentHere()))
  await io.press('l')
  await io.wait(()=>modal.open)
  const offsite=await io.f.locator('.choices').innerText()
  const log=await io.f.evaluate(()=>pane.innerText)
  await io.shot('away')
  await io.pick('Close.')
  await io.idle()
  const solitary=await home()
  assert(await solitary.ev(()=>!companionPresentHere()))
  const cityPost=await crew()
  console.log('Waiting',address(post),address(cityPost),offsite)
  await solitary.key('F6')
  await p.locator('#notice').filter({hasText:'Quick save'}).waitFor()
  p=await open({},true)
  await p.goto(new URL('frontier.html?dev=1',url).href)
  const back=await district(p,snap)
  await back.still()
  assert(await back.ev(()=>!companionPresentHere()))
  const saved=await crew()
  // Import an older return with the erroneous district label, without
  // overwriting the restored slot or changing the live party.
  const repaired=await p.evaluate(()=>{
    const v=frontierTrial.record()
    v.state.companion.zoneId=v.city.zoneId
    return frontierTrial.convert(JSON.stringify(v)).state.companion
  })
  await to('yard')
  await io.exit('square','square')
  const returned=await crew()
  console.log('Found',address(returned))
  await order('follow me again')
  await io.exit('yard','yard')
  const present=await crew()
  assert.equal(present.waitingZone,null)
  assert.equal(present.zoneId,'mapper-yard')
  await io.shot('together')
  for(const c of [post,cityPost,saved,returned,present])assert.deepEqual(stock(c),stock(armed))
  assert.equal(landing.at,'outerCourtyard')
  assert(landing.distance>=72&&landing.distance<=220&&landing.onCell&&landing.clear)
  pass('Following hire lands on a separate unobstructed Courtyard cell',landing)
  assert(!offsite.includes('Travel companion'))
  assert(log.includes('is waiting at')&&!log.includes('is waiting at Vault City'))
  for(const c of [cityPost,saved,repaired,returned])assert.deepEqual(address(c),address(post))
  pass('Wait on the square, no remote inventory, restart in the Courtyard, find again and resume with all gear',address(post))
},'frontier.html?dev=1',true)
