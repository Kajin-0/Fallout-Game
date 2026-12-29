'use strict'
// Recover a set of picks, try a hard lock without them and use the real
// inventory and Use cursor to open both optional cash boxes.
const {boot}=require('./checks.cjs'),{controls}=require('./field_driver.cjs')
boot(async({p,engine,snap,pass,assert})=>{
  let io=await controls(p,engine,snap)
  const equip=async id=>{
    const {f,press,wait,idle}=io
    await press('i')
    const from=f.locator('.inv-pack [data-loot='+id+']')
    const to=f.locator('[data-hand="0"]')
    await from.scrollIntoViewIfNeeded()
    await from.hover()
    await p.mouse.down()
    const b=await to.boundingBox()
    await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:10})
    await p.mouse.up()
    await wait(key=>state.hands[0]===key,id)
    await io.shot('equip-'+id)
    await f.locator('.inv-done').click()
    await idle()
  }
  async function open(id,cash){
    const {read,wait,click,f,shot,pick}=io
    const before=await read()
    await f.locator('#slot').click()
    await wait(()=>selectedFieldItem2274()==='lockpicks')
    await click('part-'+id)
    await wait(()=>modal.open)
    assert(await f.evaluate(id=>{
      const s=mapperSession,m=s.zone.mapper
      return s.area.unlocked[id]&&m.closeTo(s.zone.zoneProps['part-'+id],player)&&!selectedFieldItem2274()
    },id))
    await shot(id)
    await pick('Take All')
    const after=await read()
    assert.equal(after.bag.lockpicks,1)
    assert.equal(after.cash,before.cash+cash)
    pass('Tool reached and unlocked '+id,{at:after.at,paid:after.cash-before.cash})
  }
  try{
    await io.exit('square','square')
    await io.room('empty',32,12)
    await io.use('part-empty-old');await io.pick('Take All')
    await io.idle()
    await equip('lockpicks')
    await io.exit('works','works');await io.room('lease',18,14)
    await io.press('4');await io.click('part-lease-safe')
    await io.wait(()=>mapperSession.area.disarmed['lease-safe']);await io.idle()
    await io.press('2');await io.click('part-lease-safe')
    await io.wait(()=>state.history.at(-1)?.includes('seven-pin'));await io.idle()
    assert(!(await io.read()).boxes['lease-safe'])
    pass('Disarming alone and bare Lockpick do not open the seven-pin till')
    await open('lease-safe',19)
    await io.quick();await p.reload()
    io=await controls(p,engine,snap)
    assert.equal((await io.read()).weapon,'lockpicks')
    await io.use('part-lease-safe')
    assert(await io.f.locator('.loot22 .take').isDisabled())
    await io.f.locator('.loot22 .done').click()
    await io.exit('yard','yard');await io.room('toll',29,34)
    await open('toll-sum',7)
    await equip('pistol')
    assert.equal((await io.read()).ammo,5)
    await io.quick()
    pass('Same picks after travel and restart, spent box, loaded pistol restored')
  }catch(e){console.error(JSON.stringify(await io.read()).slice(-620));throw e}
},'game.html')
