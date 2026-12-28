import {aftermath} from './traces.mjs'
import {arrivals,stagesOnRoad} from './verges.mjs'
import {roads} from './street.mjs'
import {weathering} from '../weathering.mjs'
import {outlying} from '../outlying.mjs'
import {remains} from './remains.mjs'
import {under} from './under.mjs'
import {farmsteads} from './farmsteads.mjs'
import {breakers} from './breakers.mjs'
import {tenements} from './households.mjs'
import {levels} from './levels.mjs'
import {capital} from './capital.mjs'
import {gecko} from './gecko.mjs'
import {modoc} from './modoc.mjs'
import {redding} from './redding.mjs'

export function settlements(root,reg){
  if(root.edition===5||!reg.has('tied-track'))throw Error('Start with the complete original Frontier.')
  Object.assign(root,{edition:5,title:'The Northern Frontier · F05'})
  capital(root,reg)
  const path=roads(root,reg)
  gecko(root,reg,path)
  modoc(root,reg,path)
  redding(root,reg,path)
  tenements(root)
  levels(root,reg,path)
  breakers(root,reg,path)
  farmsteads(root,reg,path)
  under(root,reg,path)
  outlying(root,reg)
  weathering(root,reg)
  remains(root,reg)
  arrivals(root)
  stagesOnRoad(root)
  aftermath(root)
  return root
}
