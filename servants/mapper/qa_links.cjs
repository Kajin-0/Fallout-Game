'use strict'
const {boot}=require('./checks.cjs')
boot(async({p,pass,snap,assert,engine,file})=>{
  await p.locator('#loading').waitFor({state:'hidden'})
  await p.evaluate(async()=>{
    const X=await import('./project.mjs'),W=await import('./world.mjs')
    const reg=W.prototypes(await(await fetch('kit/catalog.json')).json())
    const make=(id,title,elevation)=>({...W.blank(reg,1672,960),id,title,spatial:1,spawn:[9,16],elevation})
    const up=make('sill','South platform',0)
    const {x,y}=W.hex(up,3,7)
    up.actors=[{id:'watch',name:'Watch',x,y,skin:'Jacket',ai:'patrol',patrol:[[15,7],[3,7]]}]
    up.objects=[{id:'access',proto:'frame',x:735,y:568,door:{open:false}}]
    const root=X.create('two-platforms','Lift station',up)
    const down=make('drain','Filter bed',-1)
    down.terrain=Object.fromEntries(Object.keys(down.terrain).map(k=>[k,'alloy']))
    down.objects=[{id:'wheel',proto:'manifold',x:911,y:432}]
    root.maps.push(down)
    X.link(root,{map:'sill',id:'lift',label:'Lift to filters',cell:[10,16]},
      {map:'drain',id:'ladder',label:'Up the ladder',cell:[9,16]},{minutes:3,step:true})
    localStorage.setItem('servants.mapper.v1.project.draft',JSON.stringify(root))
    localStorage.setItem('servants.mapper.v1.active',root.entry)
  })
  await p.reload();await p.locator('#loading').waitFor({state:'hidden'})
  await p.keyboard.press('F5')
  const f=await engine()
  const z=()=>f.evaluate(()=>ACTIVE_ZONE_ID)
  assert.equal(await z(),'mapper-sill')
  await f.locator('[data-zone-prop=part-access]').click()
  await f.waitForFunction(()=>mapperSession.map.objects[0].door.open)
  const stamp=await f.evaluate(()=>{
    window.testOwner=state
    window.testIdentity=player
    return {time:mapperSession.visit.minute,hp:state.hp}
  })
  await f.waitForFunction(()=>getNpcCombatant('watch').movingPose>0)
  await snap('platform')
  await f.locator('[data-zone-prop=way-lift]').click()
  await f.waitForFunction(()=>ACTIVE_ZONE_ID==='mapper-drain'&&!mapperSession.busy)
  const left=await f.evaluate(()=>{
    const t=state.npcCombat['mapper-sill:watch']
    return {x:t.x,y:t.y,pose:t.movingPose,grid:!!t.cell}
  })
  assert(left.y===384&&Number.isInteger((left.x-117)/84)&&!left.pose&&!left.grid,JSON.stringify(left))
  pass('Departure during patrol releases the grid and parks the walker on a legal step',left)
  await snap('filter')
  assert.deepEqual(await f.evaluate(()=>[player.cell.col,player.cell.row,mapperSession.map.elevation]),[9,16,-1])
  assert.deepEqual(await f.evaluate(()=>Object.keys(SERVANTS_ZONES).filter(n=>n.startsWith('mapper-'))),['mapper-drain'])
  await f.locator('[data-zone-prop=way-ladder]').click()
  await f.waitForFunction(()=>ACTIVE_ZONE_ID==='mapper-sill'&&!mapperSession.busy)
  assert(await f.evaluate(()=>mapperSession.map.objects[0].door.open&&!mapperSession.root.maps[0].objects[0].door.open))
  await f.evaluate(()=>navigate(SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.at({x:831,y:672})))
  await f.waitForFunction(()=>!player.moving&&player.x===831)
  await f.evaluate(()=>navigate(SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.at({x:915,y:672})))
  await f.waitForFunction(()=>ACTIVE_ZONE_ID==='mapper-drain'&&!mapperSession.busy)
  const details=await f.evaluate(()=>({hp:state.hp,same:state===testOwner&&player===testIdentity,clock:mapperSession.visit.minute,
    log:mapperSession.telemetry,doors:mapperSession.visit.regions.sill.doors}))
  assert(details.same);assert.equal(details.hp,stamp.hp);assert.equal(details.clock,stamp.time+9)
  assert.equal(details.log.trips.length,3);assert.deepEqual(details.log.errors,[])
  pass('Manual transfers in both directions and automatic step with arrival latch, same actor, clock, open door and unmodified base',details)
  await p.keyboard.press('F5');await p.locator('iframe').waitFor({state:'detached'})
  assert(await p.evaluate(()=>!JSON.parse(localStorage.getItem('servants.mapper.v1.project.draft')).maps[0].objects[0].door.open))
  pass('F5 leaves the source closed')
})
