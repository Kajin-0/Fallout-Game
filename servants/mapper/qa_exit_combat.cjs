'use strict'
// Private fixture only. Stage an ordinary post-Auction road ticket, then
// click through the real route and instrument movement and disengagement.
// No changes to the exposure roll or action clock. Use a fixed AP round and
// deterministic damage draw to keep the first foe alive for the replay.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const {controls}=require('./field_driver.cjs')
const seed=Number(process.argv[3]||227454),west=seed===227440,saveTurn=process.argv.includes('--save')
boot(async({p,snap,pass,assert,engine})=>{
  let d=await district(p,snap)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal';state.caps=77})
  if(saveTurn)await d.ev(async()=>{
    Object.assign(state.bag,{smg10:2,ammo:7,ammoAP:3})
    await mapperBanks.ensure(state,[],true,true)
    equip(state,'smg10',0);equip(state,'smg10',1)
    load18('ammo','smg10',0);load18('ammoAP','smg10',1)
    state.active=1;state.maxHP=state.hp=90
    state.profile.skills.smallGuns=200
  })
  await p.evaluate(seed=>{const a=frontierTrial;a.testWire();a.active.road.seed=seed},seed)
  const button=s=>p.locator(s).first().click()
  await d.key('F2');await button('#survey [data-post="gecko"] text')
  await button('#go');await button('#coverMiles');await require('./stop_driver.cjs')(p)
  await p.waitForFunction(()=>window.frontierTrial.field?.map.range&&!document.querySelector('#road').open,null,{timeout:60000})
  let io=await controls(p,engine,snap),f=io.f
  const before=await p.evaluate(()=>frontierTrial.active.road.trip)
  assert.equal(before.calls[0].family,'pursuit')
  assert.equal(before.calls[0].east,!west)
  await io.click([12,14])
  await io.wait(()=>inBattle()&&canManage(),null,65000)
  const read=()=>f.evaluate(()=>({
    hp:state.hp,xp:state.xpEarned,ap:state.combat.ap,free:state.combat.freeMoveAP||0,
    combat:inBattle(),bag:state.bag,hands:state.hands,gear:state.armor,turn:state.combat.turn,
    stamp:state.clockMin,at:[player.cell.col,player.cell.row],events:window.paidExits
  }))
  if(saveTurn){
    const format=()=>f.evaluate(()=>({
      hp:state.hp,stamp:gameTicks2274(),ap:state.combat.ap,round:state.combat.round,
      where:[player.cell.col,player.cell.row],guard:state.combat.guard,
      free:state.combat.freeMoveAP,slot:[0,1].map(h=>[weaponState('smg10',h).rounds,weaponState('smg10',h).ammoType]),
      target:state.combat.target?.id,source:state.combat.damageBy,pending:state.superBacklash,
      inhabitants:getZoneHumanCombatants().map(t=>[t.id,t.x,t.y,t.hp,t.hostile,t.watch,t.rounds])
    }))
    const target=await f.evaluate(()=>{
      const living=getLivingHostiles().filter(t=>!window.traceChannel(player,t,'shot'))
      const foe=living.sort((a,b)=>localRange(player,a)-localRange(player,b))[0]
      if(!foe)throw Error('No clear shot')
      const shoot=weaponStrike
      weaponStrike=(mode,part,profile,rng,target)=>shoot(mode,part,profile,()=>.14,target)
      queueSuperStimpak2274(state,state)
      return foe.id
    })
    if(!await f.evaluate(()=>yardMode16==='attack'))await f.locator('#slot').click()
    await io.click(target,false)
    await io.wait(()=>state.combat.action?.kind==='pistol')
    await io.press('F6')
    const denied=await p.evaluate(()=>[frontierTrial.canSave(),!!frontierTrial.repo.read('quick').record])
    assert.deepEqual(denied,[false,false])
    await io.wait(()=>stableTurn2274())
    const expected=await format()
    assert.deepEqual(expected.slot,[[7,'ammo'],[2,'ammoAP']])
    assert.equal(Object.values(expected.source)[0],'@player')
    assert(await f.evaluate(()=>inBattle()&&state.combat.target.hp>0))
    await io.press('F6')
    await io.frames(4)
    const check=await p.evaluate(()=>{
      const a=frontierTrial,save=a.repo.read('quick')
      if(!save.record)throw Error(document.querySelector('#notice').textContent+' '+save.error)
      const original=JSON.stringify(save.record)
      let count=0
      for(const edit of [c=>c.turn='enemy',c=>c.action={kind:'pistol'},c=>c.targetId='missing',c=>c.turnVersion=98,c=>c.active=false,c=>c.damageBy={missing:"@player"}]){
        const s=JSON.parse(original);edit(s.state.combat)
        try{a.repo.write('quick',s)}catch{count++}
      }
      return [count,JSON.stringify(a.repo.read('quick').record)===original]
    })
    assert.deepEqual(check,[6,true])
    await io.press('F7')
    await p.locator('[data-save="one"]').click()
    assert(await p.evaluate(()=>frontierTrial.repo.read('one').record?.state.combat.active))
    await p.reload()
    await p.waitForFunction(()=>window.frontierTrial?.field?.map.range,null,{timeout:90000})
    io=await controls(p,engine,snap);f=io.f
    await io.wait(()=>stableTurn2274()&&inBattle())
    assert.deepEqual(await format(),expected)
    pass('F6 refused flight, quick and manual save after shot, corrupted writes refused, cold return',expected)
    await snap('reloaded-turn')
  }
  await f.evaluate(()=>{
    const leave=leaveBattle
    window.paidExits=[]
    leaveBattle=(...args)=>{
      paidExits.push({at:[player.cell.col,player.cell.row],ap:state.combat.ap,free:state.combat.freeMoveAP||0,
        edge:exitAtPoint2274(player)?.side,turn:state.combat.turn})
      return leave(...args)
    }
  })
  const start=await read()
  await io.press('F2');await io.frames(8)
  assert(!await p.locator('#road').isVisible())
  assert.deepEqual(await read(),start)
  const goal=async(max=100)=>f.evaluate(([side,n])=>{
    const edge=mapperSession.zone.exits.find(e=>e.side===side)
    return edge.tiles.map(t=>({cell:[t.col,t.row],steps:accessiblePath(player.cell,t).length}))
      .filter(c=>c.steps>0&&c.steps<=n).sort((a,b)=>a.steps-b.steps)[0]
  },[west?'W':'E',max])
  const move=async()=>{
    for(let i=0;i<3&&await f.evaluate(()=>yardMode16!=='move');i++){
      await p.mouse.click(835,458,{button:'right'});await io.frames(4)
    }
    assert(await f.evaluate(()=>yardMode16==='move'))
  }
  await move()
  const target=await goal()
  assert(target)
  if(!west){
    // A controlled last-AP situation. Use the normal command path even
    // for the rejected order, then let the enemy complete its real turn.
    assert(target.steps>1)
    await f.evaluate(()=>{state.combat.ap=1;state.combat.freeMoveAP=0})
    await io.click(target.cell,false)
    await io.frames(5)
    await io.wait(()=>!player.moving)
    const limited=await read()
    assert(limited.combat&&limited.ap===0&&!limited.events.length)
    assert(!await p.locator('#road').isVisible())
    pass('One AP cannot finish the route',limited)
    await io.press('Space')
    await io.wait(()=>state.combat.turn==='enemy')
    const refused=await f.evaluate(()=>{
      const cell=player.cell
      navigate(cell.near[0],'',mapperSession.zone.exits[0])
      return !player.moving&&inBattle()&&!paidExits.length
    })
    assert(refused)
    await io.wait(()=>canManage()&&inBattle(),null,90000)
    pass('Non-player movement refused and normal turn restored')
    await move()
  }
  const active=await read(),exit=await goal(active.ap+active.free)
  assert(exit)
  await io.click(exit.cell,false)
  await p.locator('#road').waitFor({timeout:23000})
  const after=await read()
  assert(!after.combat)
  assert.equal(after.events.length,1)
  const [evt]=after.events
  assert.deepEqual(evt.at,exit.cell)
  assert.equal(evt.turn,'player')
  assert.equal(evt.edge,west?'W':'E')
  assert.equal(active.ap+active.free-evt.ap-evt.free,exit.steps)
  for(const k of ['bag','gear','hands','xp','hp','stamp'])assert.deepEqual(after[k],active[k])
  const past=await p.evaluate(()=>frontierTrial.active.road.trip)
  assert.equal(past.done,before.done)
  assert.equal(past.calls[0].state,'past')
  assert.equal(past.calls[0].stamp,before.calls[0].stamp)
  assert(await f.evaluate(()=>getZoneHumanCombatants().every(t=>!t.dead&&t.hostile&&t.watch)))
  pass('One paid escape, no kill, loot, XP or travel debit',{seed,exit,evt})
  await button('#coverMiles')
  await p.waitForFunction(()=>!frontierTrial.active.road.trip,null,{timeout:65000})
  const landed=await f.evaluate(()=>[mapperSession.map.id,!!exitAtPoint2274(player),inBattle(),hasEngagedHostile()])
  assert.deepEqual(landed,['meter',false,false,false])
  pass('Gecko arrival clear of road combat',landed)
},'frontier.html?m01=1&dev=1')
