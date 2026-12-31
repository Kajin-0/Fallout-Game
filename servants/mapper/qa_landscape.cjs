'use strict'
require('./checks.cjs').boot(async({p,assert,engine,pass,file})=>{
  const key=k=>p.keyboard.press(k),click=id=>p.locator('#'+id).click()
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.references.project.draft')).maps[0])
  const ready=()=>p.locator('#loading').waitFor({state:'hidden',timeout:75000})
  const shot=async name=>{
    if(process.env.ENV_PROOF)await p.screenshot({path:file(name+'.jpg'),type:'jpeg',quality:94})
  }
  async function open(){
    await p.locator('[data-desk=build]').click()
    await click('composeLand')
    await p.locator('#landTarget').waitFor()
  }
  async function commit(){
    await click('commitForm')
    await p.waitForFunction(()=>!document.getElementById('dialog').open||!document.getElementById('formError')?.hidden)
    if(await p.locator('#formError').isVisible())throw Error(await p.locator('#formError').innerText())
    await ready()
  }
  await ready();await open()
  await p.selectOption('#landTarget','new')
  await p.selectOption('#landKind','road')
  await commit()
  const bare=await read()
  assert.equal(bare.id,'plain-road')
  await open()
  await click('landPreview')
  await p.waitForFunction(()=>!document.getElementById('landPlan').hidden||!document.getElementById('formError').hidden)
  assert(await p.locator('#landPlan').isVisible(),await p.locator('#formError').textContent())
  await shot('plan')
  assert.deepEqual(await read(),bare)
  await p.locator('#landGraph').click()
  await p.fill('#landSeed','77')
  assert(await p.locator('#commitForm').isDisabled())
  await click('landPreview');await commit()
  const alternate=await read()
  assert.equal(alternate.landscape.seed,77)
  assert(Object.values(alternate.landscapeInput.zones).includes('clear'))
  await key('Control+z');assert.deepEqual(await read(),bare)
  await key('Control+y');assert.deepEqual(await read(),alternate)
  await key('Control+z')
  await open();await click('landPreview');await commit()
  const placed=await read()
  assert(placed.landscape.groups.length>1&&placed.landscape.seed===24)
  await click('fit');await key('Control+s');await ready()
  await shot('baked')
  await p.reload();await ready()
  assert.deepEqual(await read(),placed)
  await click('open')
  const saved=p.locator('[data-file]').filter({hasText:'layout-road'})
  await saved.scrollIntoViewIfNeeded()
  await shot('saved')
  await saved.click();await ready()
  assert.deepEqual(await read(),placed)
  await key('F5')
  const f=await engine()
  const live=await f.evaluate(async()=>{
    const s=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene
    const target=s.byHex.get(String(s.map.landscapeInput.routes[0][1]))
    const from=[player.x,player.y]
    navigate(target)
    const ticks=[]
    for(let i=0;i<=60;i++)ticks.push(await new Promise(requestAnimationFrame))
    return {parts:s.map.objects.map(o=>[o.id,o.proto,o.x,o.y]),start:!!s.start,
      sfx:Object.keys(window.LAST_DRAW_BAKED_SFX||{}).length,ticks,moved:from[0]!==player.x||from[1]!==player.y}
  })
  assert(live.start&&live.moved&&live.sfx>0)
  assert.deepEqual(live.parts,placed.objects.map(o=>[o.id,o.proto,o.x,o.y]))
  await shot('live')
  pass('Preview, manual zone, seed, undo, redo, save, reopen, F5 movement and SFX',
    {objects:live.parts.length,groups:placed.landscape.groups.length,sfx:live.sfx,
      liveHz:60000/(live.ticks.at(-1)-live.ticks[0]),ticks:live.ticks})
},'?references=1')
