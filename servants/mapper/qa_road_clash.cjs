'use strict'
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const {controls,playerDice}=require('./field_driver.cjs')
const exchange=['exchange','against'].includes(process.argv[4])
const seed=Number(process.argv[3]||227403),mode=process.argv[4]==='exchange'?'aid':process.argv[4]||'rescue'
const entry='frontier.html?dev=1&m01=1'
boot(async({p,assert,pass,snap,engine,open,url})=>{
  // Isolate AI dice from cosmetic sounds, viewport refresh and dust.
  // Two repeatable openings. One guard hits before intervention and
  // the other misses so both sides have time to exchange shots.
  const rollSeed=exchange?15834578:27409
  const rolls=initial=>{
    let seed=initial
    const base=roadsideAction
    roadsideAction=(...args)=>{
      const old=Math.random
      try{
        Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
        return base(...args)
      }finally{Math.random=old}
    }
  }
  await p.addInitScript('if(location.pathname.endsWith("playtest.html"))addEventListener("DOMContentLoaded",()=>('+rolls.toString()+')('+rollSeed+'))')
  const d=await district(p,snap)
  await d.ev(rolls,rollSeed)
  await d.pick(/^Take /);await d.still()
  const key=k=>p.keyboard.press(k),click=s=>p.locator(s).first().click()
  // A post-auction marksman with a loaded pistol. Book through the real survey.
  await d.ev(ap=>{
    state.story.act1Outcome='scandal';state.caps=77
    Object.assign(state.bag,{pistol:1,ammo:3})
    equip(state,'pistol',0);state.active=0;state.profile.skills.smallGuns=135
    Object.assign(weaponState('pistol'),{rounds:10,ammoType:ap?'ammoAP':'ammo',gunMode:1})
  },mode==='limb'||mode==='aid')
  await p.evaluate(seed=>{const a=frontierTrial;a.testWire();a.active.road.seed=seed},seed)
  const trip=async(to)=>{
    await key('F2');await click('#survey [data-post="'+to+'"] text')
    await click('#go');await click('#coverMiles')
    await p.waitForFunction(()=>!frontierTrial.active.road.trip||frontierTrial.active.road.trip.calls.some(c=>['warned','at'].includes(c.state)),null,{timeout:60000})
    const r=await p.evaluate(()=>frontierTrial.active.road)
    pass('Ticket',r.trip||r.at)
    return r.trip
  }
  const first=await trip('gecko')
  if(first.calls[0].bypass)await key('F6')
  await require('./stop_driver.cjs')(p)
  const spotted=first.calls[0].bypass?100-first.calls[0].detection.skill:0
  await p.waitForFunction(()=>window.frontierTrial?.field?.map.range&&!document.querySelector('#road').open,null,{timeout:60000})
  const io=await controls(p,engine,snap),f=io.f
  const read=()=>f.evaluate(()=>({
    hp:state.hp,ammo:state.rounds,turn:state.combat.turn,round:state.combat.round,live:inBattle(),ap:state.combat.ap,
    xp:state.xpEarned,gear:handAction(state),last:state.history.slice(-3),cursor:yardMode16,
    cast:getZoneHumanCombatants().map(t=>({id:t.id,hp:t.hp,ammo:t.rounds,dead:t.dead,r:localRange(t,player),
      hostile:t.hostile,slow:t.slow,broke:t.breaking,out:t.withdrawn,aid:t.aided,
      line:!window.traceChannel(player,t,'shot'),loot:t.loot}))
  }))
  await f.evaluate(()=>{
    const original=roadsideAction
    window.injurySteps=[]
    roadsideAction=(e,...args)=>{
      const ap=state.combat.enemyAP
      const result=original(e,...args)
      if(e.slow&&state.combat.action?.kind==='npcMove'&&state.combat.action.attacker===e)
        injurySteps.push(ap-state.combat.enemyAP)
      return result
    }
  })
  const ready=async()=>{await io.wait(()=>!inBattle()||canManage(),null,95000);await io.frames(4)}
  await ready()
  let q=await read()
  pass('Entry',q)
  if(exchange)assert(q.cast[0].ammo===2&&q.cast[2].ammo===2&&!q.cast[2].broke)
  await snap('entry')
  const attack=async(id,part)=>{
    if(!await f.evaluate(()=>yardMode16==='attack'||field.classList.contains('attack-mode')))await f.locator('#slot').click()
    await io.click(id,false)
    await io.frames(3)
    pass('Selection',await f.evaluate(()=>[yardMode16,state.combat.target?.id,state.history.slice(-1),modal.className]))
    await f.locator('[data-part="'+part+'"]').click()
    await io.wait(()=>!modal.open&&!gate18&&!state.combat.action&&!motion20,null,40000)
    await ready()
    q=await read()
    pass('Shot',q)
  }
  const victim=q.cast[['against','retreat'].includes(mode)?0:mode==='brood'?2:3]
  if(mode==='brood'){
    const record=await f.evaluate(id=>{
      const t=getNpcCombatant(id),a=getZoneHumanCombatants()[0]
      const cells=[...Array(6).keys()].map(row=>[0,.12,.36,.7,2].map(fallT=>{
        const d=districtPose31({...t,dead:true,fallT},row)
        return d.frame?.every(Number.isFinite)
      }))
      return {young:t.young,hp:t.maxHP,ap:t.apMax,scale:t.scale,adult:a.scale,
        height:adultGround31*adultScale31()*t.scale,occupied:!freeGround(t.cell,player),
        xp:t.xp,loot:t.loot,frames:cells.flat().filter(Boolean).length}
    },victim.id)
    pass('Young scorpion',record)
    assert(record.young&&record.scale===.52&&record.adult===.85&&record.occupied&&record.frames===30)
  }
  const dice=await f.evaluate(([id,aid])=>{
    const t=getNpcCombatant(id),m=mode18('pistol',t)
    for(let k=1;k<=20000;k++){
      let s=k
      const hit=weaponStrike(m,'leftLeg',state.profile,()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296),t)
      if(hit.effect==='slow'&&hit.damage<t.hp&&(aid?hit.damage===10:hit.damage>=t.hp*.65))return [k,hit]
    }
    return [1]
  },[victim.id,mode==='aid'])
  pass('Dice fixture',dice)
  await playerDice(f,dice[0])
  await attack(victim.id,mode==='brood'?'carapace':'leftLeg')
  if(mode==='limb'||mode==='aid')assert(q.cast[3].slow&&q.cast[3].hp>0)
  if(mode==='brood'){
    assert(q.cast[2].dead&&q.xp===spotted+7)
    await io.frames(20)
  }
  await snap('impact')
  for(let i=0;i<6&&q.live;i++){
    await key('Space');await io.wait(r=>!inBattle()||state.combat.round>r||state.hp<=0,q.round,110000)
    await ready()
    q=await read();pass('Round',q)
    if(!q.live||q.hp<=0)break
    if(mode==='aid'&&!i){
      const raider=q.cast[2]
      if(!raider.line){
        const step=await f.evaluate(id=>{
          const t=getNpcCombatant(id)
          const cell=player.cell.near.find(c=>freeGround(c,null)&&!window.traceChannel(player,c,'move')&&
            !window.traceChannel(c,t,'shot')&&!window.traceChannel(c,t,'sight'))
          return cell&&{cost:1,cell:[cell.col,cell.row]}
        },raider.id)
        pass('Clear lane',step)
        assert(step)
        await io.flank(step,raider.id)
      }
      await attack(raider.id,'leftLeg')
      await snap('second-leg')
      continue
    }
    const mark=q.cast.find(t=>t.hostile&&!t.dead&&t.line&&!t.broke)
    if(mark)await attack(mark.id,mode==='brood'?'carapace':'torso')
    if(!q.cast.some(t=>t.hostile&&!t.dead)){await key('Enter');await io.frames(5);q=await read()}
  }
  await snap('outcome')
  pass('Outcome',q)
  if(mode==='aid'){
    const steps=await f.evaluate(()=>injurySteps)
    pass('Slowed steps',steps)
    assert(steps.length&&steps.every(n=>n===2))
  }
  if(mode==='against')assert(q.cast[0].dead&&!q.cast[2].hostile&&q.xp===spotted)
  if(mode==='retreat')assert(!q.live&&q.cast[0].out&&q.cast[0].hp===4&&q.cast[0].slow&&
    !q.cast[0].dead&&!q.cast[2].hostile&&q.xp===spotted)
  if(!['rescue','aid'].includes(mode))return
  assert(!q.live&&q.cast.some(t=>t.broke&&!t.dead&&t.id.endsWith('-2')))
  const body=q.cast.find(t=>t.dead&&Object.keys(t.loot).length)
  assert(body)
  await io.use(body.id)
  await snap('search')
  await f.locator('[aria-label="Take All"]').click()
  await io.frames(4)
  if(await f.evaluate(()=>modal.open))await key('Escape')
  await io.idle()
  const loot=await read();pass('After search',loot)
  assert(!Object.values(loot.cast.find(t=>t.id===body.id).loot).some(n=>n))
  await io.use(q.cast[1].id)
  pass('Survivor',await f.locator('#modal').innerText())
  assert.match(await f.locator('#modal').innerText(),/off the manifest/)
  await snap('thanks')
  await io.pick('Step away')
  await io.idle()
  const end=await f.evaluate(()=>mapperSession.map.trailEnds[0])
  await io.walk(...end)
  await key('F6')
  pass('Saved',await p.evaluate(()=>frontierTrial.repo.unpack(JSON.stringify(frontierTrial.record())).field.visit.here))
  const original=await p.evaluate(()=>frontierTrial.record())
  p=await open({},true)
  await p.goto(new URL(entry,url).href)
  await p.waitForFunction(()=>window.frontierTrial?.field?.map.range&&!document.querySelector('#road').open,null,{timeout:90000})
  await engine(p)
  const restarted=await p.evaluate(()=>frontierTrial.record())
  assert.deepEqual(restarted.road.trip,original.road.trip)
  const actors=v=>v.field.visit.regions[v.field.visit.here].actors
  assert(actors(restarted)[body.id].dead)
  assert.deepEqual(actors(restarted)[body.id].loot,actors(original)[body.id].loot)
  assert.equal(restarted.state.xpEarned,original.state.xpEarned)
  pass('Restart retained searched body and ticket',JSON.stringify(restarted).length)
  await key('F2');await click('#leaveStop');await click('#coverMiles')
  await p.waitForFunction(()=>!frontierTrial.active.road.trip,null,{timeout:60000})
  assert.equal(await p.evaluate(()=>frontierTrial.active.road.at),'gecko')
  const second=await trip('city')
  if(second)assert.notEqual(first.calls[0].family,second.calls[0].family)
  else{
    const later=await trip('gecko')
    assert.equal(later.calls[0].family,'surrounded')
  }
},entry,true)
