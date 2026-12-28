'use strict'
// Local private installation only. Exercise both momentary controls on the
// editor canvas. No geography, source frames or save data in this test.
const {boot}=require('./checks.cjs')
boot(async({p,snap,assert,pass})=>{
  const frames=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  await p.waitForFunction(()=>loading.hidden&&field.width&&document.querySelector('#compare:not([hidden])'),null,{timeout:60000})
  const button=p.locator('#compare')
  const digest=async()=>{
    await frames()
    return p.evaluate(async()=>{
      const g=field.getContext('2d'),pixels=g.getImageData(0,0,field.width,field.height)
      const hash=await crypto.subtle.digest('SHA-256',pixels.data)
      return {pixels:[...new Uint8Array(hash)].join('.'),percent:document.querySelector('#percent').textContent,
        dirty:document.querySelector('#status').textContent,undo:undo.disabled,redo:redo.disabled}
    })
  }
  const ready=()=>p.waitForFunction(()=>document.querySelector('#compare').textContent.includes('·'),null,{timeout:30000})
  await p.locator('#in').click()
  const draft=await digest()
  await snap('working-floor')
  await p.keyboard.down('F8')
  await ready()
  const reference=await digest()
  assert.notEqual(reference.pixels,draft.pixels)
  assert.deepEqual({...reference,pixels:draft.pixels},draft)
  await snap('source-floor')
  await p.keyboard.up('F8')
  assert.deepEqual(await digest(),draft)
  await button.hover()
  await p.mouse.down()
  await ready()
  assert.deepEqual(await digest(),reference)
  await p.mouse.up()
  assert.deepEqual(await digest(),draft)
  const denied=await p.evaluate(async()=>{
    const {sourceLevel}=await import('./survey/load.mjs')
    try{await sourceLevel({source:'../catalog',level:0})}catch{return true}
    return false
  })
  assert(denied)
  pass('Two source comparisons restored all pixels, zoom and edit state. Invalid paths rejected.')
},'?edit=m01')
