'use strict'
// Measure the installed playfield across a live resize and a district
// crossing. Use the projected grid and painted layer, independent of fit().
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')

boot(async({p,assert,pass})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  // M01 now opens on the survey. Restore the small legacy intake first
  // so its gutter, outgoing grid and the original return still get tested.
  if(await d.ev(()=>ACTIVE_ZONE_ID==='outerCourtyard')){
    await d.ev(()=>{
      state.story.workStreet=false
      state.story.courtBuildings=false
      travelToZone('processingGate',undefined,true)
    })
    await d.frames(4)
  }
  async function measure(width,height){
    await p.setViewportSize({width,height})
    await d.frames(4)
    const view=await d.ev(()=>{
      const f=field.getBoundingClientRect(),w=world.getBoundingClientRect()
      const c=canvas.getBoundingClientRect()
      const grid=activeGrid(),origin=grid.find(a=>a.near.some(b=>b.y===a.y)&&a.near.some(b=>b.y!==a.y))
      const dx=Math.abs(origin.near.find(b=>b.y===origin.y).x-origin.x)
      const dy=Math.abs(origin.near.find(b=>b.y!==origin.y).y-origin.y)
      const row=dy*c.height/canvas.height,column=dx*c.width/canvas.width
      const margin=(a,b)=>a.left>b.left+.01||a.right<b.right-.01||a.top>b.top+.01||a.bottom<b.bottom-.01
      return {id:ACTIVE_ZONE_ID,field:[f.width,f.height],row,column,rows:f.height/row,
        centered:(w.width>f.width||Math.abs(w.left+w.right-f.left-f.right)<.02)&&
          (w.height>f.height||Math.abs(w.top+w.bottom-f.top-f.bottom)<.02),
        covered:!margin(c,{left:Math.max(f.left,w.left),right:Math.min(f.right,w.right),
          top:Math.max(f.top,w.top),bottom:Math.min(f.bottom,w.bottom)})}
    })
    assert(view.field[1]<height&&view.centered&&view.covered,JSON.stringify(view))
    assert(Math.abs(view.rows-380/12)<.001,JSON.stringify(view))
    assert(Math.abs(view.column/view.row-84/32)<.001)
    pass(width+'x'+height,view)
  }
  await measure(1024,768)
  await measure(1280,720)
  // The left gutter of the small intake map must not select edge terrain.
  const before=await d.ev(()=>[player.x,player.y])
  await d.click([-80,600])
  assert.deepEqual(await d.ev(()=>[player.x,player.y]),before)
  assert(await d.ev(()=>!player.moving&&!route.length&&!modal.open))
  const exit=await d.ev(()=>{
    const e=SERVANTS_ZONES[ACTIVE_ZONE_ID].exits.find(e=>e.to==='outerCourtyard')
    return [e.x,e.y]
  })
  await d.cross(...exit,'outerCourtyard')
  await d.still()
  await measure(1024,768)
  await measure(1280,720)
  await d.ev(()=>panBy26(50000,50000))
  await measure(1280,720)
  await d.key('Home')
  await d.frames()
  assert(await d.ev(()=>Math.abs(offsetX+player.x*sceneScale-lastWidth/2)<1))
},'frontier.html?m01=1')
