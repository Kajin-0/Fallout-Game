'use strict'
// District changes and interior positions are staged. Hit tests and text
// come from the live game. All targets get an actual pointer click.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const fs=require('node:fs')
boot(async ctx=>{
  const {p,pass,assert}=ctx,n=north(ctx),d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const data=await d.ev(async()=>{
    const targets=[...DistrictDetails.entries.values()]
    if(!SERVANTS_ZONES.processingGate.five)return targets
    const {address}=await import('/mapper/world.mjs')
    const sites=[]
    for(const [id,items] of DistrictDetails.places){
      const z=SERVANTS_ZONES[id]
      const {scene:s}=z.activate()
      for(const t of items){
        const buildingId=s.ids.get(t.subject)?.o.onRoof?undefined:t.goal&&s.roofCells.get(address(s.map,t.goal))
        const dest=buildingId&&s.cells.find(c=>s.roofCells.get(address(s.map,c))===buildingId&&
          c.near.length>2&&!z.zoneActors?.some(a=>s.at(a)===c))
        if(buildingId&&!dest)throw Error('No surveying position inside '+buildingId)
        sites.push({...t,buildingId,dest:dest&&[dest.x,dest.y]})
      }
    }
    return sites
  })
  const base=await p.locator('iframe').boundingBox()
  const list=[],misses=[]
  const shots=['mend','leftBed','gear','berth','coldAsh','district','palm','nail','tally','gold','fire','connar','manifest']
  for(const z of new Set(['processingGate',...data.map(r=>r.zone)])){
    const group=data.filter(r=>r.zone===z)
    for(const room of new Set([undefined,...group.map(r=>r.buildingId)])){
      await d.ev(([z,room,target])=>{
        if(z!=='processingGate'||SERVANTS_ZONES[z].five){
          travelToZone(z,target||({fieldPost:[1500,312],barracks:[545,370],corrections:[789,516]})[room],true)
        }
        setYardMode16('command',true)
      },[z,room,group.find(m=>m.buildingId===room).dest])
      await d.still()
      await d.ev(()=>{
        const plate=document.querySelector('#plate')
        if(plate instanceof HTMLCanvasElement){
          if(plate!==SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.ground)throw Error('Stale floor')
        }else return plate.decode()
      })
      await d.frames(5)
      if(room==='barracks'){
        const overhead=await d.ev(()=>{
          floats16=[]
          window.runZoneAction(ACTIVE_ZONE_ID,'barracksServant')
          return !modal.open && floats16.at(-1)?.who?.id==='barracksServant'
        })
        assert(overhead,'No questions yet at the laundry')
      }
      const dom=await d.ev(()=>Array.from(document.querySelectorAll('[data-district-look]'),b=>[b.dataset.districtLook,b.hidden]))
      assert.equal(dom.length,group.length,z)
      assert(!await d.ev(()=>!!document.querySelector('[data-district-look][data-zone-prop]')),z)
      if(!room)for(const m of group.filter(r=>r.buildingId))if(!dom.some(([k,h])=>k===m.detail&&h))misses.push([z,m.detail,'visible outside '+m.buildingId])
      for(const m of group.filter(r=>r.buildingId===room)){
        const point=await d.ev(id=>{
          const button=document.querySelector('[data-district-look="'+id+'"]')
          const rect=field.getBoundingClientRect(),box=button.getBoundingClientRect()
          panBy26(box.left+box.width/2-rect.left-rect.width/2,box.top+box.height/2-rect.top-rect.height/2)
          const b=button.getBoundingClientRect()
          const prev=state.history.at(-1),other=[]
          for(const i of [.5,.25,.75,.09,.91])for(const j of [.5,.3,.7,.12,.88]){
            const x=b.x+b.width*i,y=b.y+b.height*j
            const hit=document.elementFromPoint(x,y)
            if(hit===button)return {x,y,i,j,prev}
            other.push(hit?.dataset?.zoneProp||hit?.id||hit?.className)
          }
          return {hidden:button.hidden,rect:[b.x,b.y,b.width,b.height],other:[...new Set(other)]}
        },m.detail)
        if(!point.x){misses.push([z,m.detail,point]);continue}
        await p.mouse.click(base.x+point.x,base.y+point.y)
        const text=await d.ev(()=>state.history.at(-1))
        if(!text||text===point.prev||!(text===m.examine||text===m.extra?.[2])){
          misses.push([z,m.detail,'click',text?.slice(0,51)])
          if(await d.ev(()=>modal.open))await d.key('Escape')
          continue
        }
        list.push([z,m.detail,point.i,point.j,text])
        if(m.detail==='berth'){
          const offered=await d.ev(()=>{
            window.runZoneAction(ACTIVE_ZONE_ID,'barracksServant')
            return modal.open&&pane.innerText.includes('sheet went missing')
          })
          assert(offered,'Inspecting the crowded cot should lead to Edie')
          await n.show('short-sheet')
          await d.pick(/sheet went missing/)
          await d.key('Escape')
          await d.still()
          assert(await d.ev(()=>state.story.districtLife.acts.shortSheet===1))
          pass('Overhead reply until the cot is examined, then ask the laundress for the job')
        }
        if(shots.includes(m.detail))await n.show('detail-'+m.detail)
      }
      const solid=await d.ev(()=>{
        setYardMode16('move',true)
        return Array.from(document.querySelectorAll('[data-district-look]')).find(b=>getComputedStyle(b).pointerEvents!=='none')?.dataset.districtLook
      })
      assert(!solid,solid)
    }
    console.log(z,list.length,misses.length)
  }
  fs.writeFileSync(ctx.file('points.json'),JSON.stringify({list,misses},null,2))
  assert.deepEqual(misses,[])
  assert.equal(list.length,data.length)
  pass('Scenery, real mouse clicks and text, cutaway, clear movement cursor',{items:list.length,plates:new Set(list.map(r=>r[0])).size})
},entry)
