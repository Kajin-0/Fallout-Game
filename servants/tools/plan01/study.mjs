import assert from 'node:assert/strict'
import {hash} from '../gen01/stop.mjs'
import {draw,inside} from './network.mjs'
import {build} from '../gen02/modular/build.mjs'

// Dihedral normalization is for measurement only. Never transform donor art.
export function outline(d){
  const seats=d.rows.flatMap((row,y)=>row.flatMap((r,x)=>inside(r)?[[x,y]]:[]))
  const keys=[]
  for(const flip of [false,true])for(const a of [-1,1])for(const b of [-1,1]){
    const points=seats.map(([x,y])=>flip?[a*y,b*x]:[a*x,b*y])
    const min=i=>Math.min(...points.map(p=>p[i])),x=min(0),y=min(1)
    keys.push(points.map(([u,v])=>[u-x,v-y].join()).sort().join(';'))
  }
  return hash(keys.sort()[0]).slice(0,16)
}
export const routes=d=>d.links.map(e=>[...e].sort().join('-')).sort().join(' ')
export function study(lib,brief,seed,{lot=[23,17],avoid=[],limit=24}={}){
  const rejected=[]
  assert(Number.isInteger(limit)&&limit>=1&&limit<=24)
  for(let attempt=0;attempt<limit;attempt++){
    try{
      const d=draw(brief,seed,attempt,lot)
      const mask=outline(d)
      assert(!avoid.includes(mask),'Repeated adjacent mask')
      const result=build(lib,d)
      // Native rounding can produce a signed zero. JSON has one zero.
      for(const part of Object.values(result.metrics.bill))for(const axis of ['i','j'])
        if(Object.is(part[axis],-0))part[axis]=0
      return {...result,d,metrics:{...result.metrics,mask,route:routes(d),rejected,sha:hash(result.text)}}
    }catch(e){
      if(!(e instanceof assert.AssertionError)&&!e.message.startsWith('No companion space'))throw e
      rejected.push({attempt,reason:e.message.split('\n')[0]})
    }
  }
  throw Object.assign(new Error('No accepted partition for '+brief+' '+seed),{rejected})
}
