'use strict'
// Isolated M01 fixture. Sample the actual crowd ticks with the doors
// closed at entry, then call the clerk with a click and reload mid-walk.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,assert,pass})=>{
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  await d.ev(()=>{
    state.bag.downtownPass=1
    state.clockMin=535
    state.profile.intelligence=2
    travelToZone('vcCouncil',[8055,4672])
  })
  await d.still()
  const observe=()=>d.ev(()=>{
    const z=SERVANTS_ZONES.vcCouncil,m=z.mapper
    const lines=new Set()
    for(let i=0;i<3000;i++){
      advance(1/20)
      tickFloats16(1/20)
      for(const fl of floats16)if(fl.kind==='bark')lines.add(fl.text)
    }
    const actors=m.actors().filter(t=>!t.dead)
    const posted=actors.filter(t=>t.workOrder?.at&&[510,855].includes(t.workOrder.order))
    const hearing=actors.filter(t=>t.workOrder?.at&&t.workOrder.order>=1500)
    return [actors.length,new Set(actors.map(t=>t.id)).size,posted.length,hearing.map(t=>t.id),
      [...lines],m.scene.at(player).col,state.story.act1Outcome||null]
  })
  const water=await observe()
  assert.deepEqual(water.slice(0,4),[42,42,12,[]])
  assert(water[4].some(s=>s.includes('dawn')))
  // The P11B review clerk takes petitions during the morning sitting.
  // Test both sides of that shift and a flavor-only witness on the floor.
  await d.ev(()=>runZoneAction('vcCouncil','cnLegal'))
  assert(await d.ev(()=>modal.open&&!!pane.querySelector('.th-stage .th-npc')&&
    pane.innerText.includes('Who takes a petition?')))
  await d.key('Escape')
  await d.still()
  for(const [id,minute] of [['cnEngineer',535],['cnLegal',454]]){
    const prompt=await d.ev(([id,minute])=>{
      state.clockMin=minute
      runZoneAction('vcCouncil',id)
      runZoneAction('vcCouncil',id)
      return [modal.open,...floats16.filter(f=>f.kind==='bark').map(f=>f.span)]
    },[id,minute])
    assert.deepEqual(prompt,[false,4])
    pass('Two low-IN requests keep one nonmodal caption for '+id,prompt)
  }
  await d.ev(()=>{state.clockMin=904})
  const coats=await observe()
  assert.deepEqual(coats.slice(0,4),[42,42,12,[]])
  assert(coats[4].some(s=>s.includes('sleeves')))
  assert(!water[6]&&!coats[6])
  pass('Two settled sittings, no estate ruling',[water,coats])
  await d.visit('auctionPodium')
  await d.pick('Leave the bell')
  await d.still()
  assert(await d.ev(()=>!state.story.plazaCalled&&!state.story.day3Summoned))
  await d.visit('auctionPodium')
  await d.pick('Call the clerk')
  await d.still()
  await d.wait(()=>state.npcCombat['vcCouncil:auctionClerk']?.workOrder?.next)
  await d.key('F6')
  await p.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('.quick')))
  await p.reload()
  d=await district(p)
  await d.still()
  const called=await observe()
  assert.deepEqual(called.slice(0,3),[46,46,0])
  assert.equal(called[3].length,14)
  assert(!called[4].length&&!called[6])
  pass('Four visiting officials, Marsh once, public exchanges suspended',called)
  await d.visit('auctionPodium')
  await d.pick('Step forward')
  await d.pick('Draw your weapon')
  await d.wait(()=>inBattle())
  const fight=await d.ev(()=>[ACTIVE_ZONE_ID,...getLivingHostiles().map(a=>a.id)])
  assert.equal(fight[0],'vcCouncil')
  for(const id of ['councilorMarsh','auctionClerk','chamberCorvus'])assert(fight.includes(id),id)
  pass('Drawing on the occupied floor starts a local fight',fight)
},'frontier.html?m01=1')
