'use strict'
// Staged morning and afternoon arrivals. Give only the skill and weapon
// rolls a reproducible stream. Send clicks through the actual game frame.
const {boot}=require('./checks.cjs')
const {studio,entry}=require('./settlement_driver.cjs')
const {playerDice}=require('./field_driver.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx
  const {site,read,resume}=await studio(ctx)
  let io=await site('yard','wells',{minute:4320+570})
  const facts=()=>io.f.evaluate(()=>{
    const s=mapperSession,t=getNpcCombatant('dw-socket'),w=getNpcCombatant('dw-brass')
    return {at:[t.cell.col,t.cell.row],money:t.caps,wrench:t.loot.wrench,
      report:s.area.reports||{},guard:w.hostile,range:localRange(t,w),standing:s.visit.standing,
      heat:state.story.heat,karma:state.story.karma||0,shut:s.closing(s.map.actors.find(a=>a.id===t.id)),vc:state.story.rep?.vaultCity,action:state.combat.action?.kind,
      minute:state.clockMin,rounds:state.rounds,alert:getLivingHostiles().map(u=>u.id)}
  })
  try{
    await io.room('bay',11,22)
    await io.f.evaluate(()=>{
      const dice=combatDice2274
      combatDice2274=(key,rng)=>dice(key,key==='steal/move'?()=>.997:key==='steal/notice'?()=>0:rng)
    })
    const before=await facts()
    await io.press('3');await io.click('dw-socket')
    await io.f.locator('button[data-side="1"][data-loot=wrench]').click()
    await io.idle()
    const got=await facts()
    assert.equal(got.report['dw-socket'].account.kind,'pocket')
    assert.equal(got.report['dw-socket'].shut,got.report['dw-socket'].account.at+120)
    assert.match(got.shut,/Shutters down/)
    assert.equal(got.karma,before.karma-1)
    assert.equal(got.wrench,1);assert.equal(got.heat,before.heat);assert.equal(got.vc,before.vc)
    assert.equal(got.standing.families,-1);assert(!got.guard)
    await io.shot('caught')
    const account=await read()
    io=await resume(account)
    const restored=await facts()
    assert.deepEqual(restored.report,got.report)
    assert.equal(restored.shut,got.shut);assert.equal(restored.wrench,got.wrench)
    assert.equal(restored.karma,got.karma)
    await io.wait(()=>mapperSession.area.reports['dw-socket'].account.sent,undefined,27000)
    const reported=await facts()
    assert(reported.range<=2.5&&reported.guard)
    assert.deepEqual(reported.standing,got.standing)
    await io.shot('report')
    pass('Physical theft attempt, shop closed, portable reload and report made on foot',
      [got.at,reported.at,reported.range,reported.report['dw-socket']])

    io=await site('yard','wells',{minute:4320+980,bag:{pistol:1}})
    await io.f.evaluate(async()=>{
      equip(state,'pistol',0);state.active=0;weaponState('pistol').rounds=8
      await mapperBanks.ensure(state,mapperSession.map.actors)
      renderSlot()
    })
    await playerDice(io.f,227412)
    const armed=await facts()
    await io.f.locator('#slot').click()
    await io.frames(3);await io.click('dw-tithe',false)
    await io.wait(()=>mapperSession.area.reports?.['dw-brass']?.account,undefined,7000)
    const hit=await facts()
    await io.shot('assault')
    assert.equal(hit.standing.toll,-1)
    assert.equal(hit.karma,armed.karma-5)
    assert.equal(hit.heat,armed.heat);assert.equal(hit.vc,armed.vc)
    assert.equal(hit.rounds,armed.rounds-1)
    assert(hit.guard&&hit.report['dw-brass'].account.id==='dw-tithe')
    pass('Actual player attack, observed by armed friend, immediate intervention without charging Vault City',
      {districtHeat:hit.heat,standing:hit.standing,called:hit.alert})
  }catch(e){
    console.log(await facts())
    console.log(await io.read())
    await io.shot('failure')
    throw e
  }
},entry)
