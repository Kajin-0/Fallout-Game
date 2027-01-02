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

export function stockContact(root,source,actor){
  // Only an explicit multi-hex stabled animal. Original surveys and the
  // campaign's grazing system retain their own body and movement rules.
  if(root?.location?.version===2&&source.skin==='Brahmin'&&source.multiHex===true)
    actor.multiHex=true
}
