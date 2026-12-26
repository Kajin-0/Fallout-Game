'use strict'
const {boot}=require('./checks.cjs'),{entry,studio}=require('./settlement_driver.cjs')
const {playerDice}=require('./field_driver.cjs')
const {district}=require('./district_driver.cjs')
boot(async ctx=>{
  const {p,snap,assert,pass}=ctx
  const {site,read,resume}=await studio(ctx)
  const io=await site('barn','modoc',{bag:{pistol:1,ammo:10,jacket:1},profile:{skills:{smallGuns:75}}})
  const {f,pick,wait,frames,press,idle,click}=io
  const d=await district(p,snap)
  await d.key('i')
  await d.drag('jacket','.inv-armor')
  await d.drag('pistol','[data-hand="0"]')
  await wait(()=>state.armor==='jacket'&&state.hands[0]==='pistol')
  await d.key('i');await idle()
  // Load a normal magazine from the fixture's reserves.
  await press('r');await idle()
  const loaded=await io.read()
  console.log(loaded.weapon,loaded.ammo,loaded.bag.ammo)
  assert(loaded.ammo>=3)
  await io.use('part-slate')
  await pick('Ask the families');await pick('Move the children');await pick('Hold the Highway');await pick('Ring the night')
  await pick('Leave the line');await idle()
  const visibility=()=>f.evaluate(()=>{
    const m=mapperSession.zone.mapper
    return [m.nightCover(player),m.nightCover(m.scene.ids.get('lantern').o),m.nightCover(m.scene.ids.get('slate').o)]
  })
  await press('Home');await frames(10)
  await snap('watch')
  const before=await visibility()
  assert.deepEqual(before.slice(1),[12,0])
  await io.use('part-slate');await pick('Shoot out')
  await pick('Look at the line');await idle()
  const blind=await visibility()
  assert.deepEqual(blind,[12,12,12])
  assert.equal((await io.read()).ammo,loaded.ammo-1)
  await snap('lamp-out')
  pass('Loaded pistol. One round breaks the spotlight. Cover changes in the cone.',{before,blind})
  const pre=await read()
  await io.use('part-slate');await pick('Signal the second')
  const ids=['m-sling','m-pinch']
  const info=()=>f.evaluate(ids=>{
    const c=state.combat
    return {hp:state.hp,ap:c.ap,ammo:state.rounds,round:c.round,live:inBattle(),mode:yardMode16,attacks:state.history.slice(-1),
      actors:ids.map(id=>{
        const a=getNpcCombatant(id)
        return {id,dead:a.dead,xp:a.xpGiven,hp:a.hp,fight:a.hostile,range:localRange(player,a),wall:traceChannel(player,a,'shot')?.id}
      })}
  },ids)
  try{
    await wait(()=>inBattle()&&canManage())
    await playerDice(f,227419)
    await press('Home');await frames(5);await snap('rush')
    let shots=0
    for(let n=0;n<34;n++){
      await wait(()=>canManage()||state.hp<=0||!inBattle())
      const t=await info()
      console.log('shift',n,JSON.stringify(t))
      assert(t.hp>0)
      if(!t.live)break
      const enemy=t.actors.filter(a=>!a.dead).sort((a,b)=>Number(!!a.wall)-Number(!!b.wall)||a.range-b.range)[0]
      if(t.ap<5||!enemy){await press('Space');await frames(6);continue}
      if(!t.ammo){await press('r');await frames(6);continue}
      const ray=await io.lane(enemy.id)
      if(ray.step){await io.flank(ray.step,enemy.id);continue}
      if(ray.wall){await press('Space');await frames(6);continue}
      if(t.mode!=='attack'){
        await f.locator('#field').click({button:'right',position:{x:260,y:240}})
        await frames()
      }
      await click(enemy.id,false)
      await wait(n=>state.rounds<n||!!state.combat.action,t.ammo,3000)
      shots++
      await frames(4)
      if(shots===2)await snap('flank')
      await wait(()=>!state.combat.action||state.hp<=0)
      await frames()
    }
    const t=await info()
    assert(!t.live&&t.actors.every(a=>a.dead&&a.xp))
    await idle()
    await wait(ids=>ids.every(id=>mapperSession.visit.deaths[id]),ids)
    await snap('field')
    const won=await io.read()
    assert.equal(won.xp-pre.state.xpEarned,56)
    pass('Two paid guns dead with both awards and a resolved fight',{hp:t.hp,shots,round:t.round})
    await io.use('part-slate');await pick('Pull them out');await pick('Leave')
    await idle()
    const end=await read()
    assert.equal(end.state.story.modoc_raid,'held')
    const again=await resume(end)
    await again.exit('supper','supper')
    await again.exit('barn','barn')
    const final=await read()
    assert.equal(final.state.xpEarned,end.state.xpEarned)
    assert(ids.every(id=>final.field.visit.deaths[id]))
    pass('Paid defense once on arrival back at the barn',final.state.story.modoc_crew)
  }catch(e){console.log('after',await info());await snap('issue');throw e}
},entry,true)
