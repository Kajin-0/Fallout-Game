'use strict'
// No state or time edits. Use ordinary campaign controls including archive
// import and reading the saved record. Keep staged trials out of this driver.
const {district}=require('./district_driver.cjs')
const {controls}=require('./field_driver.cjs')
const assert=require('node:assert/strict')
const entry='frontier.html'+(process.env.GATE_M01_TEST==='1'?'?m01=1':process.env.GATE_F06_TEST==='1'?'?f06=1':process.env.GATE_F05_TEST==='1'?'?f05=1':process.argv.includes('--pilot')?'?pilot=1':'')
function north(ctx,page=ctx.p,track=console.log){
  const {engine,snap,pass,open,url,file}=ctx
  let p=page
  const key=k=>p.keyboard.press(k)
  const click=s=>p.locator(s).first().click()
  const show=(tag)=>snap(tag,p)
  const desk=()=>district(p,show,track)
  const field=()=>controls(p,engine,show,track)
  const quick=async(tag)=>{
    const id=await p.evaluate(()=>{
      const q=new URLSearchParams(location.search)
      return 'servants.frontier.'+(q.get('m01')==='1'?'m01-':q.get('f06')==='1'?'f06-':q.get('f05')==='1'?'f05-':'')+(q.has('pilot')?'apron':q.has('local')?'local':'release')+'.frontier.r1.quick'
    })
    const saved=k=>JSON.parse(localStorage.getItem(k))
    const last=(await p.evaluate(saved,id))?.updated||0
    await key('F6')
    try{await p.waitForFunction(([key,t])=>JSON.parse(localStorage.getItem(key))?.updated>t,[id,last],{timeout:7500})}
    catch(error){throw Error(tag+' · '+await p.locator('#notice').textContent(),{cause:error})}
    const r=await p.evaluate(saved,id)
    if(tag)require('node:fs').writeFileSync(file(tag+'.frontier.json'),JSON.stringify(r))
    return r
  }
  async function districtStart(){
    const d=await desk()
    assert(!await p.evaluate(()=>window.frontierTrial))
    await d.pick(/^Modify /)
    await d.f.locator('[data-cclook-step="1"]').click()
    await d.f.locator('[data-ed-verb=Done]').click()
    await d.still()
    assert(await d.ev(()=>state.appearance==='A'&&Object.keys(state.bag).length===1&&state.bag.bondReceipt===1))
    await show('intake')
    await d.workDetail()
    const before=await quick('annex')
    pass('Intake through Annex, actual work and equipment',{start:before.state.clockMin,xp:before.state.xpEarned})
    return d
  }
  async function summons(d){
    await d.key('z')
    for(const slot of ['morning','morning','night']){
      await d.f.locator('[data-rest="'+slot+'"]').click()
      await d.frames(3)
    }
    await show('bell')
    await d.pick('Report immediately')
    await d.wait(()=>modal.open||ACTIVE_ZONE_ID===(SERVANTS_ZONES.vcCouncil?.gallery?'vcCouncil':'vcCouncilChamber'))
    if(await d.ev(()=>modal.open)){
      await show('curfew')
      await d.pick('Wait by the gate')
    }
    await d.wait(()=>ACTIVE_ZONE_ID===(SERVANTS_ZONES.vcCouncil?.gallery?'vcCouncil':'vcCouncilChamber')&&!modal.open)
    const room=await quick('council')
    assert.equal(room.state.story.day,3)
    return room
  }
  async function hearing(d){
    if(await d.ev(()=>ACTIVE_ZONE_ID==='vcCouncil')){
      await d.visit('auctionPodium')
      await d.pick('Call the clerk')
      await d.still()
      await d.visit('auctionPodium')
    }else await d.visit('auctionLectern')
    await d.pick('Step forward')
    await show('floor')
    await d.pick('Reformist Bid')
    for(let i=0;i<3;i++)await d.pick('Next Slide')
    await show('last-count')
    await d.pick('Collect the laundry')
    await d.pick('Follow the water main')
    const io=await field()
    await io.idle()
    assert.equal((await io.read()).id,'scales')
    await show('pipeline')
    const door=await quick('scales')
    const {story}=door.state
    assert.equal(door.road.deadline,60)
    assert.equal(door.road.filed,door.state.clockMin)
    assert.equal(story.act1Outcome,'reformist')
    assert.equal(story.origin,'raided')
    assert.equal(door.field.visit.tokens.cylinder,1)
    assert(!door.road.known.wells)
    pass('Second Auction opened the claim once from an unmodified character',door.road.filed)
    return io
  }
  async function certificate(io){
    await io.use('fitch')
    await show('examiner')
    await io.pick('who signed')
    await io.pick('signed carbon')
    await io.pick('Leave him')
    await io.idle()
    assert.equal((await io.read()).keys.carbon,1,'Fitch gave you the sheet before the imprint')
    await io.use('part-desk')
    await io.pick('Press the date')
    await io.pick('Fold it away')
    await io.use('part-sign')
    await io.pick('Mark Dry Wells')
    await io.pick('Open the chart')
    await io.idle()
    const signed=await quick('carbon')
    assert.equal(signed.road.events.fitch,'talk')
    assert.equal(signed.field.visit.tokens.carbon,1)
    assert(signed.road.known.wells)
    await show('tower-sign')
    return signed
  }
  async function travel(to,map,stop){
    const legs=[]
    await key('F2')
    await click('#route [data-post='+to+']')
    await show('to-'+map)
    await click('#go')
    for(let i=0;i<3;i++){
      await click('#coverMiles')
      await p.waitForFunction(()=>!document.getElementById('road').open||document.querySelector('#enterStop'))
      await require('./stop_driver.cjs')(p)
      const io=await field()
      await io.idle()
      const row=await io.read()
      if(row.id===map)break
      track('road stop',row.id)
      legs.push(row.id)
      await show(row.id)
      if(stop)await stop(row.id,io)
      await io.idle()
      await key('F2')
      await click('#leaveStop')
    }
    const io=await field()
    await io.wait(m=>mapperSession.visit.here===m&&!mapperSession.busy,map)
    await io.idle()
    const data=await io.read()
    assert.deepEqual(data.errors,[])
    pass('Road arrival '+to+' at minute '+data.minute,legs)
    return io
  }
  async function restart(){
    p=await open({},true)
    await p.goto(new URL(entry,url).href)
    const io=await field()
    await io.idle()
    return io
  }
  return {get page(){return p},key,click,show,desk,field,quick,districtStart,summons,hearing,certificate,travel,restart}
}
module.exports={north,entry}
