'use strict'
const {boot}=require('./checks.cjs')
const {studio,entry}=require('./settlement_driver.cjs')
const {playerDice}=require('./field_driver.cjs')
// One deliberately wounded civilian tests the lethal first-hit ordering.
// The firearm, approach, hit calculation and civilian response are live.
boot(async ctx=>{
  const {assert,pass}=ctx
  const {site,read,resume}=await studio(ctx)
  let io=await site('yard','wells',{minute:4320+570,bag:{pistol:1}})
  const stateOf=()=>io.f.evaluate(()=>{
    const s=mapperSession,t=getNpcCombatant('dw-pail'),m=getNpcCombatant('dw-latch')
    const a=s.map.actors.find(a=>a.id===m.id)
    return {at:[m.x,m.y],hp:t.hp,dead:t.dead,line:!!s.zone.mapper.trace(player,t,'shot'),
      seen:seesIncident(m,t,9),player:seesIncident(m,player,9),xp:state.xpEarned,crime:s.area.reports?.[m.id],
      standing:s.visit.standing,opinion:s.opinion(a),loss:s.closing(a),karma:state.story.karma||0,mode:yardMode16,
      range:localRange(t,player),rounds:state.rounds,active:inBattle(),enemies:getLivingHostiles().map(t=>t.id)}
  })
  try{
    await io.room('store',19,13)
    await io.f.evaluate(async()=>{
      equip(state,'pistol',0);state.active=0;weaponState('pistol').rounds=6
      getNpcCombatant('dw-pail').hp=1
      await mapperBanks.ensure(state,mapperSession.map.actors);renderSlot()
    })
    const before=await stateOf()
    assert(before.player&&before.seen&&!before.line)
    await playerDice(io.f,1974)
    await io.f.locator('#slot').click()
    await io.frames(4)
    await io.click('dw-pail',false)
    await io.wait(()=>getNpcCombatant('dw-pail').dead,undefined,3900)
    const after=await stateOf()
    await io.shot('alarms')
    assert.equal(after.karma,before.karma-25)
    assert.equal(after.standing.families,-3)
    assert.equal(after.crime.lost,'dw-pail');assert.equal(after.crime.account.kind,'killing')
    assert.equal(after.opinion,-5)
    assert.equal(after.xp,before.xp)
    assert(after.loss)
    await io.wait(()=>canManage()||!inBattle())
    const exit=await stateOf()
    if(exit.active&&!exit.enemies.length)await io.press('Space')
    await io.idle()
    const save=await read()
    io=await resume(save)
    const saved=await stateOf()
    assert.equal(saved.karma,after.karma);assert(saved.dead)
    assert.equal(saved.opinion,-5);assert.equal(saved.loss,after.loss)
    await io.shot('return')
    pass('Live first-shot killing, local grief, shop closure, no civilian XP and persistent consequences',
      {before:before.karma,after:saved.karma,shop:saved.loss,opinion:saved.opinion,standing:saved.standing})
  }catch(e){console.log(await stateOf(),(await io.read()).last);await io.shot('error');throw e}
},entry)
