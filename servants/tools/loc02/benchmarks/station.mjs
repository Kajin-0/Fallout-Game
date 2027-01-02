import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {service} from '../levels/service.mjs'

export function facility(ctx,spec){
  const result=service(ctx,spec,undefined,true)
  const record=result.manifest
  const root=JSON.parse(result.text)
  const walks=[]
  for(const b of record.below){
    const map=root.maps.find(m=>m.id===b.map)
    const s=W.compilePlay(map,ctx.reg)
    for(const visit of b.visits){
      const contact=h=>s.byHex.get(String(h))
      const path=W.route(s.start,contact(visit.face),{blocked:contact(visit.peer)})
      assert(path,'Station needs a public work face on '+map.id)
      walks.push(path.length)
    }
  }
  record.stationWalks=walks
  record.walk='Follow the dry outfall to the control bunker. Test the seal at both gates. Register, check the reserve and come back.'
  record.study={method:'shared clearance',flag:'reserve-pass'}
  return result
}
