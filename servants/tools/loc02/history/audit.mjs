import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {eras} from '../../../mapper/loc02/eras.mjs'
import {sha} from '../inputs.mjs'
import {changes} from './chronicle.mjs'
import {leg} from '../../gen01/settlement/native.mjs'

function retained(d){
  const {history,edges,lamps}=d
  return {spine:history.spine,edges,courses:history.courses,surface:history.surface,
    lamps:lamps.map(l=>[l.id,l.pole,l.marker||l.formerMarker]),
    plots:history.entries.map(a=>[a.id,a.born,a.origin,a.rect,a.lane])}
}

export function habitation(m,reg,d){
  const sc=W.compilePlay({...m,objects:m.objects.map(o=>!o.door||o.door.locked?o:{...o,door:{open:true}})},reg)
  const at=h=>sc.byHex.get(String(h))
  const block=new Set(m.exits.flatMap(e=>e.cells||[]).map(at))
  const tests=[]
  for(const point of d.proof.utilities)for(const room of point.workers){
    const u=d.units.find(u=>u.lot===room.lot)
    const bed=u.visits.find(v=>v.id===room.id)
    const avoid=new Set([...block,at(bed.companion)])
    const journey=leg(sc,bed.work,point.face,avoid)
    const back=leg(sc,point.face,bed.work,avoid)
    for(const segment of [journey,back]){
      for(const v of [bed,u.visits[0]]){
        const link=u.links.find(g=>g.id===v.door)
        assert(segment.some(h=>String(h)===String(link.mouth)),'Home has an unsanctioned exit')
      }
    }
    tests.push({id:bed.id,water:point.id,out:journey.length-1,back:back.length-1})
  }
  return tests
}

// In a historical export the graph represents the whole plan. Report
// demonstrated trade separately from roads reserved for future activity.
export function economic(manifest){
  const active=new Map()
  const {graph,districts}=manifest
  const lots=districts.flatMap((d,i)=>d.history.entries.map(p=>{
    const a=manifest.checks[i].access[p.id]
    const live=!!a&&p.status!=='vacant'
    active.set(p.id,live)
    const doors=d.front.find(c=>c.id===p.id)
    const service=d.proof.supply.find(s=>s.lot===p.id)
    const uses=graph.trips.filter(j=>j.stops.includes(p.id)).map(j=>j.role)
    const arms=graph.links.filter(l=>l.from===d.map||l.to===d.map)
    const via=arms.filter(l=>l.roles.some(role=>uses.includes(role)))
    const inbound=via.map(l=>l.from===d.map?l.to:l.from)
    const connections=inbound.map(to=>manifest.checks[i].matrix['to-'+to]?.[p.id])
    return {id:p.id,map:d.map,status:p.status,born:p.born,reason:p.why,live,
      route:uses,arms:inbound,fromBoundary:connections,fromHub:a?.into,
      service:service&&service.outsideSteps+service.workSteps,grade:doors?.cut,rank:doors?.rank}
  }))
  const journeys=graph.trips.map(j=>({job:j.role,stops:j.stops,districts:j.walk,available:j.stops.every(k=>active.get(k))}))
  return {lots,journeys}
}

export function compare(ctx,results){
  const previous=new Map(),scars=new Map()
  const {reg}=ctx
  const records=[],deltas=[]
  let before
  for(const e of eras){
    const {text,manifest:r}=results.find(v=>v.manifest.spec.era===e.id)
    assert.equal(sha(text),r.sha256,'Different project')
    const root=X.decode(text,reg)
    assert.equal(X.encode(root,reg),text)
    assert.equal(root.maps.length,e.maps)
    assert.equal(root.location.spec.era,e.id)
    const trace=before&&changes(before,root)
    before=root
    if(trace)deltas.push({era:e.id,trace})
    const utility=[],houses=[]
    for(const d of r.districts){
      const m=X.page(root,d.map)
      const key=d.map,regime=retained(d)
      if(previous.has(key))assert.deepEqual(regime,previous.get(key),'Road or parcel drift in '+key)
      else previous.set(key,regime)
      assert.deepEqual(m.history.entries.map(p=>p.id),d.history.entries.map(p=>p.id))
      const ids=new Set(m.objects.map(o=>o.id))
      for(const p of d.history.entries){
        assert(p.pieces.every(id=>ids.has(id)),p.id+' has a dangling record')
        if(!p.scars?.length)continue
        const list=p.scars.map(k=>[k,m.terrain[k]])
        if(scars.has(p.id))assert.deepEqual(list,scars.get(p.id),'New slab over a retained foundation')
        else scars.set(p.id,list)
      }
      if(d.utility?.length){
        houses.push(...habitation(m,reg,d))
        for(const f of d.utility){
          const k=key+'/'+f.id,o=m.objects.find(o=>o.id===f.id)
          const pose=[o.proto,o.x,o.y,o.fitting]
          if(previous.has(k))assert.deepEqual(pose,previous.get(k),'Utility moved')
          else previous.set(k,pose)
          utility.push([f.id,f.anchor,f.active])
        }
      }
    }
    const trade=economic(r)
    if(e.order>=3)assert(trade.journeys.every(j=>j.available),'Expansion leaves a supply dependency open')
    records.push({era:e.id,seed:r.spec.seed,utility,houses,...trade})
  }
  return {records,deltas}
}
