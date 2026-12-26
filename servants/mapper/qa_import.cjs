'use strict'
// Exercise both prior public envelopes, including a real F03 body and
// an actual Intake save. Test bad input without damaging an existing slot.
const {boot}=require('./checks.cjs')
const fs=require('node:fs')
boot(async({p,url,engine,snap,file,assert,pass})=>{
  const key=k=>p.keyboard.press(k)
  const open=async()=>{
    await p.locator('#starting').waitFor({state:'hidden',timeout:70000})
    await key('F7')
    await p.locator('#saves').waitFor()
  }
  const saveTo=async name=>{
    const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#export').click()])
    await d.saveAs(file(name))
    return JSON.parse(fs.readFileSync(file(name)))
  }
  const get=()=>p.evaluate(()=>frontierTrial.record())
  const fileIn=v=>p.locator('#source').setInputFiles({name:'intake.json',mimeType:'application/json',buffer:Buffer.from(v)})
  const ready=()=>p.waitForFunction(()=>document.querySelector('#starting').hidden&&
    !document.getElementById('saves').open&&window.frontierTrial?.free(),null,{timeout:70000})
  const frame=await engine(p)
  await open()
  const dry=await saveTo('prior-v2.json')
  const baseline=await frame.evaluate(()=>({hp:state.hp,level:state.profile.level,caps:state.caps,gun:state.hands[0],bag:state.bag,position:[player.x,player.y]}))
  assert.equal(dry.version,2)
  await p.goto(new URL('frontier.html?dev=1',url).href)
  await p.locator('#starting').waitFor({state:'hidden',timeout:70000})
  const city=p.frames().find(f=>f.url().includes('/playtest.html'))
  await city.locator('.choices button span:last-child').filter({hasText:/^Take /}).first().click()
  await ready()
  const raw=await city.evaluate(()=>JSON.stringify(serializeGame21('Local')))
  const earlier=JSON.parse(raw)
  delete earlier.state.profile.sex
  const origin=JSON.stringify(earlier)
  await p.evaluate(x=>localStorage.setItem('lastdraw21.slot.2',x),origin)
  await open();await p.locator('#list button').filter({hasText:/district slot 2/}).click()
  await ready()
  const gate=await get()
  assert.equal(gate.state.profile.sex,'male')
  assert.deepEqual(gate.state.bag,earlier.state.bag)
  assert.deepEqual(gate.city.player,earlier.player)
  assert.equal(gate.road.at,'city')
  await open();await p.locator('[data-save=one]').click()
  pass('Intake v21 slot imported at the same district address with the original bag.')
  await open()
  for(const [raw,reason] of [
    ['{}','Campaign version'],['{"__proto__":0}','Reserved'],['{"custom":"<tag>"}','Invalid text'],
    [JSON.stringify({...earlier,state:{...earlier.state,hp:0}}),'invalid health'],
    [JSON.stringify({...earlier,state:{...earlier.state,bag:{pistol:-4}}}),'inventory'],
    [JSON.stringify({...earlier,state:{...earlier.state,combat:{active:true}}}),'Finish the fight'],
    [JSON.stringify({...gate,version:42}),'Campaign version'],
    [JSON.stringify({...gate,state:{...gate.state,rads:-1}}),'Invalid exposure'],
    [JSON.stringify({...gate,state:{...gate.state,chems:{active:{jet:'forever'}}}}),'Invalid treatments'],
    [JSON.stringify({...gate,city:{...gate.city,player:{x:0,y:-300}}}),'return address'],
    [JSON.stringify({...gate,state:{...gate.state,weapons:{laserRifle:{rounds:200,ammoType:'fusionCell'}}}}),'magazine']
  ]){
    await fileIn(raw)
    await p.locator('#result').filter({hasText:reason}).waitFor()
    const r=await get()
    assert.deepEqual(r.state.bag,gate.state.bag)
    assert.deepEqual(r.city,gate.city)
  }
  pass('Eleven malformed versions, active combats, invalid positions, exposures, treatments, items and unsafe inputs rejected in place.')
  await fileIn(JSON.stringify(dry));await ready()
  const saved=await get()
  assert(!saved.field.hero)
  const again=await (await engine(p)).evaluate(()=>({hp:state.hp,level:state.profile.level,caps:state.caps,gun:state.hands[0],bag:state.bag,position:[player.x,player.y]}))
  assert.deepEqual(again,baseline)
  assert.equal(saved.road.at,'wells');assert(!saved.state.story.act1Outcome)
  await open()
  const port=await saveTo('portable.json')
  assert.deepEqual(port.state.bag,dry.hero.bag)
  await snap('migration')
  await p.locator('[data-save=one]').click()
  const oldKey='servants.frontier.development.frontier.r1.'
  await p.evaluate(k=>localStorage.setItem(k+'one','{corrupt'),oldKey)
  await open()
  await p.locator('[data-load="prior.one"]').click()
  await ready()
  assert.deepEqual((await get()).state.bag,gate.state.bag)
  await open()
  await p.locator('[data-save=one]').click()
  const checks=await p.evaluate(k=>({
    corrupt:Object.keys(localStorage).some(x=>x.startsWith(k+'damaged.one.')&&localStorage.getItem(x)==='{corrupt'),
    intact:localStorage.getItem('lastdraw21.slot.2')
  }),oldKey)
  assert(checks.corrupt);assert.equal(checks.intact,origin)
  await open();await fileIn(JSON.stringify(port));await ready()
  assert.deepEqual((await get()).field.at,saved.field.at)
  pass('F03 character adopted once, journal rotated and recovered. Portable reimport, archived damaged bytes and original v21 slot verified.')
},'game.html')
