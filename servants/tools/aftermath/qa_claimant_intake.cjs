'use strict'
// New issue suit on a real campaign, including a new browser process.
// No inventory grant, combat rig selection or internal travel call.
const {boot}=require('../../mapper/checks.cjs')
const {district}=require('../../mapper/district_driver.cjs')
const entry='frontier.html?m01=1'
boot(async({p,open,url,assert,pass})=>{
  let d=await district(p)
  await d.pick(/^Modify/)
  await d.f.locator('[data-ccsex=female]').click()
  await d.f.locator('#cc-name').fill('Ada')
  await d.f.locator('[data-ed-verb="Done"]').click()
  await d.still()
  const identity=()=>d.ev(()=>({
    sex:state.profile.sex,name:state.profile.name,level:state.profile.level,
    body:castMotion.current(),skills:state.profile.skills,traits:state.traits,
    armor:state.armor,hands:state.hands,bag:state.bag,hp:state.hp
  }))
  const initial=await identity()
  assert.equal(initial.name,'Ada')
  assert.equal(initial.body,'VaultFemale')
  assert.equal(initial.sex,'female')
  await d.ev(()=>{
    const draw=castMotion.hero
    window.claimantObserved=new Set()
    castMotion.hero=function(){
      const frame=draw(...arguments)
      claimantObserved.add(frame?.pose||'missing')
      return frame
    }
  })
  const lane=await d.ev(()=>{
    const s=SERVANTS_ZONES.outerCourtyard.mapper.scene
    for(const goal of s.cells){
      const gap=Math.hypot(goal.x-player.x,goal.y-player.y)
      if(gap>560||gap<380||!freeGround(goal,player))continue
      const path=accessiblePath(player.cell,goal)
      if(path?.length===6&&path.every(c=>!isPointOnExit2274(c)&&freeGround(c,player)))
        return path.map(c=>[c.x,c.y])
    }
  })
  assert.equal(lane.length,6)
  await d.click(lane[5])
  await d.frames(6)
  await d.still()
  const phases=await d.ev(()=>[...claimantObserved])
  assert(phases.includes('free/Run'))
  assert(phases.includes('free/Idle'))
  assert(!phases.includes('missing'))
  pass('Live claimant movement',phases)
  const cross=async id=>{
    const point=await d.ev(id=>{
      const exit=SERVANTS_ZONES[ACTIVE_ZONE_ID].exits.find(e=>e.to===id)
      return [exit.x,exit.y]
    },id)
    await d.cross(...point,id)
    assert(await d.ev(()=>!isPointOnExit2274(player)))
  }
  await d.housing()
  // Repeated steps and reversals on the connected street must retain the same character.
  for(const [x,y] of [lane[3],lane[1],lane[0],lane[2],lane[5]]){
    await d.click([x,y])
    await d.still()
    assert.deepEqual(await d.ev(()=>[player.x,player.y,ACTIVE_ZONE_ID,castMotion.current()]),
      [x,y,'outerCourtyard','VaultFemale'])
    await d.key('Home')
  }
  await d.still()
  assert.deepEqual(await identity(),initial)
  await d.key('F6')
  await p.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('.quick')&&
    JSON.parse(localStorage[k])?.city?.zoneId==='outerCourtyard'))
  p=await open({},true)
  await p.goto(new URL(entry,url).href)
  d=await district(p)
  await d.key('F7')
  await p.locator('[data-load=quick]').click()
  await p.locator('#saves').waitFor({state:'hidden',timeout:30000})
  d=await district(p)
  await d.still()
  assert.equal(await d.ev(()=>ACTIVE_ZONE_ID),'outerCourtyard')
  assert.deepEqual(await identity(),initial)
  await d.key('Home')
  await cross('processingGate')
  assert.deepEqual(await identity(),initial)
  assert.equal(await d.ev(()=>castMotion.usage().failed),0)
  pass('Same body, hands and dossier after restart and return')
},entry,true)
