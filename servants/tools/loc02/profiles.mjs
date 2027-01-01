import {profiles,brief} from '../../mapper/location-brief.mjs'
import {landscape} from './terrain.mjs'
import {sha} from './inputs.mjs'

export const landscapeSeeds=[271101,271102,271103]
export function* matrix(ctx,list=profiles){
  const groups=new Set()
  for(const {id} of list)for(const seed of landscapeSeeds){
    const spec=brief({version:2,recipe:'landscape/terrain',profile:id,seed})
    const before=performance.now()
    try{
      const value=landscape(ctx,spec)
      const {manifest,text,report}=value
      const key=sha([JSON.parse(text).maps[0].terrain,manifest.roads])
      if(groups.has(key))throw Error('Duplicate support and street arrangement.')
      groups.add(key)
      yield {spec,ok:true,ms:Math.round(performance.now()-before),value,key,warnings:report.warnings}
    }catch(error){
      yield {spec,ok:false,ms:Math.round(performance.now()-before),message:error.message,stack:error.stack}
    }
  }
}
