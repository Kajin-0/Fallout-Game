// Editor transaction helpers. No hook is installed in play.
import * as W from '../world.mjs'
import {ensure} from '../project.mjs'

const key=c=>c.col+','+c.row
const distance=(a,b)=>Math.hypot((a.x-b.x)/84,(a.y-b.y)*Math.sqrt(.75)/32)
export function guards(map,reg,entries,options){
  const reserved=[map.spawn,...(map.exits||[]).flatMap(e=>[e.cell,...e.cells||[]]),
    ...(map.actors||[]).map(a=>a.cell).filter(Boolean),...options.keep||[]]
  const points=reserved.map(c=>W.hex(map,...c))
  const route=(options.route||[]).map(c=>W.hex(map,...c))
  const doors=map.objects.filter(o=>o.door||o.action||o.container)
  const occupied=new Set(map.objects.map(o=>key(W.hexAt(map,o))))
  const before=W.compilePlay(map,reg)
  for(const o of entries){
    const c=W.hexAt(map,o),k=key(c)
    ensure(c.x===o.x&&c.y===o.y&&before.byHex.has(k)&&!occupied.has(k),'Occupied or off the playable lattice.')
    occupied.add(k)
    const wide=o.multiHex?1:0
    ensure(points.every(p=>distance(o,p)>1.01+wide)&&doors.every(p=>distance(o,p)>2.01+wide),
      'Protect entries, working faces and door swings.')
    ensure(route.every(p=>distance(o,p)>wide+.01),'Keep the path clear.')
    const box=W.describePlacement(o,reg,map).rect
    for(const p of [...route,...points]){
      // Reject an approach obscured by a tall foreground bounding box.
      if(o.y>p.y&&box.h>110&&p.x+18>box.x&&p.x-18<box.x+box.w&&
          p.y>box.y&&p.y-148<box.y+box.h)throw Error('Preserve the approach sightline.')
    }
  }
  return before
}
export function connected(before,after,options){
  ensure(after.start,'Blocked start.')
  const reached=new Set(before.cells.map(key))
  ensure(!after.islands.some(c=>reached.has(key(c))),'That would isolate walkable ground.')
  for(const [a,b] of options.sight||[]){
    const ends=[a,b].map(c=>W.hex(after.map,...c))
    for(const k of ['sight','shot'])
      ensure(W.ray(before,k,...ends).id===W.ray(after,k,...ends).id,'Keep the '+k+' lane clear.')
  }
}

const art=(reg,id)=>reg.get(id)?.tags?.[2]||''
const ground={
  earth:/^edg(?:[1-7]|s)/, field:/^gar2/, green:/^grass/,
  verge:/^(edg|curb|crbm)/, bank:/^(edg|shore0[1-7]$)/,
  apron:/^(edg|cmt|crbm|curb)/
}
export function support(m,reg,o,d){
  const id=m.terrain[W.address(m,o)],name=art(reg,id)
  ensure(reg.get(id)?.survey&&ground[d.surface]?.test(name),'Needs '+d.surface+' ground.')
  return id
}

// Ordinary tiles outlive the binding once a painter overrides them.
// Lift all moving prints before laying any back, even on a one-step move.
export function adjustGround(before,after,reg,options={}){
  const prior=new Map(before.objects.map(o=>[o.id,o]))
  const moving=[],stamps=[]
  const fixed=new Set()
  for(const o of after.objects){
    if(!o.prefab?.source?.startsWith('env-')||!o.prefab.surface)continue
    const old=prior.get(o.id)
    if(!old)continue
    const from=W.address(before,old),to=W.address(after,o)
    if(!o.bundle||after.terrain[from]!==old.soil?.print)delete o.soil
    if(o.x===old.x&&o.y===old.y){
      if(o.soil)fixed.add(from)
      continue
    }
    moving.push(o)
    if(!o.soil||from===to)continue
    ensure(reg.get(o.soil.under)?.layer==='terrain','Invalid substrate.')
    after.terrain[from]=o.soil.under
    stamps.push([o,to])
  }
  if(!moving.length)return
  const ids=new Set(moving.map(o=>o.id))
  const empty={...after,objects:after.objects.filter(o=>!ids.has(o.id))}
  guards(empty,reg,moving,options)
  for(const o of moving)support(after,reg,o,o.prefab)
  for(const [o,k] of stamps){
    const under=after.terrain[k]
    if(fixed.has(k)||art(reg,under).slice(0,4)!==art(reg,o.soil.print).slice(0,4)){
      delete o.soil
      continue
    }
    fixed.add(k)
    o.soil.under=under
    after.terrain[k]=o.soil.print
  }
  connected(W.compilePlay(before,reg),W.compilePlay(after,reg),options)
}
