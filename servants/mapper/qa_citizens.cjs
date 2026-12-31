'use strict'
// Installed M01. These are isolated state fixtures. The checkpoint, arrest,
// escrow, release, door and save handlers are the actual campaign handlers.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {north}=require('./north_driver.cjs')
boot(async ctx=>{
  const {assert,pass,p}=ctx
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  const check=async to=>d.ev(to=>{
    const ok=checkZoneExitAccess({to})
    if(modal.open)hide()
    return ok
  },to)
  assert.equal(await check('vcDowntown'),false)
  await d.ev(()=>{state.bag.downtownPass=1})
  assert.equal(await check('vcDowntown'),true)
  await d.ev(()=>{state.story.passRevoked=true})
  assert.equal(await check('vcDowntown'),false)
  pass('No papers, valid pass and revocation')
  await d.ev(()=>{
    Object.assign(state.story,{passRevoked:false,heat:8})
    state.bag.pistol=1
    state.caps=110
    checkZoneExitAccess({to:'vcDowntown'})
  })
  await d.pick(/Submit to arrest/)
  await d.pick(/Assess Cell B/)
  await d.still()
  assert(await d.ev(()=>ACTIVE_ZONE_ID==='vcDowntown'&&state.story.imprisoned&&state.story.passRevoked&&
    !state.bag.pistol&&state.correctionsStock.pistol===1&&!state.bag.downtownPass))
  assert(await d.ev(()=>{
    const m=SERVANTS_ZONES.vcDowntown.mapper,s=m.scene
    const woman=s.at(getNpcCombatant('prisonerJora'))
    return player.cell.col===135&&player.cell.row===111&&woman.col===134&&woman.row===110&&
      s.ids.has('survey-94372')&&!s.cells.includes(player.cell)&&!s.cells.includes(woman)&&
      s.cells.includes(s.at(getNpcCombatant('correctionsGuard')))
  }))
  pass('The prisoner and the arrest landing share Cell B behind the solid field')
  await north(ctx).quick('custody')
  await p.reload()
  d=await district(p)
  await d.still()
  assert(await d.ev(()=>state.story.imprisoned && state.story.passRevoked &&
    player.cell.col===135 && player.cell.row===111 && state.correctionsStock.pistol===1 &&
    !state.bag.pistol && SERVANTS_ZONES.vcDowntown.mapper.scene.ids.has('survey-94372')))
  pass('Restored detention uses the surveyed bunk room and retains the sealed property')
  for(const id of ['vcCouncil','outerCourtyard','vcGarden','vcMaintenance'])assert.equal(await check(id),false)
  await d.ev(()=>runZoneAction('vcDowntown','correctionsGuard'))
  await d.pick(/hundred caps/)
  await d.pick(/Step out of Cell B/)
  await d.still()
  assert(await d.ev(()=>!state.story.imprisoned&&state.story.correctionsArmoryOpen&&
    state.caps===10&&state.correctionsStock.pistol===1))
  await d.wait(()=>{
    const m=SERVANTS_ZONES.vcDowntown.mapper
    return !m.scene.ids.has('survey-94372')&&m.scene.cells.includes(player.cell)
  })
  pass('Warrant, Cell B, locked travel, separate property and paid release')
  assert.equal(await check('vcVault8'),false)
  await d.ev(()=>{state.bag.vault8Pass=1})
  assert.equal(await check('vcVault8'),true)
  for(const id of ['vcAmenities','vcAllocation','vcMaintenance'])assert.equal(await check(id),false)
  assert.equal(await check('vcGarden'),true)
  await d.ev(()=>{state.story.heat=0})
  const result=await d.ev(()=>{
    const z=SERVANTS_ZONES.vcDowntown,m=z.mapper
    if(z.zoneActors.filter(a=>a.id==='valerieMech').length!==1 ||
      z.zoneProps.maintenanceDoor || !z.zoneProps.maintTerminal || !z.zoneProps.weaponBench ||
      m.scene.entries.some(e=>e.o.counter==='maintenanceDoor'))throw Error('D07 frontage or mechanic binding')
    const props=Object.values(z.zoneProps).filter(p=>p.courtyard)
    return {units:props.length,roster:z.zoneActors.length,orders:z.zoneActors.filter(a=>m.workday.has(a.id)).length,
      links:z.exits.map(e=>e.to).sort(),surfaces:['box','watering','serve-cold'].map(id=>m.scene.ids.get(id).o.action.apply.once)}
  })
  assert.deepEqual(result,{units:31,roster:53,orders:29,links:['outerCourtyard','vcCouncil','vcGarden'],
    surfaces:['assignments-box','gardens-watering','shops-serve-cold']})
  pass('Medical check, working floor and distinct terrace',result)
  for(const minute of [540,720,990,1200,120]){
    await d.ev(t=>{state.clockMin=t},minute)
    await d.frames(24)
    const attendance=await d.ev(()=>{
      const z=SERVANTS_ZONES.vcDowntown,m=z.mapper
      const roster=m.actors().filter(t=>t.id&&!t.dead)
      return {count:roster.length,unique:new Set(roster.map(a=>a.id)).size,
        moving:roster.filter(a=>a.workOrder?.next).length,
        inside:roster.filter(a=>m.roomAt(a)).length,
        absent:!roster.some(t=>t.id==='prisonerJora'),
        closed:['shops-clerk','shops-starch','shops-bar'].map(id=>m.shopOpen(id)?.startsWith('Closed')||
          m.shopOpen(id)?.startsWith('Last glass')||false)}
    })
    assert.equal(attendance.count,attendance.unique)
    assert(attendance.absent)
    const closed=minute<480||minute>=1140
    assert.deepEqual(attendance.closed,[closed,closed,minute<660||minute>=1380])
    pass('Minute '+minute+' after Della’s release',attendance)
    if(minute===720){
      const use=id=>d.ev(id=>{hide();runZoneAction('vcDowntown',id)},id)
      await use('gardens-fruit')
      await d.pick(/Fallen Fruit/)
      await d.pick(/Leave it for the kitchen/)
      await use('familyCook')
      await d.pick(/in the pot/)
      assert.match(await d.ev(()=>pane.innerText),/Apricot pudding/)
      await use('gardens-fruit')
      assert.doesNotMatch(await d.ev(()=>pane.innerText),/Fallen Fruit/)
      await use('shops-bar')
      await d.pick(/Proper Drink/)
      const till=()=>d.ev(()=>{
        const book=state.merchants['booth-shops-bar']
        return [state.caps,book.caps,book.bag.soda]
      })
      const [caps,float,bottles]=await till()
      await d.pick(/Pour one now/)
      const [left,takings,stock]=await till()
      assert([3,5].includes(caps-left))
      assert.equal(takings-float,caps-left)
      assert.equal(stock,bottles-1)
      await d.ev(()=>hide())
      pass('A kitchen windfall once and a paid round from the same barter till')
    }
  }
  await d.ev(()=>{
    const s=state.story
    s.courtyardStorage??={}
    s.courtyardStorage['citizens/0/survey-168376']={caps:1,bag:{}}
    s.courtyardStorage['citizens/0/survey-165912']={caps:0,bag:{}}
    state.caps--
    Object.assign(s.citizenNotes,{coat:'held',repair:'wash'})
    s.vcLockdown=true
  })
  await d.frames(4)
  assert(await d.ev(()=>SERVANTS_ZONES.vcDowntown.mapper.shopOpen('shops-bar').includes('alarm')))
  const saved=await north(ctx).quick('citizens')
  await p.reload()
  d=await district(p)
  await d.still()
  // Inspect the loaded game directly. A guard can engage after loading a
  // lockdown, in which case F6 must refuse a second save.
  const loaded=await d.ev(()=>({city:{zoneId:ACTIVE_ZONE_ID},state:{
    story:state.story,correctionsStock:state.correctionsStock,caps:state.caps
  }}))
  assert.equal(loaded.state.caps,saved.state.caps)
  assert.equal(loaded.city.zoneId,'vcDowntown')
  assert.deepEqual(loaded.state.story.citizenNotes,{coat:'held',repair:'wash',fruit:'given',round:true})
  assert.deepEqual(loaded.state.story.courtyardStorage,saved.state.story.courtyardStorage)
  assert.deepEqual(loaded.state.correctionsStock,saved.state.correctionsStock)
  assert(!loaded.state.story.imprisoned&&loaded.state.story.joraFreed&&loaded.state.story.citizenWalk)
  pass('Reload retained service choices, escrow, deposit, empty unit and released witness')
},'frontier.html?m01=1')
