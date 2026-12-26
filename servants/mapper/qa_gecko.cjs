'use strict'
// Crew setup is tagged. All subsequent field actions use the pointer, the
// calendar, the normal quest resolver and validated portable records.
const {boot}=require('./checks.cjs'),{entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {assert,snap,pass}=ctx
  const {site,read,resume}=await studio(ctx)
  const profile={skills:{science:91,speech:69,repair:55}}
  let io=await site('return','gecko',{bag:{wrench:1},profile})
  const act=async(target,...opts)=>{
    await io.use(target)
    for(const text of opts)await io.pick(text)
    await io.idle()
  }
  await io.inside('brake')
  await act('part-brake-stand','Rub a little','Leave')
  await act('g-gull','cut the pin','Charge it','Leave')
  assert((await io.read()).flags['g-warn'])
  await io.exit('turbine','hall')
  await act('part-tape','Split the tape','Leave')
  await act('g-dottie','Trace the cold','Leave')
  await snap('cold-span')
  await io.exit('rail','white')
  await io.f.evaluate(()=>{
    const {a,b}=mapperSession.zone.mapper.scene.map.steam[0]
    const r=field.getBoundingClientRect()
    panBy26((a[0]+b[0])*.5*sceneScale+offsetX-r.width/2,((a[1]+b[1])*.5-50)*sceneScale+offsetY-r.height/2)
  })
  for(const white of [false,true]){
    await io.wait(v=>{const m=mapperSession.zone.mapper.mist.state;return v?m.alpha===1&&m.index===2:m.alpha===0},white)
    const test=await io.f.evaluate(()=>{
      const m=mapperSession.zone.mapper,c=m.scene.map.steam[0]
      const x=(c.a[0]+c.b[0])/2,y=(c.a[1]+c.b[1])/2
      const u={x:x-120,y:y+30},v={x:x+120,y:y-30}
      const both=k=>[traceChannel(u,v,k)?.name||null,traceChannel(v,u,k)?.name||null]
      return {hit:both('shot'),fog:both('sight'),feet:both('move'),burst:both('damage')}
    })
    for(const [k,values] of Object.entries(test))for(const v of values)
      assert.equal(v,white&&['hit','fog'].includes(k)?'White steam':null,JSON.stringify(test))
    await snap(white?'white':'clear')
    pass('Return steam '+white,test)
  }
  const date=(await io.read()).minute
  await io.use('part-watch')
  await snap('cost')
  await io.pick('Take the watch');await io.pick('Leave')
  await io.idle()
  let r=await read()
  assert.equal(r.road.work.gecko,r.state.clockMin)
  assert(r.road.work.gecko-date>=5760&&r.road.work.gecko-date<5770)
  assert(!Object.values(r.field.visit.regions.white.actors).some(x=>x.hostile))
  await io.exit('down','sector')
  await act('part-glass','Wipe','Leave')
  await act('part-glass','Pass my wrench','Leave')
  const shot=await read()
  assert(!shot.state.bag.wrench)
  for(const [i,option] of ['Cross-feed','Turn red','Wheel it open'].entries()){
    if(i)io=await resume(shot)
    await io.use('part-wheel')
    if(!i)await snap('wheel')
    await io.pick(option);await io.pick('Leave');await io.idle()
    let now=await read()
    const flags=now.field.visit.flags,t=now.state.story
    assert.equal(flags['g-reactor'],['bypass','vent','scram'][i])
    assert.equal(t.gecko_reactor_outcome,flags['g-reactor'])
    assert.equal(now.road.work.gecko,r.road.work.gecko)
    assert.equal(now.field.visit.journal.gecko.state,'done')
    assert.equal(now.field.visit.tokens['map-one'],1)
    assert.equal(Object.keys(now.field.visit.deaths).length,i===1?3:0)
    assert.equal(t.tap1_fried,i===0)
    const lock=Object.values(now.field.visit.regions.sector.doors)
    assert.equal(lock.length,1)
    assert.equal(lock[0].open,i!==1)
    if(i!==1)assert(!lock[0].locked)
    if(i)await act('part-tap',i===1?'Pull it out':'Send occupied','Leave')
    else await act('part-tap','Leave')
    if(i!==1)await act('part-call','Night shift','Leave')
    const d=await read()
    io=await resume(d)
    // Their route crosses the wheel. Verify all three physical stopping
    // points after the reload before clicking through their work area.
    if(i!==1)await io.wait(()=>mapperSession.map.actors.every(a=>{
      const t=getNpcCombatant(a.id),[x,y]=a.shifts[0].cell
      return !t.movingPose&&t.cell.col===x&&t.cell.row===y
    }),null,24500)
    await act('part-wheel','Leave')
    await act('part-tap','Leave')
    const after=await read()
    assert.deepEqual(after.field.visit.tokens,d.field.visit.tokens)
    assert.equal(after.state.xpEarned,d.state.xpEarned)
    assert.equal(after.state.bag.wrench??0,i===1?0:1)
    assert.equal(after.road.deadline,i===2?63:60)
    assert.equal(after.field.visit.tokens['tap-one']??0,i===1?1:0)
    assert.equal(after.state.story.gecko_leased_saved,i!==1)
    pass('Sector B · '+t.gecko_reactor_outcome,{deadline:after.road.deadline,tap:after.state.story.tap1,
      workers:Object.keys(after.field.visit.deaths).length})
  }
  await io.exit('wet','return')
  await act('part-cart','Sign on','Give Vault','Leave')
  await io.exit('turbine','hall')
  await io.inside('trip')
  await act('part-trip-board','Hand it to Mina','Leave')
  assert(!(await read()).state.story.gecko_grow_rooms)
  await act('part-flange','The phone','Leave')
  r=await read()
  assert(r.state.story.gecko_grow_rooms&&r.state.story.gecko_restored)
  assert.equal(r.field.visit.journal.pact.ending,'clinic')
  assert(!r.field.visit.tokens.seat)
  assert(r.road.work.pact-r.road.work.gecko>=4320)
  await snap('restored')
  pass('Night shift only carries the loads after a new ring',r.road.work)
},entry)
