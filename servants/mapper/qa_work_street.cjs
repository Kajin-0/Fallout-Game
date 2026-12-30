'use strict'
// Staged M01 with the approved actor pages installed. Observe the actual
// hero renderer. Never place the player, grant a key or change a latch.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')

boot(async({p,assert,pass,snap})=>{
  const d=await district(p)
  await d.pick(/^Modify/)
  await d.f.locator('[data-ccsex=female]').click()
  await d.f.locator('[data-ed-verb="Done"]').click()
  await d.still()
  const initial=await d.ev(()=>{
    const z=SERVANTS_ZONES[ACTIVE_ZONE_ID]
    const keys=Object.values(z.zoneProps).filter(t=>t.courtyard).map(t=>t.courtyard)
    return [z.id,player.x===z.workStart?.[0]&&player.y===z.workStart?.[1],
      castMotion.current(),new Set(keys).size,keys.length,keys.includes('outer-court/0/shared')]
  })
  assert.deepEqual(initial,['outerCourtyard',true,'VaultFemale',19,19,true])
  await snap('work-street')
  await d.ev(()=>{
    const render=castMotion.hero
    window.handFrames=[]
    castMotion.hero=function(...args){
      const cel=render(...args)
      if(motion20?.fixture)handFrames.push([cel?.pose,cel?.key,motion20.contact,modal.open])
      return cel
    }
  })
  await d.visit('cache')
  await d.still()
  const frames=await d.ev(()=>handFrames)
  assert.ok(frames.some(([name,,contact])=>name==='free/Use'&&contact))
  assert.ok(new Set(frames.map(f=>f[1])).size>=3)
  assert.ok(!frames.some(f=>f[3]))
  await snap('fence-side')
  await d.visit('cache')
  await d.wait(()=>!!motion20?.fixture)
  await d.key('Escape')
  await d.still()
  assert.deepEqual(await d.ev(()=>[!!state.story.lockerUnlocked,!!state.searched,!!state.bag.connarLedger,
    !!motion20,!!activeLid2274,modal.open,!!state.story.metToma,!!state.story.annexAccess]),Array(8).fill(false))
  pass('Fresh Courtyard, female Use at locked 04F, interrupted repeat and no automatic story progress')
},'frontier.html?m01=1')
