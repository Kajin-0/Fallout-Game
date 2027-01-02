// Private diagnosis files may contain one hand-edited record. Nothing in
// them names a file on the host. A failed reproduction is reported as such.
import * as X from '../../../mapper/project.mjs'
import {closed,insist} from '../../../mapper/location-brief.mjs'
import {construction,planning} from './construction.mjs'
import {review} from './review.mjs'

export function replayConflict(ctx,diagnosis){
  X.safeTree(diagnosis)
  const d=diagnosis?.repro
  insist(d?.version===1&&typeof diagnosis.message==='string','Supply a saved refusal.')
  closed(d,['version','spec','action','orders','locks','edit','generation'])
  const {orders,locks}=planning({spec:d.spec,plan:{version:1,orders:d.orders,locks:d.locks,basis:'0'.repeat(64)}})
  insist(d.generation===undefined||d.generation==='loc03/v1'||d.generation==='loc03/v2','Unsupported saved diagnosis.')
  const base=construction(ctx,d.spec,orders,d.generation)
  const project=JSON.parse(base.text)
  project.location.plan={version:1,basis:base.sha256,orders,locks}
  if(d.edit){
    const {map,kind,id,after,before}=d.edit
    const page=map&&X.page(project,map)
    insist(page&&typeof id==='string','Reproduce this conflict on the full project.')
    if(kind==='terrain'){
      insist(/^\d+,\d+$/.test(id)&&page.terrain[id]===before,'Floor basis changed.')
      if(after===undefined)delete page.terrain[id]
      else page.terrain[id]=after
    }else{
      insist(['actors','objects','exits'].includes(kind),'This conflict needs the full project.')
      const list=page[kind],i=list.findIndex(o=>o.id===id)
      insist(JSON.stringify(list[i])===JSON.stringify(before)&&(!after||after.id===id),'Record basis changed.')
      list.splice(i<0?list.length:i,i<0?0:1,...after?[after]:[])
    }
  }
  const {incident}=review(ctx,{version:1,action:d.action,project})
  insist(incident&&incident.message===diagnosis.message&&JSON.stringify(incident.focus)===JSON.stringify(diagnosis.focus),
    'No exact reproduction. Check input revisions and use the complete private draft.')
  return {reproduced:true,focus:incident.focus,reason:incident.message}
}
