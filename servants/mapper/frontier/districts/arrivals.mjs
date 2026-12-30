import {neighborhood} from '../../banks.mjs'

// Only adjacent, already resident artwork. Never prepare actors, move the
// player or write district state from a completion callback. The request
// belongs to this campaign frame and becomes irrelevant on a field trip.
export function openStreets(){
  let route, pages
  return (z, streets)=>{
    if(z.id!==window.ACTIVE_ZONE_ID || (route===window.mapperDistrict&&route?.id===z.id))return
    if(!window.frameElement || typeof createImageBitmap!=='function')return
    if(route&&window.mapperDistrict===route)delete window.mapperDistrict
    route=null
    if(!['processingGate','stacksTenements','outerCourtyard'].includes(z.id)||
        window.mapperSession||window.mapperDistrict)return
    pages??=neighborhood({limit:(navigator.deviceMemory<=4?112:260)*1048576})
    const current=route=window.mapperDistrict={id:z.id,pages}
    const valid=()=>current===window.mapperDistrict&&window.frameElement?.isConnected
    const images=new Map()
    let room=pages.stats().limit
    function add(img,width=img?.naturalWidth){
      if(!width||images.has(img))return
      const bytes=width*img.naturalHeight*4
      if(bytes>room)return
      room-=bytes
      images.set(img,width)
    }
    // The normal combat cache covers uniforms at yard scale. The slow
    // first paints are the portrait donors, A04 residents, rats and dog.
    const list=[z,...(z.exits||[]).map(e=>streets[e.to]).filter(Boolean)]
    for(const ward of list){
      if(ward.id==='processingGate'){
        for(const a of crew)add(Appearance.page(a.appearance))
        add(Appearance.page(npc.appearance))
      }
      if(ward.id==='stacksTenements'||ward.id==='outerCourtyard'&&ward.mapper?.buildings){
        for(const a of ward.zoneActors){
          if(ward.id==='outerCourtyard'&&ward.buildingFor(a.id)!=='stacksTenements')continue
          if(cityCast.has(a.skin))add(cityCast.page(a.skin))
          if(a.skin==='Rat')add(rats.page())
          if(a.appearance&&!a.hiddenWhen?.()&&(!a.showWhen||a.showWhen()))add(Appearance.page(a.appearance))
        }
      }
      if(ward.id==='outerCourtyard'){
        if(ward.dogStops)add(yardDog.page())
        // The gate guards' standing cell, all six directions.
        const guard=art.cast.Combat
        if(guard)add(guard,guard.naturalWidth/17)
        const walker=playerSkin()==='Vault'&&art.cast.Vault
        if(walker)add(walker,walker.naturalWidth*9/17)
      }
    }
    // Only the equipped gait, and only if there is room after the
    // arrival cast. A first sprint otherwise decodes a full atlas on input.
    for(const im of maleMotion.runningPages(playerSkin(),maleMotion.held()))add(im)
    pages.warm([...images],valid).catch(()=>{}) // Original blit stays available.
  }
}
