'use strict'
// Ordinary travel and clock controls, then a separate death fixture.
// Run against the private stock M01 campaign.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,assert,pass})=>{
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  const edge=async id=>{
    const point=await d.ev(to=>{
      const e=SERVANTS_ZONES[ACTIVE_ZONE_ID].exits.find(e=>e.to===to)
      return [e.x,e.y]
    },id)
    await d.cross(...point,id)
    await d.still()
  }
  assert(await d.ev(()=>ACTIVE_ZONE_ID==='outerCourtyard'&&SERVANTS_ZONES.outerCourtyard.mapper.buildings))
  const status=()=>d.ev(()=>{
    const z=SERVANTS_ZONES[ACTIVE_ZONE_ID]
    return z.zoneActors.filter(a=>['washHand','lineMender','stackPorter'].includes(a.id)&&a.duty).map(a=>{
      const c=getNpcCombatant(a.id,z.id)
      return [a.id,a.x,a.y,c.dead,c.xp,c.caps,c.workOrder?.shift??a._job?.shift,z.mapper.scene.at(a)?.near.length]
    })
  })
  const home=await status()
  assert.equal(home.length,3)
  await d.wait(()=>SERVANTS_ZONES.outerCourtyard.zoneActors.some(a=>['washHand','lineMender','stackPorter'].includes(a.id)&&a.duty&&a._movingPose))
  const rest=async slot=>{
    await d.key('p')
    await d.f.locator('[data-ptab="rest"]').click()
    await d.f.locator('[data-rest="'+slot+'"]').click()
    await d.frames(5)
    await d.key('Escape')
    // Hover intentionally stops a pedestrian for interaction.
    await p.mouse.move(110,895)
    await d.still()
  }
  for(const [slot,shift] of [['4',1],['4',2],['night',3]]){
    await rest(slot)
    await d.frames(5)
    await d.wait(shift=>SERVANTS_ZONES.outerCourtyard.zoneActors
      .filter(a=>['washHand','lineMender','stackPorter'].includes(a.id)&&a.duty).every(a=>(getNpcCombatant(a.id,ACTIVE_ZONE_ID).workOrder?.shift??a._job?.shift)===shift),shift)
    const posts=await status()
    for(const [id,x,y,dead,xp,caps,clock,legs] of posts){
      assert(!dead&&!xp&&!caps&&legs>0,id)
      assert.equal(clock,shift)
    }
    pass('Current posts at watch '+shift,posts)
  }
  // The connected street has no common pause. Compare coordinates
  // synchronously so another animation tick cannot move a worker.
  const [saved,restored]=await d.ev(()=>{
    const positions=()=>['washHand','lineMender','stackPorter'].map(id=>{
      const t=getNpcCombatant(id,ACTIVE_ZONE_ID)
      return [id,t.x,t.y,t.dead]
    })
    const before=positions()
    if(!saveSlot21(3)||!loadSlot21(3))throw Error('Night watch round trip')
    return [before,positions()]
  })
  assert.deepEqual(restored,saved)
  const night=await status()
  await d.key('F6')
  await p.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('.quick')&&
    JSON.parse(localStorage[k])?.city?.zoneId==='outerCourtyard'))
  await d.key('F7')
  await p.locator('[data-load=quick]').click()
  await p.locator('#saves').waitFor({state:'hidden',timeout:45000})
  d=await district(p)
  await d.still()
  const locations=rows=>rows.map(([id,x,y,dead,xp,caps,shift])=>[id,dead,xp,caps,shift])
  assert.deepEqual(locations(await status()),locations(night))
  pass('Late watch survives quick load')
  await d.ev(()=>{
    const t=getNpcCombatant('washHand','outerCourtyard')
    t.dead=true;t.hp=0
  })
  await edge('processingGate')
  await edge('outerCourtyard')
  const result=await status()
  assert.equal(result.length,3)
  assert(result.find(([id])=>id==='washHand')[3])
  pass('Death fixture retained on return')
},'frontier.html?m01=1',true)
