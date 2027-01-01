'use strict'
// Ordinary M01 controls, disposable persistent Chromium profile. Supply the
// independent review manifest and guard to run the recording negatives too.
const fs=require('node:fs')
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {north}=require('./north_driver.cjs')
const {entry,review}=require('./campaign_review.cjs')
boot(async ctx=>{
  const {assert,pass,open,launchURL}=ctx
  let p=ctx.p,d=await district(p)
  await d.pick(/^Take /);await d.still()
  const key='servants.frontier.m01-release.frontier.r1.'
  const read=name=>p.evaluate(k=>localStorage.getItem(k),key+name)
  const check=async()=>assert(await d.ev(async()=>{
    const {hex}=await import("./mapper/world.mjs")
    const z=SERVANTS_ZONES[ACTIVE_ZONE_ID],m=z.mapper
    return z.id==='outerCourtyard'&&m.scene.map.id==='outer-court'&&m.workStreet&&m.buildings&&
      [['processingAnnex',116,164],['vcSpittoon',141,148],['stacksTenements',105,172]]
        .every(([site,x,y])=>m.siteAt(m.scene.at(hex(m.scene.map,x,y)))===site)&&
      ['intake','shaft','bunks-152032','works-hatch','public-docket'].every(id=>m.scene.ids.has(id))&&
      ['processingAnnex','stacksTenements','vcSpittoon','vcCouncilChamber','vcMaintenance','vcAmenities','vcAllocation']
        .every(id=>!campaignDistrict(id)&&!SERVANTS_ZONES[id]?.mapper&&!SERVANTS_ZONES[id]?.walkPoly)
  }))
  await check()
  assert(await d.ev(()=>player.cell.col===121&&player.cell.row===155))
  const current=await north(ctx).quick()
  const raw=await read('quick')
  const bad={...current,state:{...current.state,story:{...current.state.story,courtBuildings:false}}}
  const legacy={v:21,...current.city,state:current.state}
  if(process.env.M01_LAYOUT){
    const options={manifest:JSON.parse(fs.readFileSync(process.env.M01_LAYOUT)),route:'new character',
      raw,commit:process.env.M01_COMMIT,inventory:process.env.M01_INVENTORY,side:'before'}
    let calls=0
    const start=()=>{calls++}
    for(const url of ['game.html','../index.html','frontier.html?dev=1&m01=1','frontier.html?f06=1'])
      await assert.rejects(review({...ctx,requestedURL:new URL(url,ctx.url).href},options,start),/directly/)
    for(const invalid of [bad,legacy])
      await assert.rejects(review(ctx,{...options,raw:JSON.stringify(invalid)},start),/unsupported campaign/)
    const altered=options.manifest.map(r=>({...r,terrainHash:'wrong'}))
    await assert.rejects(review(ctx,{...options,manifest:altered},start),/Unreviewed/)
    assert.equal(calls,0)
    pass('Approved start only',await review(ctx,options,start))
    assert.equal(calls,1)
  }
  const menu=async()=>{await p.keyboard.press('F7');await p.locator('#saves[open]').waitFor()}
  await menu()
  await p.click('[data-save=one]')
  const slot=await read('one')
  assert.equal(JSON.parse(slot).state.story.courtyardSeed,current.state.story.courtyardSeed)
  await menu()
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#export')])
  const bytes=fs.readFileSync(await file.path())
  assert.deepEqual(JSON.parse(bytes).city,current.city)
  const load=buffer=>p.locator('#source').setInputFiles({name:'review.json',mimeType:'application/json',buffer})
  for(const r of [legacy,bad,{...current,city:{...current.city,zoneId:'vcMaintenance'}}]){
    await load(Buffer.from(JSON.stringify(r)))
    await p.waitForFunction(()=>document.querySelector('#result').textContent.includes('Start a new M01 game'))
    assert.equal(await read('one'),slot)
    assert.equal(await read('quick'),raw)
    await p.click('#close');await menu()
  }
  await load(bytes)
  await p.locator('#saves[open]').waitFor({state:'hidden'})
  d=await district(p);await d.still();await check()
  pass('Journal, export, rejected imports and valid resume')
  p=await open({},true)
  await p.goto(launchURL);d=await district(p);await d.still();await check()
  assert.equal(await read('one'),slot)
  assert.equal(await d.ev(()=>state.story.courtyardSeed),current.state.story.courtyardSeed)
  await menu()
  await p.click('[data-delete=one]')
  assert.equal(await read('one'),null)
  assert.equal(await read('quick'),raw)
  pass('Cold restart, correct seed and manual deletion without disturbing quicksave')
},entry,true)
