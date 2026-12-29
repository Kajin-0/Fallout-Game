'use strict'
// Unmodified road and combat dice. Stage only the travel prerequisites,
// departure site and road seed. All actions use player keyboard and pointer.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const {controls}=require('./field_driver.cjs')
const patrol=process.argv[3]==='patrol',shipped=process.argv[3]==='launch'
boot(async({p,engine,pass,snap,assert})=>{
  const d=await district(p,snap)
  await d.pick(/^Take /);await d.still()
  const key=k=>p.keyboard.press(k),click=s=>p.locator(s).first().click()
  if(shipped){
    assert(await p.evaluate(()=>!window.frontierTrial))
    await d.frames(6)
    const info=await d.ev(()=>[ACTIVE_ZONE_ID,audio.bank?.clips?.size,audio.bank?.message,!!window.actorTakes,inBattle(),state.hp,audio.bank?.extras32?.size])
    await d.ev(async()=>{
      const ids=['locked','unlock','lockerOpen','lockerClose']
      for(const k of ids)if(!audio.bank.valid(audio.bank.clips.get(k)))throw Error('Missing '+k)
    })
    await snap('stock')
    pass('M01 launcher, private effects, registered poses and combat status',info)
    assert(info[0]==='processingGate'&&info[1]===82&&info[6]===4&&info[3]&&!info[4])
    return
  }
  await d.ev(()=>{state.story.act1Outcome='scandal';state.caps=77})
  const dest=patrol?'klamath':'gecko'
  await p.evaluate(async({patrol,dest})=>{
    const a=frontierTrial
    a.testWire()
    const r=a.active.road
    r.seed=patrol?227499:227454
    if(patrol){
      r.known.den=r.known[dest]=true
      r.visits.den=1
      await a.enter(a.root.routes.sites.den.map,'den')
    }
  },{patrol,dest})
  if(patrol)await engine(p)
  await key('F2')
  await click('#survey [data-post="'+dest+'"] text');await click('#go');await click('#coverMiles')
  await p.waitForFunction(()=>frontierTrial.active.road.trip?.calls.some(c=>['warned','at'].includes(c.state)),null,{timeout:52000})
  const trip=await p.evaluate(()=>frontierTrial.active.road.trip)
  pass('Booked',trip)
  assert.equal(trip.calls[0].family,patrol?'patrol':'pursuit')
  const at=Date.now()
  await require('./stop_driver.cjs')(p)
  await p.waitForFunction(()=>frontierTrial.field?.map.range&&!document.querySelector('#road').open,null,{timeout:60000})
  const io=await controls(p,engine,snap)
  const f=io.f
  pass('Activation ms',Date.now()-at)
  const cast=await f.evaluate(()=>{
    const log=window.actions=[],orig=roadsideAction,effects=audio.play
    window.cues=[]
    audio.play=function(k,...args){window.cues.push(k);return effects.call(this,k,...args)}
    roadsideAction=(e,...args)=>{
      const ap=state.combat.enemyAP
      const result=orig(e,...args)
      const c=state.combat,a=c.action
      if(a?.attacker===e&&['npcShoot','npcPunch'].includes(a.kind))
        log.push([e.name,a.kind,ap-c.enemyAP,e.cell.near.includes(player.cell),!!window.traceChannel(e,player,'interact'),a.pending.damage])
      return result
    }
    return getZoneHumanCombatants().map(t=>[t.id,t.name,t.hp,t.weapon,t.hostile])
  })
  pass('Roster',cast)
  await snap('arrival')
  if(!await f.evaluate(()=>inBattle()))await io.click(cast[0][0],false)
  await io.wait(()=>inBattle())
  const turns=[]
  for(let i=0;i<7;i++){
    await io.wait(()=>canManage()||state.hp<=0,null,90000)
    const q=await f.evaluate(()=>[inBattle(),state.combat.round,state.hp,state.history.slice(-2),actions,cues])
    pass('Turn',q)
    if(i&&(!q[0]||q[2]<=0||!patrol&&q[4].some(a=>a[5])))break
    await key('Space')
    const start=Date.now()
    await io.wait(n=>!inBattle()||state.hp<=0||state.combat.round>n,q[1],100000)
    turns.push(Date.now()-start)
  }
  pass('Wall-clock responses ms',turns)
  const all=await f.evaluate(()=>actions)
  if(!patrol){
    assert(all.some(a=>a[0]==='Feral dog'&&a[5]>0))
    assert(all.every(a=>a[2]===3&&a[3]&&!a[4]))
  }else assert(all.some(a=>a[1]==='npcShoot'))
  await io.frames(12)
  await snap('contact')
},shipped?'frontier.html?m01=1':'frontier.html?m01=1&dev=1')
