import {developed,briefs} from '../architecture/neighborhood.mjs'
import {streams} from '../inputs.mjs'
import {workings} from './works.mjs'
import {floors} from './stack.mjs'

export function pit(ctx,spec,changes={}){
  const rng=streams(spec.seed,'below/')
  const program={upper:'lodging',pit:'cut',secret:{business:'saloon',room:'casks',cellar:'cellar'},
    mine:workings(rng.get('mine')),friend:true}
  const result=developed(ctx,spec,{...briefs.mine,generation:'loc02/v2.6',floors:floors(program),...changes})
  Object.assign(result.manifest.seeds,rng.seeds)
  return result
}
