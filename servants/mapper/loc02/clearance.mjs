// NPC travel, including time away, uses the arrival on the opposite
// record. A down ladder's own arrival belongs to the floor below. Keeping
// that hex free here instead strands the party on their return.
const landings=new WeakMap()
export function returnsTo(root,map){
  if(root?.location?.version!==2||!map.dutyDoors)return []
  let result=landings.get(map)
  if(result?.root===root)return result.cells
  const unique=new Map()
  for(const other of root.maps)for(const e of other.exits||[]){
    if(e.to!==map.id)continue
    for(const h of [e.arrival,e.vertical?.party])if(h)unique.set(String(h),h)
  }
  const cells=[...unique.values()]
  // Runtime maps are cloned on entry. Cache only addresses, not scenes,
  // people or walk nodes. A new project receives a fresh reservation set.
  landings.set(map,{root,cells})
  return cells
}

// In a one-hex door a resident bound out and an arriving player can
// reserve each other's next step. Only when no onward plan is available,
// retreat one actual stride toward the room, then clear its inside pad.
// Never open a leaf, cross the player's body or queue on a reserved pad.
export function yieldDoor(session,from,taken,arcs){
  if(session.root?.location?.version!==2)return
  const player=session.api.player?.cell
  for(const {to,o} of arcs.get(player)||[]){
    if(!o.door.open||o.lock||o.door.locked||o.trap)continue
    const mouth=session.zone.mapper.scene.at(o)
    if(!mouth||mouth===player||!mouth.near.includes(player))continue
    if(from===mouth&&from.near.includes(to)&&!taken.has(to))return to
    if(from===to&&from.near.includes(mouth))
      return from.near.find(c=>!taken.has(c)&&c!==mouth&&!mouth.near.includes(c))
  }
}

export function stockContact(root,source,actor){
  // Only an explicit multi-hex stabled animal. Original surveys and the
  // campaign's grazing system retain their own body and movement rules.
  if(root?.location?.version===2&&source.skin==='Brahmin'&&source.multiHex===true)
    actor.multiHex=true
}
