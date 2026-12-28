'use strict'
const {boot,spoken}=require('./checks.cjs'),{entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
 const {site}=await studio(ctx)
 const io=await site('return','gecko',{bag:{wrench:1},profile:{skills:{science:91,speech:69,repair:55}}})
 const act=async(id,...opts)=>{await io.use(id);for(const opt of opts)await io.pick(opt);await io.idle()}
 await io.inside('brake')
 await act('part-brake-stand','Rub a little','Leave')
 await act('g-gull','cut the pin','Charge it','Leave')
 await io.exit('turbine','hall')
 await act('part-tape','Split the tape','Leave')
 await io.use('g-dottie')
 const f=io.f
 const info=()=>f.evaluate(()=>[document.querySelector('.th-npc')?.textContent,Array.from(document.querySelectorAll('video')).map(v=>[v.src.slice(-32),v.currentTime,v.readyState,v.error?.message,v.hidden]),typeof window.speakFieldHead2274])
 await ctx.p.waitForTimeout(1300)
 console.log(await info());await ctx.snap('Dottie-InGame')
 await spoken(f,'g-dottie','paint',.3)
 await f.waitForFunction(()=>document.querySelector('[data-th-idle]')?.currentTime>.1)
 const listening=await f.evaluate(async()=>{
   const source=window.SERVANTS_TALKING_HEADS['g-dottie'].idle
   const video=document.querySelector('[data-th-idle]')
   if(!video||!source||video.getAttribute('src')!==source)return false
   if(!source.startsWith('data:video/mp4;base64,'))return video.src.endsWith('/dottie-private/idle.mp4')
   const bytes=Uint8Array.from(atob(source.split(',')[1]),c=>c.charCodeAt(0))
   const hash=await crypto.subtle.digest('SHA-256',bytes)
   return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
 })
 ctx.assert(listening,'Expected the registered listening loop')
 if(process.env.GATE_IDLE_SHA256)ctx.assert.equal(listening,process.env.GATE_IDLE_SHA256)
 await ctx.snap('Dottie-Listening')
 console.log('idle',await info())
 await f.locator('.th-review').click()
 await f.waitForFunction(()=>document.querySelector('[data-th-video]')?.currentTime>.1 && document.querySelector('[data-th-video]').currentTime<2)
 await io.pick('Trace the cold')
 await ctx.p.waitForTimeout(650)
 console.log(await info());await ctx.snap('Dottie-Trace')
 await spoken(f,'g-dottie','trace')
 await io.pick('Leave')
 await io.idle()
 ctx.assert.equal(await f.locator('.th-stage video').count(),0)
 for(const [text,key] of [['Where does','where'],['grow lamps','food'],['Stacks are cold','parts']]){
   if(key==='parts')await f.evaluate(()=>{mapperSession.visit.flags['g-out']=true})
   await io.use('g-dottie');await io.pick(text)
   await spoken(f,'g-dottie',key)
   console.log('PASS',key);await io.pick('Leave');await io.idle()
 }
 await io.use('g-dottie');await f.waitForFunction(()=>Number.isFinite(document.querySelector("[data-th-video]")?.duration)); await f.evaluate(()=>{const v=document.querySelector("[data-th-video]");v.currentTime=v.duration-.25})
 await f.waitForFunction(()=>document.querySelector('[data-th-idle]')?.currentTime>.1)
 for(let k=0;k<2;k++){
   await f.evaluate(()=>{const v=document.querySelector('[data-th-idle]');v.currentTime=v.duration-.3})
   await f.waitForFunction(()=>{const v=document.querySelector('[data-th-idle]');return v.muted && v.loop && !v.paused && !v.hidden && v.currentTime>.05&&v.currentTime<1})
 }
 await ctx.p.keyboard.press('Escape');await io.idle()
 await f.evaluate(()=>delete window.SERVANTS_TALKING_HEADS['g-dottie'])
 await io.use('g-dottie');ctx.assert.equal(await f.locator('.th-stage video').count(),0)
 await io.pick('Walk away');await io.idle()
 ctx.pass('Gecko Dottie speech, idle, review, trace and exit')
},entry)