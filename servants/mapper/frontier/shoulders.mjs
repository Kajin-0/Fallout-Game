import {compile,hex,paths,restoredObject} from '../world.mjs'
import {ensure} from '../project.mjs'

// A roadside addition can cover a previous stopping place. Walk out on
// the original graph to a still reachable free tile. Do not displace an
// unaffected resident. This only runs on validated pre-verge records.
export function upgradeStops(field,prior,current,reg){
  let moved=0
  for(const m of current){
    const area=field.visit.regions[m.id]
    if(!m.trail||!area)continue
    const layout=map=>compile({...map,objects:map.objects.map(o=>restoredObject(o,area))},reg)
    const next=layout(m)
    const live=Object.values(area.actors).filter(a=>!a.dead)
    const player=field.visit.here===m.id?hex(m,...field.at.cell):null
    if(player)live.unshift(player)
    const reserved=new Set(live.map(p=>next.at(p)))
    let previous
    for(const p of live){
      if(next.at(p))continue
      previous??=layout(prior.find(o=>o.id===m.id))
      const reachable=paths(previous.at(p),{limit:3}).cost
      const n=[...reachable.keys()].map(c=>next.at(c)).find(c=>c&&next.cells.includes(c)&&!reserved.has(c))
      ensure(n,'No free approach to the changed roadside at '+m.id)
      reserved.add(n)
      if(p===player)field.at.cell=[n.col,n.row]
      else {p.x=n.x;p.y=n.y}
      moved++
    }
  }
  return moved
}
