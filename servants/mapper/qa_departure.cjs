'use strict'
// Resume an ordinary Council export (qa_north / qa_frontier). Compare the
// same floor-reading cadence with or without prefetch. No injected flags.
const fs=require('node:fs')
const {north}=require('./north_driver.cjs')
const {boot}=require('./checks.cjs')
const local=process.argv.includes('--local')
boot(async ctx=>{
  const {p,assert,pass,file}=ctx,n=north(ctx)
  await p.locator('#starting').waitFor({state:'hidden',timeout:65000})
  await n.key('F7')
  await p.locator('#source').setInputFiles(process.argv[3])
  await p.locator('#saves').waitFor({state:'hidden',timeout:30000})
  const d=await n.desk()
  await d.still()
  assert(!await p.evaluate(()=>window.frontierTrial))
  const gallery=await d.ev(()=>ACTIVE_ZONE_ID==='vcCouncil'&&!!SERVANTS_ZONES.vcCouncil.gallery)
  assert.equal(await d.ev(()=>ACTIVE_ZONE_ID),gallery?'vcCouncil':'vcCouncilChamber')
  const here=()=>d.ev(()=>[ACTIVE_ZONE_ID,!!window.mapperSession,state.clockMin,state.profile.name])
  if(gallery){
    // An export made on the public street has two real doors between
    // the player and the podium. Its marker stays hidden under the roof.
    const inside=()=>d.ev(()=>!document.querySelector('[data-zone-prop="auctionPodium"]').hidden)
    if(!await inside()){
      const walk=async(col,row)=>{
        const pt=await d.ev(([x,y])=>{
          const c=SERVANTS_ZONES.vcCouncil.mapper.scene.byHex.get(x+','+y)
          return [c.x,c.y]
        },[col,row])
        await d.click(pt)
        await d.still()
      }
      const open=async id=>{
        if(await d.ev(k=>!SERVANTS_ZONES.vcCouncil.mapper.scene.ids.get(k).o.door.open,id)){
          await d.visit('part-'+id)
          await d.still()
        }
      }
      if(await d.ev(()=>player.cell.row>=155)){
        await walk(111,158)
        await open('dome-2')
      }
      await walk(109,143)
      await walk(104,146)
      await open('survey-97644')
      await walk(99,152)
      await d.wait(()=>!document.querySelector('[data-zone-prop="auctionPodium"]').hidden)
    }
    await d.visit('auctionPodium')
    await d.pick('Call the clerk')
    await d.still()
    await d.visit('auctionPodium')
  }else await d.visit('auctionLectern')
  await d.pick('Step forward')
  const at=await here()
  const before=await p.evaluate(()=>Object.keys(localStorage).length)
  await d.frames(180)
  assert.deepEqual(await here(),at)
  assert.equal(await p.evaluate(()=>Object.keys(localStorage).length),before)
  await n.show('floor')
  const unknown=await d.ev(()=>!state.story.origin||state.story.origin==='unverified')
  await d.pick('Reformist Bid')
  if(unknown)await d.pick('Let her keep working')
  await d.wait(()=>window.mapperSession?.visit?.here==='scales'&&!modal.open)
  const io=await n.field()
  await io.idle()
  const q=await n.quick('scales')
  assert.equal(q.road.filed,q.state.clockMin)
  assert.equal(q.field.visit.regions.scales.visits,1)
  assert.equal(q.field.visit.tokens.cylinder,1)
  assert.equal(Object.keys(q.field.visit.regions).length,1)
  assert(!q.road.known.wells)
  const profile=await p.evaluate(()=>journeyProfiler.report())
  fs.writeFileSync(file('timing.json'),JSON.stringify(profile,null,2))
  const v=profile.events.filter(e=>e.map==='scales')
  const ready=v.some(e=>e.what==='prepare departure')
  assert.equal(ready,!local)
  assert(v.some(e=>e.what==='leave city'))
  assert.equal(profile.active.cache.actors.failed,0)
  assert.deepEqual(profile.active.errors,[])
  if(ready)assert(profile.active.cache.plates.hits>0)
  await n.show('arrival')
  pass('Reading the bids does not cross. Acceptance crosses once without filing early or revealing stops',v)
},'frontier.html?profile=1'+(process.env.GATE_M01_TEST==='1'?'&m01=1':'')+(local?'&prefetch=local':''))
