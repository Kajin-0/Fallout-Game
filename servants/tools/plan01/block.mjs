import {palette,print} from '../../mapper/environment/soil.mjs'
import {pad} from '../gen02/library.mjs'
import {street} from '../gen02/modular/lots.mjs'
import {build} from '../gen02/modular/build.mjs'
import {generate} from '../vert01/workshop.mjs'
import {study} from './study.mjs'

export function avenue(lib,seed,types=['home','shop','workshop']){
  const road=49,requests=[],lots=[]
  let x=32,last
  for(const type of types){
    const {d,metrics}=study(lib,type,seed,{avoid:last?[last]:[]})
    requests.push({d,origin:[x,road-2-d.height]})
    last=metrics.mask
    x+=d.width+4
  }
  const m=pad(lib.ctx,{width:x-36,height:12,ref:'Service lane'})
  for(const {d,origin} of requests)lots.push(build(lib,d,m,origin).metrics)
  const root=JSON.parse(street(lib,m,requests))
  const pick=palette(lib.ctx.reg),map=root.maps[0]
  // Detached lane on a disposable empty pad. Shared EDG transition vertices.
  for(const k in map.terrain){
    const [u,v]=k.split(',').map(Number)
    if(v>=road&&v<=road+3)
      map.terrain[k]=print(map,pick,u,v,v===road?12:v===road+3?3:15,seed)
  }
  return {root,metrics:{lots,road,seed}}
}
export function vertical(lib,seed,type){
  const {d}=study(lib,'workshop',seed)
  const {root,proof}=generate(lib,seed,type,d)
  return {root,metrics:proof}
}
