'use strict'
// No editor override, forced draw, replacement deck or test hook in shipping code.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const seed=Number(process.argv[3]||227404)
boot(async({p,assert,pass,snap,file})=>{
  const d=await district(p,snap)
  await d.pick(/^Take /); await d.still()
  const key=k=>p.keyboard.press(k),click=s=>p.locator(s).first().click()
  await key('F2')
  await d.frames(3)
  pass('Start',await d.ev(()=>[ACTIVE_ZONE_ID,state.clockMin,state.hp,state.caps,state.bag]))
  pass('Road access',await p.locator('#notice').innerText())
  assert(!(await p.locator('#road').isVisible()))
  await snap('fresh')
  // Exercise the real travel UI after an Act I outcome, independent of auction dice.
  await d.ev(()=>{state.story.act1Outcome='scandal';state.caps=77})
  await p.evaluate(seed=>{const a=frontierTrial;a.testWire();a.active.road.seed=seed},seed)
  const read=()=>p.evaluate(()=>frontierTrial.active.road)
  pass('Charter',await p.evaluate(()=>[frontierTrial.root.encounters.length,frontierTrial.active.road.known]))
  await key('F2')
  await click('#survey [data-post="gecko"] text')
  await click('#go')
  await click('#coverMiles')
  await p.waitForFunction(()=>!frontierTrial.active.road.trip||frontierTrial.active.road.trip.calls.some(c=>['warned','at'].includes(c.state))||frontierTrial.active.road.trip.done===frontierTrial.active.road.trip.minutes,null,{timeout:45000})
  let r=await read()
  pass('Trip',[seed,r.trip,r.at])
  await snap('road-'+seed)
  if(r.trip?.calls.some(c=>['warned','at'].includes(c.state))){
    if(r.trip.calls[0].bypass)await key('F6')
    if(!r.trip.calls[0].bypass||process.argv.includes('--enter')){
      await require('./stop_driver.cjs')(p)
      await p.waitForFunction(()=>frontierTrial.field?.map.range&&!document.querySelector('#road').open,null,{timeout:40000})
      const f=p.frames().find(f=>f.url().includes('playtest.html'))
      await f.evaluate(()=>new Promise(ok=>setTimeout(ok,900)))
      await snap('entry-'+seed)
      pass('Cast',await f.evaluate(()=>getZoneHumanCombatants().map(t=>[t.id,t.skin,t.hp,t.hostile])))
      if(process.argv.includes('--watch')){
        const report=()=>f.evaluate(()=>{
          const c=state.combat
          return {live:c.active,turn:c.turn,round:c.round,action:c.action?.kind,xp:state.xpEarned,
            crew:getZoneHumanCombatants().map(t=>[t.name,t.hp,t.rounds,t.hostile,t.dead,t.cell.col,t.cell.row]),
            log:state.history.slice(-6)}
        })
        const ready=()=>f.waitForFunction(()=>inBattle()&&canManage(),null,{timeout:55000})
        const before=await report()
        pass('First exchange',before)
        await ready()
        await snap('opening')
        await key('Space')
        await f.waitForFunction(()=>!inBattle()||state.combat.round>=2&&canManage(),null,{timeout:60000})
        const after=await report()
        pass('Watched',after)
        assert.equal(after.xp,before.xp)
        assert(after.crew.every(a=>!a[3]))
        assert(after.crew.some(a=>a[2]<3&&a[2]>=0&&a[0]==='Caravan guard'))
        await snap('watch')
        if(after.live)await key('Enter')
        await f.waitForFunction(()=>!inBattle())
      }
      await key('F6')
      const v=await p.evaluate(()=>{const a=frontierTrial,r=a.repo.unpack(JSON.stringify(a.record()));return [r.field.visit.here,r.road.trip.calls]})
      pass('Checked field save',v)
      await key('F2')
      await click('#leaveStop')
      await click('#coverMiles')
      await p.waitForFunction(()=>!frontierTrial.active.road.trip,null,{timeout:50000})
      pass('Exit',await read().then(r=>[r.at,r.events]))
      assert.equal((await read()).at,'gecko')
    }else if(await p.locator('#passStop').isVisible()){
      await click('#passStop')
      await d.frames(4)
      pass('Skirted',(await read()).events)
    }
  }
},'frontier.html?dev=1&m01=1')
