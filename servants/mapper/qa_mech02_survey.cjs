'use strict'
// Field, interior, return, process restart. Use actual door and map controls.
const {boot}=require('./checks.cjs'),{controls}=require('./field_driver.cjs')
boot(async({p,engine,open,snap,pass,assert,launchURL})=>{
  let io=await controls(p,engine,snap)
  const view=async(name,sweep=false)=>{
    await io.idle()
    await io.f.locator('#grid').click()
    if(sweep)await io.press('s')
    const out=await io.f.evaluate(()=>{
      const m=mapperSession.map
      return {id:m.id,key:ACTIVE_ZONE_ID+'@'+(m.elevation||0),map:state.automap,charges:readLoad2274(state,'motionSensor').charges,
        result:pane.querySelector('[data-sweep]')?.textContent,room:mapperSession.zone.mapper.roomAt(player)}
    })
    await snap(name,p);await io.press('Escape');await io.idle()
    return out
  }
  await io.f.evaluate(()=>{
    state.bag.motionSensor=1
    equip(state,'motionSensor',0)
    writeLoads2274(state,'motionSensor',[{charges:1}])
  })
  const outside=await view('outside')
  assert(!outside.map[outside.key].rooms.includes('bay'))
  const swept=await view('swept',true)
  assert.equal(swept.charges,0);assert.match(swept.result,/active/)
  assert.deepEqual(swept.map,outside.map)
  await io.inside('bay')
  const entered=await view('inside')
  assert(entered.map[entered.key].rooms.includes('bay'))
  assert(!entered.map[entered.key].rooms.includes('cage'))
  const elevations=await io.f.evaluate(()=>{
    const z=SERVANTS_ZONES[ACTIVE_ZONE_ID],m=z.mapper.scene.map
    const level=m.elevation
    try{
      const old=rememberMap2274()
      m.elevation=1
      const upper=rememberMap2274()
      const distinct=upper!==old&&Object.keys(upper.rows).length<=25
      delete state.automap[ACTIVE_ZONE_ID+'@1']
      return distinct
    }finally{if(level==null)delete m.elevation;else m.elevation=level}
  })
  assert(elevations)
  await io.exit('square','square')
  const other=await view('square')
  assert.notEqual(other.key,entered.key)
  assert(other.map[outside.key].rooms.includes('bay'))
  await io.exit('yard','yard')
  const back=await view('return')
  assert(back.map[outside.key].rooms.includes('bay'))
  assert(!back.map[outside.key].rooms.includes('cage'))
  await io.quick()
  p=await open({},true)
  await p.goto(launchURL)
  io=await controls(p,engine,snap)
  const cold=await view('cold',true)
  assert.deepEqual(cold.map,back.map)
  assert.equal(cold.charges,0);assert.match(cold.result,/No charges/)
  pass('Unvisited room, entered room, distinct elevations, exit and cold return with discoveries and exhausted sensor',
    {areas:Object.keys(cold.map),rooms:cold.map[cold.key].rooms})
},'game.html',true)
