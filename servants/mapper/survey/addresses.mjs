import {arrivalMap,compile,hex,paths,restoredObject} from '../world.mjs'
import {ensure} from '../project.mjs'
import {beforeStreets} from './neighbourhoods.mjs'

// Caller must have validated the entire old record. Districts use
// migrateLot instead. The original graph keeps closed doors closed.
export function relocateField(field,map,reg){
  const previous=beforeStreets(map),region=field.visit.regions[map.id]
  if(previous===map||!region)return 0
  const layout=page=>{
    const area=arrivalMap(page,field.visit.flags)
    return compile({...area,objects:area.objects.map(o=>restoredObject(o,region))},reg)
  }
  const scene=layout(map)
  const player=field.visit.here===map.id?hex(map,...field.at.cell):null
  const living=Object.values(region.actors).filter(a=>!a.dead)
  if(player)living.unshift(player)
  const taken=new Set(living.map(a=>scene.at(a)))
  for(const e of map.exits)taken.add(scene.byHex.get(String(e.cell)))
  let old,moved=0
  for(const a of living){
    if(scene.at(a))continue
    old??=layout(previous)
    const origin=old.at(a)
    ensure(origin,'Invalid previous address in '+map.id)
    // A saved character can be inside a shut room. Require a walkable
    // neighbour, not membership of the outside spawn component.
    const where=[...paths(origin,{limit:6}).cost.keys()]
      .map(c=>scene.at(c)).find(c=>c?.near.length&&!taken.has(c))
    ensure(where,'No clear address near the former position in '+map.id)
    taken.add(where)
    if(a===player)field.at.cell=[where.col,where.row]
    else Object.assign(a,{x:where.x,y:where.y})
    moved++
  }
  return moved
}
