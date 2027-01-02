// Separate serialized witnesses from the construction graph. An accepted
// sketch is not evidence for the play lattice after binding and reopening.
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {approach,landing} from '../../../mapper/vertical.mjs'
import {workSide,stops} from '../../../mapper/survey/furniture.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {checkBuildings} from '../architecture/neighborhood.mjs'
import {auditFlights} from '../levels/flight.mjs'
import {inspectLevel} from '../levels/works.mjs'
import {network} from '../people/seats.mjs'
import {reservations} from '../people/shifts.mjs'
import {rights} from './rights.mjs'
import {sha} from '../inputs.mjs'
import {variation} from './variation.mjs'

const cell=(s,h)=>s.byHex.get(String(h))
const sum=(rows,key)=>rows.reduce((n,a)=>n+(a[key]||0),0)
const requirePath=(s,p,q,occupied,name)=>{
  const a=cell(s,p),b=cell(s,q)
  assert(a&&b&&!occupied.has(a)&&!occupied.has(b)&&W.route(a,b,{occupied}),name)
}
const units=d=>d.yard?.works?.compound?[...d.units,d.yard.works.compound.unit]:d.units

export function joins(s,links){
  for(const g of links){
    const a=cell(s,g.a),b=cell(s,g.b),c=cell(s,g.mouth)
    assert(a&&b&&a!==b&&c&&[a,b].every(h=>h.near.includes(c)&&c.near.includes(h)),
      'Broken reciprocal threshold '+g.id)
  }
}
export function publicWay(s,d,taken){
  const entrance=d.front[0].exterior
  requirePath(s,s.map.spawn,entrance,taken,'No public approach')
  requirePath(s,entrance,s.map.spawn,taken,'No public return')
}
export function access(s,face,taken){
  const v=cell(s,face.work||face.face),o=s.ids.get(face.id)?.o
  assert(v&&o&&o.fitting&&!taken.has(v)&&workSide(o,v)&&!W.blocker(s.layers.interact,v,o,o.id),
    'Lost working contact '+face.id)
}
export function landingFree(s,h,taken){
  const c=cell(s,h)
  assert(c&&!taken.has(c),'Occupied arrival')
}
function district(m,reg,d,root){
  const proof=checkBuildings(m,reg,d)
  const built=units(d)
  const open=W.compilePlay(X.unlocked(m),reg)
  const closed=W.compilePlay(m,reg)
  publicWay(closed,d,new Set())
  for(const u of built){
    joins(open,u.links)
    for(const f of u.visits)access(open,f,new Set())
  }
  const staff=m.actors.filter(a=>a.workPlan)
  const shifts=reservations(staff)
  const net=network(m,reg,staff,d,root)
  const tries=built.flatMap(u=>u.attempts||[])
  return {map:m.id,people:staff.length,stops:net.targets,beds:shifts.beds,units:built.length,
    roomSearch:tries.length,rooms:proof.rooms,doors:proof.doors,work:proof.stations,restricted:proof.restricted,
    signed:proof.contacts,ruins:d.breaches?.length||0,sealed:m.objects.filter(o=>o.lock?.unbreakable).length}
}
function level(m,reg,b){
  const s=W.compilePlay(X.unlocked(m),reg)
  if(b.visits){
    const proof=structuredClone(b)
    inspectLevel({m,reg,proof})
    for(const f of b.visits)access(s,f,new Set())
    return {map:m.id,ports:Object.keys(b.pads).length,work:b.visits.length,walk:proof.walk,
      pairs:proof.paths.length,through:proof.bypass.length,signed:proof.solids,
      rooms:Object.keys(b.rooms).length,doors:0,cycles:b.cycles,strokes:b.strokes.length}
  }
  joins(s,b.links)
  const blocked=new Set(),occupied=new Set()
  for(const f of b.fittings){
    access(s,f,new Set())
    requirePath(s,m.spawn,f.face,occupied,'Isolated below-ground station')
    requirePath(s,f.face,m.spawn,occupied,'No return from below-ground station')
    const o=s.ids.get(f.id).o
    for(const h of [pair(W.hexAt(m,o)),...stops(o)]){
      assert(!blocked.has(String(h))&&!cell(s,h),'Furniture contact conflict')
      blocked.add(String(h))
    }
  }
  return {map:m.id,work:b.fittings.length,walk:s.cells.length,rooms:b.links.length+1,doors:b.links.length,
    signed:blocked.size}
}
function passages(root,reg,manifest){
  const legs=auditFlights(root,reg)
  assert.equal(legs.length,manifest.flights?.length||0)
  const scenes=new Map()
  function scene(id){
    if(!scenes.has(id))scenes.set(id,W.compilePlay(X.page(root,id),reg))
    return scenes.get(id)
  }
  const seen=new Set([root.entry]),queue=[root.entry]
  let exits=0,vertical=0,triggers=0
  for(const id of queue){
    const m=X.page(root,id)
    for(const e of m.exits){
      const dst=scene(e.to)
      const back=dst.map.exits.find(v=>v.id===e.target&&v.target===e.id&&v.to===id)
      assert(back,'Broken reciprocal link')
      if(!seen.has(e.to)){queue.push(e.to);seen.add(e.to)}
      const taken=W.occupancy(dst,dst.map.actors)
      landingFree(dst,e.arrival,taken)
      assert(!dst.map.exits.some(v=>[v.cell,...(v.cells||[])].some(h=>String(h)===String(e.arrival))),
        'Arrival on a trigger')
      if(e.vertical){
        const pads=landing(dst,e,taken)
        assert(pads,'Blocked party landing')
        for(const c of [pads.p,pads.q])assert.equal(landing(dst,e,new Set([c])),null)
        const src=scene(id)
        const op=approach(src,e,new Set())
        assert(op&&!approach(src,e,new Set([op])),'Unprotected operating face')
        vertical++
      }else{
        assert(e.cells?.length>1&&e.frontage&&back.side,'Not an area crossing')
        triggers+=e.cells.length
      }
      exits++
    }
  }
  assert.equal(seen.size,root.maps.length,'Isolated destination')
  return {exits,vertical,triggers}
}
export function witness(ctx,result){
  const {manifest:r,text,sha256}=result,{reg}=ctx
  const root=X.decode(text,reg)
  assert(sha(text)===sha256&&r.sha256===sha256&&X.encode(root,reg)===text,'Reopen mismatch')
  assert.equal(result.report.errors.length,0,'Audit errors')
  const people=root.maps.flatMap(m=>m.actors.map(a=>a.id))
  assert.equal(new Set(people).size,people.length,'Repeated occupant')
  assert(people.includes('porter'),'Missing companion')
  const surface=(r.districts||[]).map((d,i)=>{
    const row=district(X.page(root,d.map),reg,d,root)
    const {matrix,exterior,grids}=r.checks[i]
    return {...row,exterior,paths:Object.values(matrix).flatMap(a=>Object.values(a)).length,
      cells:sum(grids,'trigger'),lamps:d.lamps.length}
  })
  const levels=[...r.below||[],...r.above||[]].map(b=>level(X.page(root,b.map),reg,b))
  assert.equal(root.maps.length,surface.length+levels.length)
  const peopleOnDuty=sum(surface,'people')
  assert.equal(peopleOnDuty,r.labor?.count||0,'Lost job')
  const fields=['rooms','doors','work','signed','units','restricted','stops','ruins','paths','lamps','roomSearch']
  const counts=Object.fromEntries(fields.map(key=>[key,sum([...surface,...levels],key)]))
  const v=variation(r)
  return {maps:root.maps.length,people:peopleOnDuty,actors:people.length,fittings:root.maps.reduce(
    (n,m)=>n+m.objects.filter(o=>o.fitting).length,0),objects:sum(result.report.maps,'objects'),
    ...counts,...passages(root,reg,r),...rights(root),surface,levels,
    variation:{parcels:v.parcels,choices:v.choices,rooms:v.rooms,streets:v.streets,outlines:v.outlines},
    warnings:result.report.warnings.length}
}
