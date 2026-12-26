'use strict'
// Tagged transfers exercise the protocol on the original and pilot grids.
// qa_frontier and qa_corrections drive the actual outbound and return routes.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {controls}=require('./field_driver.cjs')
const pilot=process.argv.includes('--pilot')
boot(async({p,engine,snap,assert,pass})=>{
  const d=await district(p,snap)
  await d.pick(/^Take /)
  await d.still()
  const record=()=>p.evaluate(()=>frontierTrial.record())
  const initial=await record()
  const checkpoint=r=>[r.state.profile.name,r.state.hp,r.state.caps,r.state.armor,r.state.hands,
    r.state.bag,r.state.clockMin,r.state.profile.level,r.state.appearance,r.state.xpEarned]
  const inspect=()=>d.ev(async()=>{
    const plate=document.getElementById('plate')
    await plate.decode()
    const ids=Object.keys(SERVANTS_ZONES).sort()
    const handlers=['merchantRepScore2274','tickDistrictClock','applyFieldSkill','applyFieldItem2274',
      'duelSnapshot','dismissCompanion2274','menu','automap16','openPipBoy21','objective'].map(k=>window[k])
    const buttons=['menu','log','grid'].map(k=>document.getElementById(k))
    const fns=[...handlers,...buttons.map(el=>el.onclick)]
    window.oldDistrict??={fns,plate}
    return {ids,zone:ACTIVE_ZONE_ID,doc:plate===oldDistrict.plate,rect:[plate.naturalWidth,plate.naturalHeight],
      bindings:fns.map((fn,i)=>fn===oldDistrict.fns[i]),valid:handlers.map(f=>typeof f==='function'),
      titles:buttons.map(el=>el.title),pilot:!!SERVANTS_ZONES.processingGate.mapper,
      extra:!!window.mapperSession,at:[player.cell.col,player.cell.row],one:document.querySelectorAll('#plate').length}
  })
  const first=await inspect()
  assert(first.rect[0]>500&&first.one===1&&first.valid.every(Boolean))
  assert.equal(first.pilot,pilot)
  const run=[]
  for(let i=0;i<3;i++){
    const enter=await p.evaluate(async()=>{
      const t=performance.now()
      await frontierTrial.enter('yard')
      return Math.round(performance.now()-t)
    })
    const io=await controls(p,engine,snap)
    await io.idle()
    const v=await io.f.evaluate(()=>{
      const m=mapperSession
      return {mounted:!!m,here:m.visit.here,plates:m.stats().plates,
        zones:Object.keys(SERVANTS_ZONES).filter(k=>k.startsWith('mapper-')),visits:m.area.visits,
        // The shared terrain canvas was created in the mapper realm.
        canvas:document.getElementById('plate').localName==='canvas'&&
          document.getElementById('plate')===m.zone.mapper.ground,
        changed:window.applyFieldSkill!==oldDistrict.fns[2],loaded:!!SERVANTS_ZONES.processingGate}
    })
    assert(v.mounted&&v.canvas&&v.changed&&v.loaded,JSON.stringify(v))
    assert.deepEqual(v.zones,['mapper-yard'])
    assert.equal(v.visits,i+1)
    if(i)assert(v.plates.hits>=i)
    const home=await p.evaluate(async()=>{
      const t=performance.now()
      await frontierTrial.home()
      return Math.round(performance.now()-t)
    })
    await d.still()
    assert.deepEqual(await inspect(),first)
    const next=await record()
    assert.deepEqual(checkpoint(next),checkpoint(initial))
    assert.equal(next.field.visit.regions.yard.visits,i+1)
    assert.equal(next.location,'city')
    run.push({enter,home})
  }
  await snap('returned')
  pass('One engine, exact district controls and original plate, three independent arrivals',{pilot,run})
  await p.evaluate(()=>frontierTrial.enter('yard'))
  await p.waitForFunction(()=>frontierTrial.free())
  await p.evaluate(async()=>{
    const game=document.querySelector('#host iframe').contentWindow
    const release=game.leaveMapperField
    game.leaveMapperField=()=>{
      release()()
      throw Error('Simulate a district rebinding failure after releasing the field.')
    }
    await frontierTrial.home()
  })
  const restored=await record()
  assert.deepEqual(checkpoint(restored),checkpoint(initial))
  assert.equal(restored.field.visit.regions.yard.visits,4)
  assert.equal(restored.location,'city')
  const replacement=await district(p,snap)
  await replacement.still()
  assert(await replacement.ev(()=>!window.oldDistrict&&!window.mapperSession&&ACTIVE_ZONE_ID==='processingGate'))
  assert.equal(await p.locator('#host iframe').count(),1)
  pass('Broken return recovered from the validated envelope with all visits and no double grant')
},'frontier.html?dev=1'+(pilot?'&pilot=1':''))
