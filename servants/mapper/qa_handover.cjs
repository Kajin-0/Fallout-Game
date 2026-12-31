'use strict'
// Test-only supplies. All gear transfers use the companion's trade table.
const {boot}=require('./checks.cjs'),{entry,studio}=require('./settlement_driver.cjs')
const {controls}=require('./field_driver.cjs')
boot(async ctx=>{
  const {p,engine,snap,pass,assert}=ctx
  const {site,read}=await studio(ctx)
  const supplies={combat:1,huntingRifle:1,fmj223:6}
  let io=await site('yard','wells',{minute:4320+930,bag:supplies})
  const hire=async()=>{await io.use('dw-lark');await io.pick('Come with me');await io.idle()}
  const order=async title=>{await io.press('l');await io.pick('Travel companion');await io.pick(title)}
  const check=async()=>io.f.evaluate(()=>{
    const c=companionPresentHere(),s=mapperSession
    return [c.skin,c.weapon,c.weapons[c.weapon].rounds,!!s.zone.mapper.scene.at(c),
      s.zone.mapper.scene.at(c)!==player.cell,document.querySelectorAll('[data-companion-mark]').length]
  })
  await hire()
  const before=(await read()).state
  console.log('personal',before.companion.bag,before.companion.weapons)
  await order('Trade / Manage')
  const click=(q,opts)=>io.f.locator(q).first().click({timeout:4500,...opts})
  for(const item of Object.keys(supplies))await click('[data-padd='+item+']',{modifiers:['Shift']})
  await click('#b21-offer')
  await io.shot('01-issued')
  await click('#b21-done')
  await io.idle()
  const worn=['Combat','huntingRifle',6,true,true,1]
  const issued=(await read()).state.companion
  assert.deepEqual(issued.playerGiven,supplies)
  assert.deepEqual(await check(),worn)
  await io.f.evaluate(()=>{
    const draw=castFrame
    const a=window.issue={walk:[],missing:0}
    const cv=document.createElement('canvas')
    cv.width=cv.height=400
    const probe=cv.getContext('2d',{willReadFrequently:true})
    castFrame=function(g,k,r,id,x,y,...rest){
      const t=state.companion
      if(t&&k===t.skin&&x===t.x&&y===t.y&&t.movingPose){
        if(id!=='huntingRifle/Walk:'+(t.movingPose-1))a.missing++
        else if(!a.walk.includes(id)){
          probe.clearRect(0,0,400,400)
          maleMotion.draw(probe,k,r,id,200,240,148)
          const rgba=probe.getImageData(0,0,400,400).data
          let n=0
          for(let i=3;i<rgba.length;i+=4)if(rgba[i]>128)n++
          if(n<1000)a.missing++
          a.walk.push(id)
        }
      }
      return draw(g,k,r,id,x,y,...rest)
    }
  })
  await io.room('store',19,13)
  await io.press('Home')
  await io.wait(()=>!followSteps.has(state.companion)&&localRange(player,state.companion)<3.2)
  const path=await io.f.evaluate(()=>[...new Set(issue.walk),issue.missing])
  console.log('walk',path)
  assert(path.length>=7&&path.at(-1)===0)
  await io.shot('02-walk')
  await io.exit('square','square')
  await io.quick()
  await p.reload()
  io=await controls(p,engine,snap);await io.idle()
  assert.deepEqual(await check(),worn)
  await io.press('Home')
  await io.shot('03-still-armed')
  pass('Trade, auto-equip, actual rifle gait, different entrance and restart',worn)
  await order('part ways')
  if(await io.f.evaluate(()=>modal.open))await io.press('Escape')
  await io.idle()
  const returned=await read()
  const recovered={...before.bag}
  delete recovered.fmj223
  assert.deepEqual(returned.state.bag,recovered)
  assert.equal(returned.state.weapons.huntingRifle.rounds,6)
  assert.equal(returned.state.weapons.huntingRifle.ammoType,'fmj223')
  assert(!returned.state.companion)
  const left=returned.field.visit.dismissed['dw-lark']
  assert.equal(left.weapon,'pistol')
  assert.deepEqual(left.loot,before.companion.bag)
  await io.exit('yard','yard')
  await hire()
  const hired=(await read()).state
  for(const key of ['skin','weapon','weapons','bag','ac','dt','dr'])
    assert.deepEqual(hired.companion[key],before.companion[key],key)
  assert.deepEqual(hired.bag,recovered)
  assert.equal(hired.weapons.huntingRifle.rounds,6)
  pass('Returned unspent rounds and loans exactly once, only personal property on rehire',left)
},entry)
