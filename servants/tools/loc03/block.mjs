import {extraBeds} from '../loc02/people/quarters.mjs'
import {developed} from '../loc02/architecture/neighborhood.mjs'
import {rule} from '../../mapper/loc02/geography.mjs'

// A new single surface with no inherited cast, story hooks or exits.
export function custom(ctx,spec){
  const land=rule(spec.profile)
  const purpose={anchor:spec.purpose,living:spec.purpose==='home'?'shop':'home'}
  const brief={title:'Unnamed',profile:land.id,work:spec.purpose,resource:land.resource,
    history:'A street with local services.',conditions:spec.conditions,purpose,
    wards:[{id:'block',name:'Main street',pave:land.family==='urban'||land.family==='industrial',
      position:[0,0],uses:Object.keys(purpose)}],
    bounds:[20,23,80,77],journeys:[{role:'public',stops:Object.keys(purpose)}]}
  if(spec.bunks)brief.reserveHousing=options=>extraBeds(options,spec.bunks)
  if(spec.stockPen)brief.pens=['anchor']
  const result=developed(ctx,spec,brief)
  result.manifest.walk='Use the front door, inspect the work station and walk to the next lot.'
  return result
}
