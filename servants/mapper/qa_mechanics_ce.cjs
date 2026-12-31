'use strict'
// Fixture inventory and wounds only, in an isolated campaign. Operate the
// Pip-Boy, quicksave, reload, equipment menu and drag targets as a player.
const {boot}=require('./checks.cjs')
const {north}=require('./north_driver.cjs')
boot(async ctx=>{
  const {assert,pass,p}=ctx,n=north(ctx)
  let d=await n.desk()
  await d.pick(/^Take /);await d.still()
  const click=selector=>d.f.locator(selector).click()
  const read=()=>d.ev(()=>[state.hp,state.poison,state.clockMin,state.rads,state.radFlush?.length||0])
  const [hp,stamp,rate]=await d.ev(()=>{
    state.hp=state.maxHP-9
    state.poison=4
    state.rads=150
    state.bag.radAway=1
    useItem('radAway')
    openPipBoy21('rest')
    return [state.hp,state.clockMin,healingRate2274()]
  })
  assert.deepEqual(await read(),[hp,4,stamp,125,2])
  await click('[data-rest="1"]')
  assert.deepEqual(await read(),[hp-2,0,stamp+60,125,2])
  await click('[data-rest="2"]')
  assert.deepEqual(await read(),[hp-2+rate,0,stamp+180,75,1])
  pass('One and two hours share one healing interval and two venom events',await read())
  await d.key('Escape');await d.still()
  await n.quick()
  await p.reload()
  d=await n.desk();await d.still()
  const restored=await read()
  assert.deepEqual(restored,[hp-2+rate,0,stamp+180,75,1])
  await d.key('p');await click('[data-ptab="rest"]')
  await click('[data-rest="1"]')
  assert.deepEqual(await read(),[hp-2+rate,0,stamp+240,0,0])
  await click('[data-rest="morning"]')
  assert.equal((await read())[2]%1440,480)
  pass('F6 restored delayed treatment once and the morning alarm stopped at 08:00',await read())
  await d.key('Escape');await d.still()
  const armor=await d.ev(()=>{
    state.bag.power=1
    wear(state,'power')
    const power=[stackWeight('power',1),defenseForType2274(state,'emp').dr,
      radResist2274()-radResist2274({...state,armor:null})]
    wear(state,null)
    delete state.bag.power
    return power
  })
  assert.deepEqual(armor,[42,100,30])
  pass('T-51b weight, EMP resistance and radiation bonus',armor)
  await d.ev(()=>{
    state.active=0
    Object.assign(state.bag,{smg10:1,ammoAP:8})
    delete state.bag.ammo
    Object.assign(weaponState('smg10'),{rounds:3,ammoType:'ammo',gunMode:0})
    renderSlot()
  })
  await d.key('i')
  await d.drag('smg10','[data-hand="0"]')
  await d.wait(()=>handAction(state)==='smg10')
  await d.key('i');await d.still()
  const mag=()=>d.ev(()=>[handAction(state),weaponState().rounds,weaponState().ammoType,
    state.bag.ammo||0,state.bag.ammoAP||0])
  const before=await mag()
  assert.deepEqual(before,['smg10',3,'ammo',0,8])
  await d.key('r');await d.frames()
  assert.deepEqual(await mag(),before)
  await d.key('i')
  await d.drag('ammoAP','[data-hand="0"]')
  assert.deepEqual(await mag(),before)
  const center=async selector=>{
    const r=await d.f.locator(selector).boundingBox()
    assert(r,selector)
    return [r.x+r.width/2,r.y+r.height/2]
  }
  await p.mouse.move(...await center('[data-hand="0"]'))
  await p.mouse.down()
  await d.f.locator('.popup16 button[aria-label="Unload"]').waitFor()
  await p.mouse.move(...await center('.popup16 button[aria-label="Unload"]'))
  await p.mouse.up()
  assert.deepEqual(await mag(),['smg10',0,'ammo',3,8])
  await d.drag('ammoAP','[data-hand="0"]')
  assert.deepEqual(await mag(),['smg10',8,'ammoAP',3,0])
  assert.equal(await d.ev(()=>stackWeight('smg10',1,state)-stackWeight('smg10',1)),1)
  pass('Refused ammo swap, explicit unload, AP reload and loaded weight',await mag())
  await d.key('i');await d.still()
  await n.quick();await p.reload()
  d=await n.desk();await d.still()
  assert.deepEqual(await mag(),['smg10',8,'ammoAP',3,0])
  pass('Loaded magazine and spare ammunition survived F6 and reload')
  await d.ev(()=>{
    Object.assign(state.bag,{ripper:1,megaPowerFist:1,smallCell:55})
  })
  await d.key('i')
  for(const [id,count] of [['ripper',30],['megaPowerFist',25]]){
    await d.drag(id,'[data-hand="0"]')
    await d.wait(k=>handAction(state)===k,id)
    await d.drag('smallCell','[data-hand="0"]')
    await d.wait(n=>weaponState().rounds===n,count)
    const info=await d.ev(()=>[mode18().thrust,weaponState().ammoType,stackWeight(handAction(state),1,state)-stackWeight(handAction(state),1)])
    assert.deepEqual(info,[true,'smallCell',3])
    pass('Melee reach and loaded cell weight for '+id,info)
  }
  await d.key('i');await d.still()
  const q=await n.quick()
  assert.deepEqual([q.state.weapons.ripper.rounds,q.state.weapons.megaPowerFist.rounds,q.state.bag.smallCell||0],[30,25,0])
  pass('Both powered weapons saved with 55 total charges')
},'frontier.html?m01=1')
