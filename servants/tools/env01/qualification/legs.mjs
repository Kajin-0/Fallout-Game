import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {key} from '../../../mapper/environment/plan.mjs'
// Longest exact shared legs. Both editions must take the same intermediate cells.
export function legs(path,graphs){
  const result=[path[0]]
  let i=0
  while(i<path.length-1){
    let j=path.length-1
    for(;j>i;j--){
      const targets=path.slice(i+1,j+1).map(String)
      if(graphs.every(sc=>{
        const a=sc.byHex.get(String(path[i])),b=sc.byHex.get(String(path[j]))
        const steps=W.route(a,b)
        return steps?.length===targets.length&&steps.every((p,k)=>key(p)===targets[k])
      }))break
    }
    assert(j>i,'Required route unavailable at '+i)
    result.push(path[j]);i=j
  }
  return result
}
