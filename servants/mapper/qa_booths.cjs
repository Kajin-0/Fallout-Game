'use strict'
// Daylight, foot traffic and night shift in the pilot using public controls.
const {district}=require('./district_driver.cjs')
const {boot}=require('./checks.cjs')
boot(async({p,snap,pass,assert})=>{
  let d=await district(p,snap)
  const check=()=>d.ev(()=>{
    const m=SERVANTS_ZONES.outerCourtyard.mapper
    const open=id=>{
      const el=document.querySelector('[data-zone-prop="'+id+'"]')
      return !!(el&&!el.hidden)
    }
    return {at:ACTIVE_ZONE_ID,here:[player.x,player.y],reveals:Object.fromEntries(m.reveal),
      servant:open('barracksServant'),clerk:open('fieldClerk'),press:open('stampPress'),dog:open('yardDog'),
      hp:state.hp,heat:state.story.heat,seal:state.bag.notarySeal||0,xp:state.xpEarned,clock:state.clockMin,
      last:state.history.slice(-2),text:modal.open?pane.textContent.slice(0,100):''}
  })
  async function step(x,y,room){
    await d.click([x,y]);await d.still()
    if(room)await d.wait(id=>SERVANTS_ZONES.outerCourtyard.mapper.reveal.get(id)>.99,room)
    else await d.wait(()=>[...SERVANTS_ZONES.outerCourtyard.mapper.reveal.values()].every(n=>n<.01))
    await d.key('Home');await d.frames(4)
    return check()
  }
  async function tag(name){await d.frames(3);await snap(name,p)}
  try{
    await d.pick(/^Take /)
    await d.cross(660,882,'outerCourtyard')
    const first=await check()
    assert(!first.servant&&!first.clerk&&!first.press&&first.dog)
    await tag('01-closed')
    await d.click([355,82])
    await d.wait(()=>modal.open&&!player.moving)
    const refused=await check()
    assert.equal(refused.at,'outerCourtyard')
    assert.match(refused.text,/Sergeant Stark/)
    assert(!await d.ev(()=>state.story.imprisoned))
    await tag('01-gate-check')
    await d.key('Escape');await d.still()
    pass('No day pass. The Inner Gate guard intervened',refused.text)
    const left=await step(411,370,'barracks')
    assert(left.servant&&!left.clerk&&!left.press&&!left.reveals.field)
    await tag('02-bunks')
    await d.visit('barracksServant')
    await d.still();await tag('03-servant')
    const closed=await step(957,466)
    assert(!closed.servant&&!closed.clerk&&!closed.press)
    const right=await step(1419,370,'field')
    assert(!right.servant&&right.clerk&&right.press&&!right.reveals.barracks)
    pass('Clerk and tenant occupy separate rooms with independent visibility',[left.here,right.here])
    await tag('04-office')
    await d.visit('fieldClerk')
    await d.wait(()=>modal.open&&/Clerk Taggart/i.test(pane.textContent))
    await tag('05-day')
    await d.key('Escape');await d.still()
    await d.key('p')
    await d.f.locator('[data-ptab="rest"]').click()
    await d.f.locator('[data-rest="night"]').click()
    await d.wait(()=>window.isNight2274())
    await d.key('Escape');await d.still()
    const night=await check()
    assert(night.press&&!night.clerk)
    await d.visit('stampPress')
    await d.pick(/empty night-shift desk/i)
    await d.still()
    const seal=await check()
    assert.equal(seal.heat,night.heat);assert.equal(seal.xp,night.xp+75);assert.equal(seal.seal,1)
    await tag('06-night')
    pass('Day shift and 21:00 handover open the quiet seal route with 75 XP and no extra Heat',seal.here)
    await d.key('F6')
    await p.waitForFunction(()=>document.querySelector('#toast')?.textContent.match(/sav/i)||
      Object.keys(localStorage).some(k=>k.includes('apron')&&k.includes('quick')))
    await step(1587,498)
    await d.visit('spittoonDoor')
    await d.wait(()=>ACTIVE_ZONE_ID==='vcSpittoon')
    await tag('07-saloon')
    await d.visit('spittoonExitDoor')
    await d.wait(()=>ACTIVE_ZONE_ID==='outerCourtyard')
    const outside=await check()
    assert(!outside.clerk&&!outside.servant)
    pass('Tavern entrance and return in the modular court',outside.here)
    await p.reload()
    d=await district(p,snap);await d.still();await d.frames()
    const resumed=await check()
    assert.equal(resumed.at,'outerCourtyard')
    assert.equal(resumed.seal,1);assert.equal(resumed.xp,seal.xp)
    assert(!resumed.clerk)
    assert(!await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('servants.frontier.release.'))))
    pass('Separate district pilot slot restored without changing the default campaign',resumed)
  }catch(e){
    console.log(await check().catch(()=>null))
    await snap('blocked',p);throw e
  }
},'frontier.html?pilot=1')
