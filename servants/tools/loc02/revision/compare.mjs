import {custom} from '../../loc03/block.mjs'
import {fieldStudy} from '../benchmarks/build.mjs'
import {construction} from './construction.mjs'

// Costs are a preference, after hard checks. Both terms are walked hex
// steps. A low mean cannot bury an unusually long last delivery.
export function preference(x){
  const {checks,stationWalks}=x.manifest
  const steps=checks?checks.flatMap(m=>Object.values(m.access).flatMap(r=>[r.into,r.delivery])):stationWalks
  if(!steps?.length||steps.some(n=>!Number.isInteger(n)||n<0))throw Error('Missing measured approaches.')
  const mean=steps.reduce((sum,v)=>sum+v,0)/steps.length
  const longest=Math.max(...steps)
  return {mean:+mean.toFixed(2),longest,samples:steps.length,cost:+((mean+longest)/2).toFixed(3)}
}
export function reason(error){
  const message=String(error.message||'').split('\n')[0].trim()
  if(!message||message.length>240||/([\\]|\/home\/|\/tmp\/|\bENO[A-Z]+\b)/.test(message))
    return 'Check installed inputs and the same request with the CLI.'
  return message
}

export function compare(ctx,spec){
  const rows=[],accepted=[]
  for(let i=0;i<3;i++){
    const seed=spec.seed+i
    try{
      const build=spec.recipe==='town/mine'?construction:spec.recipe==='study/custom'?custom:fieldStudy
      const result=build(ctx,{...spec,seed})
      const soft=preference(result)
      rows.push({seed,hard:[],soft,sha256:result.sha256})
      accepted.push({seed,soft,result})
    }catch(e){
      rows.push({seed,hard:[reason(e)]})
    }
  }
  accepted.sort((x,y)=>x.soft.cost-y.soft.cost||x.seed-y.seed)
  return {version:1,rows,choices:accepted.map(a=>a.result)}
}
