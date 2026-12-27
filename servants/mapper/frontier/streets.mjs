import {matches} from '../ledger.mjs'
import {page} from '../project.mjs'

// Public lanes only. Arrival at a neighboring map never confers entry to
// the shaft, the ambush, a basement or a closed crossing.
const publicStreets={
  wells:['yard','square','works'],
  modoc:['supper','creek','scales-m','acres','barn']
}
export function lanes(r,field){
  if(!field||r.trip||r.survey?.camp||field.visit.flags['m-dark'])return []
  const maps=publicStreets[r.at]
  if(!Array.isArray(maps)||!maps.includes(field.map.id))return []
  const visited=id=>field.visit.regions[id]?.visits>0
  return (field.map.exits||[]).filter(e=>maps.includes(e.to)&&visited(e.to)&&
    !(page(field.root,e.to)?.elevation<0)&&matches(field,e.when))
}
