// Private M01 fixture. Restore at each working face to isolate the hit,
// Use, inventory and closure from travel. No field or save edits in video.
'use strict'
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {north}=require('./north_driver.cjs')
boot(async ctx=>{
  const {p,pass,assert,snap}=ctx
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  const ids=await d.ev(()=>{
    state.clockMin=540
    state.bag.downtownPass=1
    travelToZone('vcCouncil',null,true)
    return Object.entries(SERVANTS_ZONES.vcCouncil.zoneProps).filter(([,v])=>v.courtyard||v.councilReader).map(([k])=>k)
  })
  assert.equal(ids.length,26)
  const report=[]
  assert(await d.ev(()=>{
    const z=SERVANTS_ZONES.vcCouncil
    const surface=k=>DistrictDetails.entries.get(k).subject
    return surface('washTub')==='survey-124676'&&surface('skirt')==='see-skirt'&&
      surface('shroud')==='see-shroud'&&z.zoneProps.chamberRelay.subject==='survey-87344'&&
      z.zoneProps['part-see-wash-tub'].courtyard==='plaza/0/survey-123288'
  }))
  async function point(id){
    const xy=await d.ev(id=>{
      const e=document.querySelector('[data-zone-prop="'+id+'"]')
      if(!e||e.hidden)return
      const b=e.getBoundingClientRect()
      for(const v of [.4,.6,.25,.75,.1,.9])for(const u of [.5,.3,.7,.1,.9]){
        const x=b.left+b.width*u,y=b.top+b.height*v
        if(document.elementFromPoint(x,y)===e)return [x,y]
      }
    },id)
    assert(xy,'No visible surface at '+id)
    const rect=await p.locator('iframe').boundingBox()
    await p.mouse.click(xy[0]+rect.x,xy[1]+rect.y)
    await d.frames(4)
  }
  for(const key of ids){
    const props=await d.ev(id=>{
      const z=SERVANTS_ZONES.vcCouncil,t=z.zoneProps[id]
      travelToZone(z.id,t.anchor,true)
      return [t.courtyard,t.councilReader,t.label]
    },key)
    await d.frames(18)
    console.log('Surface',key,props)
    await snap('face-'+key)
    const [stock,reader,label]=props
    if(label.startsWith('Check lock')){
      await point(key)
      await d.still()
      assert(await d.ev(k=>!state.story.courtyardStorage?.[k],stock))
      // Test an old locker which was already picked independently of the roll.
      await d.ev(k=>{(state.story.councilLocks??={})[k]=true},stock)
    }
    await point(key)
    await d.wait(()=>modal.open&&!modal.classList.contains('opening2274'))
    const status=await d.ev(id=>{
      const z=SERVANTS_ZONES.vcCouncil,t=z.zoneProps[id]
      return [z.mapper.closeTo(t,player),!player.moving,!!pane.querySelector('.tube')&&modal.classList.contains('system'),
        modal.classList.contains('loot22'),Object.keys(state.story.courtyardStorage?.[t.courtyard]?.bag||{})]
    },key)
    assert.deepEqual(status.slice(0,4),[true,true,!!reader,!!stock])
    assert(await d.ev(reader=>reader?modal.classList.contains("terminal")&&!!pane.querySelector(".th-stage .th-npc .tube")&&pane.querySelector(".th-barter").disabled:!pane.querySelector(".th-stage"),reader))
    report.push([key,status[4]])
    if(reader)await d.pick(/Disconnect/)
    else await d.f.locator('.loot22 .done').click()
    await d.still()
    await d.frames(9)
  }
  pass('Council surfaces',report)
  const book=()=>d.ev(()=>state.story.courtyardStorage)
  const before=await book()
  assert.equal(Object.keys(before).filter(k=>k.startsWith('plaza/')).length,20)
  await d.ev(()=>{travelToZone('vcDowntown',null,true);travelToZone('vcCouncil',null,true)})
  assert.deepEqual(await book(),before)
  await north(ctx).quick('council-search')
  await p.reload()
  d=await district(p)
  await d.still()
  assert.deepEqual(await book(),before)
  pass('All twenty inventories survive district re-entry and reload')
},'frontier.html?m01=1')
