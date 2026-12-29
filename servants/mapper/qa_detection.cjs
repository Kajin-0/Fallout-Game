'use strict'
// Post-Auction fixture. Only the initial story, caps, search skill and seed
// are staged. Delay one handoff to inspect an interrupted autosave. Never
// override selection, detection, map entry, XP, clocks or combat.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {controls}=require('./field_driver.cjs')
const mode=process.argv[3]||'miss'
boot(async({p,open,engine,snap,pass,assert,launchURL})=>{
  const success=['accept','decline'].includes(mode),forced=mode==='dispatch',freight=mode==='freight'
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(({success,forced})=>{
    state.story.act1Outcome='scandal'
    state.caps=100
    state.profile.skills.outdoorsman=forced?150:success?70:15
    if(!success&&!forced){
      const q=player.cell.near.find(c=>freeGround(c,player))
      state.companion={id:'fixture',name:'Escort',skin:'Jacket',hp:24,maxHP:24,ac:6,dt:0,dr:0,
        bag:{},tactic:'aggressive',weapon:null,zoneId:ACTIVE_ZONE_ID,cell:q,x:q.x,y:q.y,dir:1}
    }
  },{success,forced})
  await p.evaluate(({forced,freight,success})=>{
    const a=frontierTrial
    a.testWire()
    a.active.road.seed=freight?227420:227408
    if(forced)a.active.road.events.rider=true
    if(!success){
      const entry=a.enterCall
      a.enterCall=c=>new Promise(resolve=>{window.releaseCrossing=()=>resolve(entry(c))})
    }
  },{forced,freight,success})
  const click=s=>p.locator(s).first().click()
  const key=k=>p.keyboard.press(k)
  const get=()=>p.evaluate(()=>{
    const a=frontierTrial,s=a.live.state,t=a.active.road.trip
    return {c:t?.calls[0],time:s.clockMin,xp:s.xpEarned||0,caps:s.caps,done:t?.done,fare:t?.fare,
      at:a.active.road.at,score:a.live.skill('outdoorsman')}
  })
  const restart=async()=>{
    p=await open({},true)
    await p.goto(launchURL)
    await p.waitForFunction(()=>window.frontierTrial?.active,null,{timeout:75000})
  }
  const before=await get()
  await key('F2');await click('#survey [data-post="gecko"] text')
  if(freight)await click('[data-mode="freight"]')
  assert(!/Acquisition|Dispatch rider/.test(await p.locator('#route').innerText()))
  await click('#go');await click('#coverMiles')
  const due=await get(),c=due.c
  assert.equal(c.id,forced?'courier':'inspection')
  assert.equal(c.bypass,success)
  assert.equal(c.state,'warned')
  assert.equal(due.done,c.due)
  assert.equal(due.time,before.time+c.due)
  assert.equal(due.caps,before.caps-due.fare)
  assert.equal(due.fare>0,freight)
  assert.equal(due.xp-before.xp,success?30:0)
  assert.equal(c.detection.kind,forced?'dispatch':'roll')
  assert.equal(c.detection.roll,forced?undefined:freight?37:54)
  const noTrail=async()=>assert.equal(await p.locator('#falseTrail,#takeFlank,#halt,#coverMiles,#resumeTrip').count(),0)
  await noTrail()
  if(success){
    await snap('choice',p)
    await key('Escape');await key('F2')
    await require('./survey_driver.cjs')({p}).tap(729,214)
    await key('F6');await key('F7');await click('#close')
    await click('#roadLog');await click('#roadLog')
    assert.deepEqual(await get(),due)
    await restart()
    await p.waitForSelector('#passStop')
    assert.deepEqual(await get(),due)
    await noTrail()
    if(mode==='decline'){
      await p.locator('#passStop').focus();await key('Enter')
      const gone=await get()
      assert.equal(gone.c.state,'past')
      for(const k of ['time','caps','done','xp'])assert.equal(gone[k],due[k])
      await key('F6');await restart()
      assert.deepEqual(await get(),gone)
      await click('#coverMiles')
      await p.waitForFunction(()=>frontierTrial.active.road.at==='gecko'&&!frontierTrial.active.road.trip,null,{timeout:60000})
      const end=await get()
      assert.equal(end.time,before.time+1440)
      assert.equal(end.xp,due.xp)
      return pass('Keyboard decline, saved before and after, one XP receipt and on-time arrival',end)
    }
    await click('#enterStop')
  }else{
    await p.waitForFunction(()=>!!window.releaseCrossing)
    for(const k of ['Escape','F2','F6','F7',' ','Enter'])await key(k)
    await require('./survey_driver.cjs')({p}).tap(729,214)
    await noTrail()
    assert.equal(await p.locator('#saves[open],#passStop,#enterStop').count(),0)
    assert(!/Acquisition|Dispatch rider|tracking|scout/i.test(await p.locator('#route').innerText()))
    assert.deepEqual(await get(),due)
    const denied=await p.evaluate(()=>{
      try{frontierTrial.leaveEdge(frontierTrial.active.road.trip.calls[0]);return false}catch{return true}
    })
    assert(denied)
    await snap('crossing',p)
    if(freight)await p.evaluate(()=>releaseCrossing())
    else await restart()
  }
  await p.waitForFunction(()=>frontierTrial.field&&!document.querySelector('#road').open,null,{timeout:75000})
  const io=await controls(p,engine,snap),q=await io.read()
  assert.equal(q.id,'trail-'+c.id)
  assert(!q.combat)
  const field=await get()
  assert.deepEqual(field,{...due,c:{...c,state:'at'}})
  const end=await io.f.evaluate(e=>mapperSession.map.trailEnds[+e],c.east)
  assert.deepEqual(q.at,end)
  if(!success&&!forced)assert(await io.f.evaluate(()=>{
    const ally=state.companion
    return ally.id==='fixture'&&ally.hp===24&&ally.zoneId===ACTIVE_ZONE_ID&&ally.cell!==player.cell
  }))
  await snap('arrived',p)
  pass('Ticket and arrival · '+mode,{field,at:q.at,combat:q.combat})
},'frontier.html?m01=1&dev=1',true)
