'use strict'
// Private studio proof only. No authored encounter or campaign flags.
const {boot}=require('./checks.cjs'),{studio,entry}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {site}=await studio(ctx)
  const {f}=await site('return','gecko')
  await f.evaluate(()=>{
    const id='v26-buzzer', head=window.SERVANTS_TALKING_HEADS[id]
    window.speakFieldHead2274('Studio','T-09',head.lines[0].text,[['Leave',()=>{}]],{id})
  })
  await f.waitForFunction(()=>document.querySelector('[data-th-video]')?.currentTime>.15)
  ctx.assert.ok(await f.evaluate(()=>document.querySelector('[data-th-video]').src.endsWith('/box.mp4')))
  await f.waitForFunction(()=>document.querySelector('[data-th-foley]')?.currentTime>.1)
  await f.evaluate(()=>{
    const v=document.querySelector('[data-th-foley]')
    if (!v.loop || v.hidden || Math.abs(v.duration-72)>.1) throw Error('Listening loop')
    for(const b of [false,true]){
      syncAudio(b)
      if(v.muted===b) throw Error('Mute')
    }
  })
  for(let i=0;i<2;i++){
    await f.evaluate(()=>{const v=document.querySelector('[data-th-foley]');v.currentTime=v.duration-.4})
    await f.waitForFunction(()=>{const v=document.querySelector('[data-th-foley]');return !v.paused && v.currentTime>.1 && v.currentTime<2})
  }
  await f.locator('.th-review').click()
  await f.waitForFunction(()=>!document.querySelector('[data-th-video]').paused && document.querySelector('[data-th-foley]').paused)
  console.log('PASS R04 listening, mute, two boundaries and replay')
},entry)
