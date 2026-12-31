'use strict'
// Run against the M01 application, with the private kit and stock charter.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {create}=require('./intake_driver.cjs')
boot(async({p,pass,assert,snap})=>{
  const d=await district(p)
  const press=selector=>d.f.locator(selector).first().click()
  async function portrait(){
    await d.frames(3)
    const [pixels,signature,height]=await d.ev(()=>{
      const c=document.querySelector('#cc22-canvas,#cs22-canvas')
      const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      let visible=0,hash=0
      for(let i=3;i<data.length;i+=4)if(data[i]){
        visible++
        hash=(hash*31+data[i-2])%9827581
      }
      return [visible,hash,c.getBoundingClientRect().height]
    })
    assert(pixels>4000&&height>90,'Missing or clipped intake figure')
    return signature
  }
  const signatures=[]
  for(const i of [0,1,2]){
    await press('[data-csidx="'+i+'"]')
    signatures.push(await portrait())
  }
  await press('[data-csturn="1"]')
  assert.notEqual(await portrait(),signatures[2])
  assert.equal(new Set(signatures).size,3)
  await d.pick(/^Modify /)
  await portrait()
  await press('[data-ed-verb="Back"]')
  pass('Three figures, rotation and edit preview',signatures)
  const start=await create(d,{name:'Reed',special:[6,5,5,6,7,6,5],
    traits:['goodNatured'],tags:['speech','repair','science'],appearance:1})
  // X01 moved the two old lane mouths out of pedestrian circulation.
  const cross=async id=>{
    const xy=await d.ev(id=>{
      const e=SERVANTS_ZONES[ACTIVE_ZONE_ID].exits.find(t=>t.to===id)
      return [e.x,e.y]
    },id)
    await d.cross(...xy,id)
  }
  if(await d.ev(()=>ACTIVE_ZONE_ID==='processingGate'))await cross('outerCourtyard')
  const dest=await d.ev(()=>{
    const p=SERVANTS_ZONES.outerCourtyard.mapper.scene.byHex.get('107,174')
    return [p.x,p.y]
  })
  await d.click(dest);await d.frames(4);await d.still()
  assert.deepEqual(await d.ev(()=>[ACTIVE_ZONE_ID,player.x,player.y]),['outerCourtyard',...dest])
  await cross('processingGate')
  await cross('outerCourtyard')
  assert.deepEqual(await d.ev(()=>[state.profile.name,state.appearance]),['Reed',start.appearance])
  pass('Approach the housing door, then deliberately return and enter the Courtyard')
  // Optional import from a real Annex save. Working hotspots alone
  // do not establish that the indoor painter submitted the scenery.
  if(process.env.GATE_ANNEX_SAVE){
    await p.keyboard.press('F7')
    await p.locator('#source').setInputFiles(process.env.GATE_ANNEX_SAVE)
    await p.locator('#saves').waitFor({state:'hidden'})
    const q=await district(p)
    await q.still()
    const stats=await q.ev(()=>{
      if(ACTIVE_ZONE_ID!=='processingAnnex'||!state.room)throw Error('Expected Annex save')
      const m=SERVANTS_ZONES.processingAnnex.mapper,enqueue=m.enqueue
      let painted=0
      m.enqueue=(list,...args)=>{
        enqueue(list,...args)
        for(const item of list)if(item.entry){
          const draw=item.draw
          item.draw=()=>{painted++;draw()}
        }
      }
      try{renderScene16()}finally{m.enqueue=enqueue}
      return [painted,m.scene.groundObjects.length]
    })
    assert(stats[0]>0&&stats[0]===stats[1],'Annex scenery missing')
    await snap('annex-interior')
    pass('Imported Annex submits its physical fittings and walls',stats)
  }
},'frontier.html?m01=1')
