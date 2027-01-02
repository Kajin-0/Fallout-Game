import assert from 'node:assert/strict'
import {pit} from '../levels/town.mjs'
import {towns} from '../basin.mjs'
import {repairTown} from '../history/chronicle.mjs'
import {demand,bedding} from './demand.mjs'
import {populate} from './populate.mjs'
import {addBeds} from './quarters.mjs'

export function inhabit(ctx,spec,orders,legacyLots=false,openWalks=false){
  const labor=demand(towns.mine,spec.population)
  const historyPolicy={...repairTown,'boarding-1':[3,'Shelter shift hands within walking distance.'],
    'boarding-2':[3,'Beds for the second crew, clear of the ore route.']}
  return pit(ctx,spec,{generation:'loc02/v2.7',historyPolicy,orders,legacyLots,openWalks,
    reserveHousing:opts=>addBeds(opts,labor.wards.find(d=>d.id===opts.layout.w.id).jobs),
    staff(ctx,root,manifest){
      for(const [i,d] of manifest.districts.entries()){
        const beds=bedding(d.units)
        assert.equal(beds.length,labor.wards[i].jobs.length,'Bed count in '+d.map)
        d.beds=beds
      }
      labor.coverage=populate(ctx,root,manifest,labor)
      manifest.labor=labor
    }})
}
