// Node-only street fixtures. The oracle uses separating axes and no
// spatial index to catch missed joins in the production ray and router.
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {compose} from './frontier/world.mjs'
import {settlements} from './frontier/districts/settlements.mjs'
import {streets} from './frontier/districts/passages.mjs'

export const towns={
  city:Object.values(streets),
  gecko:'fork minutes harp dressings heaps sort apron gallery meter return hall white'.split(' '),
  modoc:'supper porches brush pens soak acres ghost cellars barn'.split(' '),
  redding:'downtown tables arcade sheriff heights offices headframe drift hoof siding beds platform'.split(' ')
}
export function inspect(kit){
  const base=W.prototypes(JSON.parse(readFileSync(kit+'/catalog.json')))
  const root=settlements(compose(X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),base),base),base)
  const reg=X.registry(base,root)
  const scenes=function*(){
    for(const [region,ids] of Object.entries(towns))
      for(const id of ids)yield {region,id,scene:W.compile(X.page(root,id),reg)}
  }
  return {reg,root,scenes}
}
export function cuts(poly,a,b){
  const axis=(dx,dy)=>{
    const u=dx*a.y-dy*a.x,v=dx*b.y-dy*b.x
    const lo=Math.min(u,v)-1e-6,hi=Math.max(u,v)+1e-6
    return poly.every(p=>dx*p.y-dy*p.x<lo)||poly.every(p=>dx*p.y-dy*p.x>hi)
  }
  if(axis(a.x-b.x,a.y-b.y))return false
  let prev=poly.at(-1)
  for(const p of poly){
    if(axis(p.x-prev.x,p.y-prev.y))return false
    prev=p
  }
  return true
}
export function screens(layer,a,b){
  const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),r=Math.max(a.x,b.x),d=Math.max(a.y,b.y)
  return layer.filter(f=>f.r>=x&&f.l<=r&&f.b>=y&&f.t<=d&&cuts(f.poly,a,b))
}
