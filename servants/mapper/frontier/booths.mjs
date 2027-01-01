// Runs in the actual Act I frame. The parent supplies the same registered
// kit the mapper uses. Only the apron geometry and scenery are replaced.
import {aprons,districts,posts,clearance} from './apron.mjs'
import {prepare} from '../session.mjs'
import {manifest} from '../project.mjs'

export async function install({kit,drafts,edition,current}){
  if(edition===5)return (await import('./districts/municipal.mjs')).installTown({kit,drafts,current})
  const maps=drafts||aprons(kit.reg)
  const pieces=[...new Set(maps.flatMap(m=>manifest(m,kit.reg).pieces))]
  await kit.prepare(pieces)
  // Both courtyards can be crossed synchronously through the old router.
  // Keep their live pieces with the two old district image elements.
  const store={reg:kit.reg,art:new Map(pieces.map(id=>[id,kit.art.get(id)]))}
  for(const [i,id] of districts.entries()){
    const z=SERVANTS_ZONES[id]
    if(!z||maps[i].width!==z.width||maps[i].height!==z.height||z.gridYStart!==maps[i].hexY)
      throw Error('District grid changed. Restore the original dimensions.')
    const {zone:{mapper:m}}=await prepare(maps[i],store)
    clearance(m.scene,z,i,SERVANTS_NPCS)
    // Keep the existing <img> when returning from a legacy room. Only the
    // tiled floor is cached. Roof groups, walls and people remain dynamic.
    const blob=await new Promise(done=>m.ground.toBlob(done))
    const image=new Image()
    image.src=URL.createObjectURL(blob)
    await image.decode()
    delete m.ground
    m.image=image
    if(i===0)art.yard=image
    z.mapper=m
    z.plate=image.src
    z.buildings=[]
    z.walls=[]
    z.blockedPolys=[]
    z.solidPolys=[]
    m.cells=m.scene.cells
    m.use=(key,item)=>window.runZoneAction(id,key,item)
    if(i===1){
      // Reuse the interactive clinic, board, tavern and freight markers.
      // The pack animal is the same local model in the modular kit.
      delete z.zoneProps.packBrahmin.scenery
      delete z.zoneProps.packRail.scenery
      for(const a of z.zoneActors){
        if(posts[a.id])Object.assign(a,structuredClone(posts[a.id]))
      }
      const hidden=m.hidden
      m.hidden=t=>t?.id==='stampPress'?(m.reveal.get('field')??0)<.18:
        t?.kind==='prop'?false:hidden(t)
    }
  }
  // The regular restart path will do the same after character selection.
  resetField()
  initCombat()
  fit()
  renderScene16()
}
