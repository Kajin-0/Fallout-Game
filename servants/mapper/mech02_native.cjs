'use strict'
// Classic district client. Reopen the same temporary Chromium profile,
// using the real save hotkeys across process boundaries.
const {boot}=require('./checks.cjs')
const idle=p=>p.waitForFunction(()=>typeof stableTurn2274==='function'&&stableTurn2274(),null,{timeout:45000})
async function start(p){
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:65000})
  await p.locator('.choices button').filter({hasText:'Take Nolan'}).first().click()
  await idle(p)
}
function native(test){
  return boot(async ctx=>{
    const {open,launchURL,assert}=ctx
    let p=ctx.p
    await start(p)
    async function restart(){
      await idle(p)
      await p.keyboard.press('F6')
      const slot=await p.evaluate(()=>localStorage.getItem('lastdraw21.slot.0'))
      assert(slot&&JSON.parse(slot).v===21)
      p=await open({},true)
      await p.goto(launchURL)
      await start(p)
      assert.equal(await p.evaluate(()=>localStorage.getItem('lastdraw21.slot.0')),slot)
      await p.keyboard.press('F7')
      await idle(p)
      return p
    }
    await test({...ctx,idle,restart})
  },'../index.html',true)
}
module.exports={native}
