'use strict'
// P18.06. Only the departure sheet and player attack stream are fixtures.
// Road selection, meeting place, reaction, exit, goods and trip clock are live.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const {controls,playerDice}=require('./field_driver.cjs')
const mode=process.argv[3]||'quiet',quiet=mode==='quiet',flee=mode==='flee'
boot(async({p,assert,pass,snap,engine})=>{
  assert(['quiet','flee','victory'].includes(mode))
  const d=await district(p,snap)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{
    state.story.act1Outcome='scandal';state.caps=100
    Object.assign(state.bag,{meatJerky:3,pistol:1,ammo:20})
    equip(state,'pistol',0);state.active=0
    Object.assign(state.profile.skills,{smallGuns:140,outdoorsman:70})
    Object.assign(weaponState('pistol'),{rounds:10,ammoType:'ammo',gunMode:0})
  })
  await p.evaluate(seed=>{
    const a=frontierTrial
    a.testWire()
    a.active.road.seed=seed
  },quiet?227420:227407)
  const read=()=>p.evaluate(()=>{
    const a=frontierTrial,s=a.live.state,r=a.active.road
    return {caps:s.caps,xp:s.xpEarned||0,minutes:s.clockMin,jerky:s.bag.meatJerky,at:r.at,trip:r.trip}
  })
  const key=k=>p.keyboard.press(k),click=s=>p.locator(s).first().click()
  const before=await read()
  await key('F2');await click('#survey [data-post="gecko"] text')
  if(quiet)await click('[data-mode="freight"]')
  await click('#go');await click('#coverMiles')
  await p.waitForSelector('#enterStop')
  const {trip:t}=await read(),c=t.calls[0]
  pass(mode+' at meeting',t)
  assert(c.bypass&&c.detection.paid&&t.done===c.due&&t.calls.length===1)
  await require('./stop_driver.cjs')(p)
  const io=await controls(p,engine,snap),f=io.f
  await io.idle()
  const end=await f.evaluate(e=>mapperSession.map.trailEnds[+e],c.east)
  const at=await io.read()
  assert.deepEqual(at.at,end)
  assert.equal(at.cash,before.caps-t.fare)
  assert.equal(at.minute,before.minutes+t.done)
  assert.equal(at.bag.meatJerky,3)
  assert.equal(at.xp,before.xp+30)
  if(quiet){
    assert.equal(t.fare,8)
    assert.equal(at.id,'trail-inspection')
    assert(!at.combat)
  }else{
    assert.equal(c.family,'steam')
    const info=await f.evaluate(flee=>{
      const cast=getZoneHumanCombatants()
      const t=cast.find(a=>!mapperSession.sides.spec(a).bystander)
      const m=mode18('pistol',t)
      let seed
      for(let i=1;i<=50000;i++){
        let k=i
        const hit=weaponStrike(m,'body',state.profile,()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296),t)
        if(flee?hit.damage>0&&hit.damage<t.hp&&!hit.effect:hit.damage>=t.hp){seed=i;break}
      }
      return {id:t.id,r:localRange(t,player),hp:t.hp,seed,clear:!window.traceChannel(player,t,'shot'),
        path:weaponApproachPath2274(m,t)?.length,cast:cast.map(a=>[a.name,a.hp,a.hostile])}
    },flee)
    pass('Approach',info)
    assert(info.seed&&info.clear)
    await playerDice(f,info.seed)
    await f.evaluate(id=>attackTarget(false,getNpcCombatant(id)),info.id)
    await io.wait(()=>canManage()&&!state.combat.action&&!gate18&&!motion20,null,45000)
    await io.frames(8)
    const after=await f.evaluate(id=>{
      const t=getNpcCombatant(id)
      return {hp:t.hp,xp:state.xpEarned,dead:t.dead,ammo:state.rounds,live:inBattle(),
        r:localRange(t,player),breakable:canBreakContact(),last:state.history.slice(-3)}
    },info.id)
    pass('Shot',after)
    assert.equal(after.ammo,9)
    if(flee){
      assert(after.live&&after.hp>0&&after.hp<info.hp&&!after.dead)
      // The crossing can be inside sight range. Pay for a usable path to
      // cover or to the edge of detection before trying to end combat.
      if(!after.breakable){
        const away=await f.evaluate(id=>{
          const t=getNpcCombatant(id),c=state.combat
          const choices=[]
          for(const cell of activeGrid()){
            if(!freeGround(cell,null)||localRange(cell,player)>c.ap)continue
            const distance=localRange(t,cell)
            if(distance<=10&&(distance<=3||seesIncident(t,cell,10)))continue
            const path=accessiblePath(player.cell,cell)
            if(path.length&&path.length*moveStepCost2274()<=c.ap)choices.push(path)
          }
          const path=choices.sort((a,b)=>a.length-b.length)[0]
          if(!path)return
          const steps=path.map(q=>[q.col,q.row])
          moveCombat(path)
          return steps
        },info.id)
        pass('Paid retreat',away)
        assert(away?.length)
        await io.wait(()=>canManage()&&!player.moving)
      }
      assert(await f.evaluate(()=>canBreakContact()))
    }else assert(after.dead&&after.xp===at.xp+16)
    if(after.live)await key('Enter')
    await io.idle()
    const outcome=await io.read()
    assert(!outcome.combat)
    assert.equal(outcome.xp,at.xp+(flee?0:16))
    if(flee)assert(await f.evaluate(id=>getNpcCombatant(id).watch,info.id))
    if(outcome.at.join()!==end.join())await io.walk(...end)
  }
  await key('F2');await click('#leaveStop')
  await p.waitForFunction(()=>frontierTrial.active.road.trip.calls[0].state==='past')
  const left=await read()
  assert.equal(left.trip.done,t.done)
  assert.deepEqual(left.trip.calls[0].detection,c.detection)
  assert.equal(left.caps,before.caps-t.fare)
  await click('#coverMiles')
  await p.waitForFunction(()=>!frontierTrial.active.road.trip,null,{timeout:60000})
  const arrived=await read()
  assert.equal(arrived.at,'gecko')
  assert.equal(arrived.minutes,left.minutes+t.minutes-t.done)
  for(const k of ['xp','caps','jerky'])assert.equal(arrived[k],left[k])
  assert.equal(arrived.jerky,before.jerky)
  pass(mode+' retained original crossing, fare, remaining minutes and cargo',{end,left,arrived})
},'frontier.html?dev=1&m01=1')
