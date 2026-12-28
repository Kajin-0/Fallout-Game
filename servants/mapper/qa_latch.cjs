'use strict'
const {boot}=require('./checks.cjs'),{entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
 const {site}=await studio(ctx)
 const io=await site('bh-gate','hills'),f=io.f
 await io.use('part-bh-latch')
 const check=async k=>{
   await f.waitForFunction(k=>{const v=document.querySelector('[data-th-video]');return v?.src.endsWith('/'+k+'.mp4') && v.currentTime>.22},k,{timeout:5000})
   console.log(k,'OK')
 }
 await check('cup')
 await ctx.snap('Latch-InGame')
 await f.waitForFunction(()=>document.querySelector('[data-th-idle]')?.currentTime>.1)
 for(let i=0;i<2;i++){
   await f.evaluate(()=>{
     const idle=document.querySelector('[data-th-idle]')
     if(!idle.loop||!idle.muted||idle.hidden||idle.paused)throw Error('Expected a playing, silent Latch listening loop')
     idle.currentTime=idle.duration-.3
   })
   await f.waitForFunction(()=>{
     const idle=document.querySelector('[data-th-idle]')
     return !idle.hidden && !idle.paused && idle.currentTime>.05 && idle.currentTime<1
   },null,{timeout:4000})
 }
 await f.locator('.th-review').click()
 await check('cup')
 for(const [label,key] of [['water for','water'],['call you','name'],['in the Unity','unity'],['dipping room','door'],['Come with','road'],['better go','leave']]){
   await io.pick(label);await check(key)
 }
 await io.pick('Leave.');await io.idle()
 await f.evaluate(()=>delete window.SERVANTS_TALKING_HEADS['bh-latch'])
 await io.use('part-bh-latch')
 ctx.assert.equal(await f.locator('.th-stage video').count(),0)
 await io.pick('Walk away');await io.idle()
 ctx.pass('Latch all seven clips, idle, replay, exit and text fallback')
},entry)