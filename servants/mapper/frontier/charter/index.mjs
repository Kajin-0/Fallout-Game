import {errands} from './chores.mjs'
import {weather} from './signs.mjs'
import {missing} from './missing.mjs'
import {service} from './service.mjs'
import {dressShelves} from './keepsakes.mjs'
import {housework} from './housework.mjs'
import {bypaths} from './bypaths.mjs'
import {ways} from './ways.mjs'
import {wayside} from './wayside.mjs'
import {breakwater} from './breakwater.mjs'
import {munitions} from './munitions.mjs'
import {neon} from './neon.mjs'
import {settleIn} from './later.mjs'
import {dress} from './details.mjs'
import {layOut} from './palming.mjs'
import {talents} from './talents.mjs'
import {bindWork} from './handwork.mjs'
import {flour} from './flour.mjs'
import {adits} from './adits.mjs'
import {maize} from './maize.mjs'
import {homecoming} from './homecoming.mjs'
import {shed} from './shed.mjs'
import {trust} from './trust.mjs'
import {railhead} from './railhead.mjs'
import {landings} from './landings.mjs'
import {roads} from '../districts/street.mjs'
import {ensure} from '../../project.mjs'

// F06 is additive to the F05 district contract. Keep edition 5 (the
// geometry and city permissions), separate the campaign and editor stores.
export function extend(root,reg){
  ensure(root.edition===5&&!root.charter,'Open the four-town starting project first.')
  root.charter=1
  root.title='From Servitude to Sovereignty'
  const connect=roads(root,reg)
  landings(root,reg,connect)
  flour(root,reg,connect)
  adits(root,reg,connect)
  maize(root,reg,connect)
  railhead(root,reg,connect)
  trust(root,reg,connect)
  breakwater(root,reg,connect)
  munitions(root,reg,connect)
  neon(root,reg,connect)
  shed(root,reg,connect)
  dressShelves(root)
  homecoming(root,reg,connect)
  wayside(root,reg)
  ways(root,reg)
  bypaths(root,reg,connect)
  housework(root,reg,connect)
  service(root,reg,connect)
  missing(root,reg)
  errands(root,reg,connect)
  weather(root)
  bindWork(root)
  bindWork(root,talents)
  layOut(root)
  dress(root)
  settleIn(root)
  return root
}
