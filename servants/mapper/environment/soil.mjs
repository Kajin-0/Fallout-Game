// P18. Shared vertices choose the dominant material. Boundary pieces are
// selected by the exposed U/V sides observed in the unbound EDG family.
// Keep the signed axes. No image operations or shuffled architectural joins.
import {ensure} from '../project.mjs'
import {name,dirt} from './plan.mjs'
import {preferFinish,reconcile} from './faces.mjs'
import {finish} from './joins.mjs'
import {random} from './shapes.mjs'
export function noise(seed,x,y,salt=0){
  let h=(seed^Math.imul(x,0x85ebca6b)^Math.imul(y,0xc2b2ae35)^Math.imul(salt,0x27d4eb2f))>>>0
  h=Math.imul(h^h>>>16,0x7feb352d)
  h=Math.imul(h^h>>>15,0x846ca68b)
  return ((h^h>>>16)>>>0)/4294967296
}
export function smooth(seed,x,y,n,salt){
  const u=Math.floor(x/n),v=Math.floor(y/n),curve=f=>f*f*(3-2*f)
  const i=curve(x/n-u),j=curve(y/n-v)
  const row=k=>(1-i)*noise(seed,u,k,salt)+i*noise(seed,u+1,k,salt)
  return (1-j)*row(v)+j*row(v+1)
}
export function palette(reg){
  const bank=new Map()
  for(const [id,p] of reg)if(p.survey&&p.layer==='terrain')bank.set(name(reg,id),id)
  return a=>{
    ensure(bank.has(a),'Missing native floor '+a)
    return bank.get(a)
  }
}
const flat=[5000,5000,5001,5002,5003,5004,5005,5006,5007,5008]
const broken=[4000,4001,4002,4003,4004,4005,4006,4007,4008,2003,3000]
// Ordered NW, NE, SE and SW in floor coordinates. Ambiguous saddles
// use the mixed prints. These are empirical choices, not a FRM bit field.
const sides=[flat,[6011,7001],[6008,7000],[1001,6009],[6000,6001],
  [3000,2003],[2000,6004],[6007,6009],[6003,6002],[1002,1003,6005],
  [3000,2003],[6010,7003],[2001,2002,3001],[6006,7002],[6004,6007],broken]

export function soil(map,reg,plan,profile,seed,adaptive=false){
  const pick=palette(reg),vertices=new Map(),hist=Array(16).fill(0)
  const {tiles}=plan
  function rough(u,v){
    const k=u+','+v
    if(vertices.has(k))return vertices.get(k)
    const near=[[u,v],[u-1,v],[u,v-1],[u-1,v-1]].map(p=>tiles.get(p.join())).filter(Boolean)
    const path=Math.min(...near.map(t=>t.route)),road=Math.min(...near.map(t=>t.road))
    const base=.44*smooth(seed,u,v,6,5)+.32*smooth(seed,u,v,2.4,7)+.24*noise(seed,u,v,11)
    let h=base-profile.cut
    if(near.some(t=>t.zone==='wear'))h+=.25
    if(near.some(t=>t.building<3))h+=.09
    if(road<3)h+=.13
    if(path<1&&road>1)h-=.28
    else if(path<=2)h+=.09
    const r=h>0
    vertices.set(k,r)
    return r
  }
  for(const t of tiles.values()){
    const {u,v,k}=t
    // Broad fields promote islands and leave unoccupied runs. Fine noise
    // is shared by both passes so structural groups can shelter their toes.
    const f=.64*smooth(seed,u,v,6,17)+.36*smooth(seed,u,v,3,23)
    t.mass=t.zone==='grove'?1:t.zone==='sparse'?.08:f
    t.density=t.legal?Math.max(.005,t.mass-.28)**2:0
    if(!t.paint)continue
    const mask=+rough(u,v)+2*rough(u+1,v)+4*rough(u+1,v+1)+8*rough(u,v+1)
    hist[mask]++
    t.mask=mask
    map.terrain[k]=print(map,pick,u,v,mask,seed)
  }
  const canopy=map.objects.filter(o=>/^tre/.test(name(reg,o.proto))).length
  finish(tiles,map,pick,random(seed),profile.cut,canopy/Math.max(1,tiles.size),adaptive)
  for(const t of tiles.values())if(t.paint)t.a=name(reg,map.terrain[t.k])
  const bank=new Set()
  for(const p of reg.values())if(p.survey&&p.layer==='terrain'&&dirt(p.tags[2])&&
    (p.registration||p.extra||p.reviewPaint))bank.add(p.tags[2])
  preferFinish(tiles,bank,(t,options)=>{
    const a=options[Math.floor(noise(seed,t.u,t.v,77)*options.length)]
    map.terrain[t.k]=pick(a)
    return a
  })
  if(map.streetBounds)reconcile(map,reg,k=>tiles.get(k)?.paint)
  return hist
}


// Share the exact same directed prints and anti-repeat rule with local brushes.
export function print(map,pick,u,v,mask,seed){
  const pool=sides[mask],a=map.terrain[[u-1,v]],b=map.terrain[[u,v-1]]
  let choices=pool
  if(noise(seed,u,v,18)>.17){
    const other=pool.filter(n=>{const id=pick('edg'+n);return a!==id&&b!==id})
    if(other.length)choices=other
  }
  return pick('edg'+choices[Math.floor(noise(seed,u,v,19)*choices.length)])
}
