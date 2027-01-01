import {hash} from '../gen01/stop.mjs'
import {read} from './scan.mjs'
export const reviews=read(new URL('./review.json',import.meta.url))
// Ignore texture, registration of the roof, duplicate stacks and furnishings.
export function planKey(m,reg){
  const a=m.objects.filter(o=>reg.get(o.proto).layer==='walls')
  const x=Math.min(...a.map(o=>o.x)),y=Math.min(...a.map(o=>o.y))
  return hash([...new Set(a.map(o=>[o.x-x,o.y-y,o.door?'d':'w'].join()))].sort()).slice(0,16)
}
