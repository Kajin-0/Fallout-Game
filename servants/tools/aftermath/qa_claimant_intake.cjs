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
  await d.click([1041,704])
  await d.frames(6)
  await d.still()
  const phases=await d.ev(()=>[...claimantObserved])
  assert(phases.includes('free/Run'))
  assert(phases.includes('free/Idle'))
  assert(!phases.includes('missing'))
  pass('Live claimant movement',phases)
  await d.cross(195,745,'stacksTenements')
  await d.still()
  assert.deepEqual(await identity(),initial)
  await d.key('F6')
  await p.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('.quick')&&
    JSON.parse(localStorage[k])?.city?.zoneId==='stacksTenements'))
  p=await open({},true)
  await p.goto(new URL(entry,url).href)
  d=await district(p)
  await d.key('F7')
  await p.locator('[data-load=quick]').click()
  await p.locator('#saves').waitFor({state:'hidden',timeout:30000})
  d=await district(p)
  await d.still()
  assert.equal(await d.ev(()=>ACTIVE_ZONE_ID),'stacksTenements')
  assert.deepEqual(await identity(),initial)
  await d.cross(1495,745,'processingGate')
  assert.deepEqual(await identity(),initial)
  assert.equal(await d.ev(()=>castMotion.usage().failed),0)
  pass('Same body, hands and dossier after restart and return')
},entry,true)
