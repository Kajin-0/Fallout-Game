// Private overlay compiler utilities. Select a real walkable approach in the
// requested component. A missing door must never be solved by crossing a wall.
import * as W from '../world.mjs'
import {ensure,unlocked} from '../project.mjs'

export const pin=c=>[c.col,c.row]
export const distance=(p,q)=>Math.hypot((p.x-q.x)/84,(p.y-q.y)/48)
export function street(map,reg){
  const now=W.compile(map,reg)
  // Only ordinary swinging doors can be counted on.
  const doors=map.objects.filter(o=>o.door?.locked)
  const hypothetical=unlocked(map)
  for(const door of doors){
    const o=hypothetical.objects.find(p=>p.id===door.id)
    if(o)o.door=door.door
  }
  const open=W.compile(hypothetical,reg)
  const occupied=W.occupancy(open,map.actors||[])
  const from=W.paths(open.start,{occupied})
  const busy=new Set([String(map.spawn),...(map.exits||[]).map(e=>String(e.cell))])
  const possible=[]
  for(const c of from.prev.keys()){
    const real=now.byHex.get(String(pin(c)))
    if(real?.near.length&&c.near.length>=2&&!occupied.has(c))possible.push(c)
  }
  function reserve(at,limit=Infinity,accept=()=>true){
    const focus=W.hex(map,...at)
    let nearest,score=Infinity
    for(const c of possible){
      const d=distance(focus,c)
      if(d>=score||busy.has(String(pin(c)))||!accept(c))continue
      nearest=c;score=d
    }
    ensure(nearest&&score<=limit,'No approach on '+map.id+' at '+at+' (nearest '+score+')')
    busy.add(String(pin(nearest)))
    return pin(nearest)
  }
  return {now,open,from,occupied,reserve,possible}
}

// Use the declared destinations and explicit pairs. Scripts, lift numbers
// and an empty target are never interpreted as authority to add a route.
export function crossing(project,reg,a,b,id,minutes,limit=4){
  const legs=[a,b].map(([m,at,label],i)=>{
    const map=project.maps.find(f=>f.id===m)
    ensure(map&&at&&map.exits.every(e=>e.id!==id),'Duplicate crossing '+id+' on '+m)
    const cell=street(map,reg).reserve(at,limit)
    return {map,cell,label}
  })
  const [left,right]=legs
  ensure(left.map!==right.map&&Number.isInteger(minutes)&&minutes>0,'Invalid passage')
  const add=(p,q)=>p.map.exits.push({id,cell:p.cell,label:p.label||('To '+q.map.title).slice(0,64),
    to:q.map.id,target:id,minutes})
  add(left,right);add(right,left)
  return legs.map(v=>[v.map.id,v.cell])
}
