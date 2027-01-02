import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {brief,insist} from '../../../mapper/location-brief.mjs'
import {advance,request,local} from '../../../mapper/loc02/actions.mjs'
import {Conflict,difference,keyOf,related,transplant} from '../../../mapper/loc02/retention.mjs'
import {checkMove} from '../../../mapper/loc02/working.mjs'
import {verifyDistrict} from '../borough.mjs'
import {checkBuildings} from '../architecture/neighborhood.mjs'
import {auditFlights} from '../levels/flight.mjs'
import {network} from '../people/seats.mjs'
import {sha} from '../inputs.mjs'
import {construction,planning,locate,amend,protect} from './construction.mjs'
import {compare,reason} from './compare.mjs'

export function detached(root){
  insist(X.isProject(root)&&!root.m01&&!root.charter&&!root.routes&&!root.survey&&!root.edition&&
    root.maps?.length<=8&&root.maps.every(m=>m.survey&&!m.survey.source&&!m.district)&&
    !Object.keys(root.prototypes||{}).length,'Use an unbound survey town and its installed prototypes only.')
}

export function summarize(changes){
  const counts={added:0,removed:0,modified:0},byMap={},keys=[]
  for(const r of changes){
    const how=r.before===undefined?'added':r.after===undefined?'removed':'modified'
    counts[how]++
    const rows=byMap[r.map||'project']??={}
    rows[r.kind]=(rows[r.kind]||0)+1
    keys.push([r.map,r.kind,r.id,how])
  }
  return {total:keys.length,...counts,byMap,keys}
}

const at=(m,o)=>o&&Number.isFinite(o.x)&&Number.isFinite(o.y)?[o.x,o.y]:
  o?.cell?point(W.hex(m,...o.cell)):null
const point=({x,y})=>[x,y]
function focus(project,row){
  const page=project?.maps?.find(m=>m.id===row?.map)
  if(!page)return
  const {map,kind,id,before,after}=row
  const xy=kind==='terrain'?point(W.project(page,...id.split(',').map(v=>Number(v)+.5))):
    at(page,before)||at(page,after)||point(W.hex(page,...page.spawn))
  return {map,kind,id,xy}
}

// Do not report a successful district edit just because its exit IDs match.
// Keep both the physical bands and the reserved approach seats unchanged.
function scope(a,delta,origin,next,manifest){
  insist(delta.length,'No changed records. Choose a different operation or setting.')
  if(!local.includes(a.op))return
  const map=X.page(origin,a.map),site=locate(manifest,a)
  const rule={...a,rect:site?.rect}
  for(const r of delta){
    if(r.map!==a.map||r.kind==='exits'||
      a.op==='parcel'&&(r.kind!=='objects'||!r.id.startsWith(a.lot+'-yard-'))||
      a.op==='building'&&(r.kind!=='terrain'||!related(rule,r,map))){
      throw new Conflict('The revision needs a change beyond the chosen '+a.op+'.',r,
        'Review the neighboring connection or choose a wider operation.')
    }
  }
  const after=X.page(next,a.map)
  for(const f of ['streetBounds','spawn','exits','width','height','origin','roadGrids'])
    insist(sha(map[f])===sha(after[f]),'District interface drift in '+f)
}

// Check the actual combined document. In particular, walking proofs on a
// newly generated clean project cannot certify an edited chair or door.
export function verifyEdits(ctx,result,manifest,target,manual){
  const touched=new Set(manual.map(r=>r.map).filter(Boolean))
  if(!touched.size)return
  for(const map of touched){
    const m=X.page(result,map),d=manifest.districts.find(d=>d.map===map)
    insist(d,'Preserve manual edits on an attached level in a separate copy.')
    const prev=X.page(target,map)
    checkMove(W.compilePlay(prev,ctx.reg),m,ctx.reg)
    if(d.units)d.proof=checkBuildings(m,ctx.reg,d)
    const crew=m.actors.filter(a=>a.workPlan)
    if(manifest.labor){
      const plan=manifest.labor.wards.find(r=>r.id===map)
      insist(crew.length===plan.jobs.length,'A scheduled actor is missing from '+map)
      for(const j of plan.jobs){
        const a=crew.find(a=>a.id===j.id)
        insist(a?.workPlan.bed===j.bed.id&&m.objects.some(o=>o.id===j.bed.id),'Lost bed or owner in '+map)
      }
      network(m,ctx.reg,crew,d)
    }
    manifest.checks[manifest.districts.indexOf(d)]=verifyDistrict(result,m,ctx.reg,d)
  }
  if(manifest.flights)manifest.flights=auditFlights(result,ctx.reg)
}
function completed(ctx,result,manifest,target,manual){
  const text=X.encode(result,ctx.reg),next=X.decode(text,ctx.reg)
  insist(X.encode(next,ctx.reg)===text,'Reopen changed the proposal.')
  const report=X.audit(next,ctx.reg)
  insist(!report.errors.length,report.errors[0])
  verifyEdits(ctx,next,manifest,target,manual)
  const sha256=sha(text)
  return {spec:manifest.spec,text,report,sha256,manifest:{...manifest,sha256}}
}

// No paths, disk writes, implicit seed changes or apply operations. The
// caller owns a detached proposal until one explicit history transaction.
export function review(ctx,input){
  X.safeTree(input)
  const {action:a,project,spec}=request(input)
  if(a==='rank')return compare(ctx,spec)
  detached(project)
  X.validate(project,ctx.reg)
  const policy=planning(project.location)
  const before=brief(project.location.spec)
  const repro={version:1,spec:before,orders:policy.orders,locks:policy.locks,action:a}
  const generation=project.location.generation
  if(generation==='loc03/v1'||generation==='loc03/v2')repro.generation=generation
  let manual=[],origin
  try{
    const after=advance(before,a.op)
    const clean=construction(ctx,before,policy.orders,generation)
    if(policy.basis)insist(clean.sha256===policy.basis,'The pinned construction changed. Reopen with its previous tool revision.')
    origin=JSON.parse(clean.text)
    insist(project.location.generation===origin.location.generation,'Generator version mismatch.')
    const map=a.map&&project.maps.find(m=>m.id===a.map)
    insist(!a.map||map,'Unknown floor.')
    const plot=locate(clean.manifest,a)
    for(const lock of policy.locks){
      const parcel=locate(clean.manifest,lock)
      insist(project.maps.some(m=>m.id===lock.map)&&(!lock.lot||sha(lock.rect)===sha(parcel.rect)),'Protection lost its lot.')
    }
    manual=difference(origin,project)
    const protectOnly=['lock','unlock'].includes(a.op)
    const locks=protectOnly?protect(policy.locks,a,plot?.rect,manual.filter(r=>
      related({...a,rect:plot?.rect},r,map)).map(keyOf)):policy.locks
    const orders=amend(policy.orders,a)
    const rebuild=!protectOnly&&a.op!=='inspect'
    const draft=rebuild?construction(ctx,after,orders,generation):clean
    const target=JSON.parse(draft.text),{manifest}=draft
    const {result,delta}=transplant(origin,project,target)
    if(rebuild)scope(a,delta,origin,target,manifest)
    for(const lock of locks){
      const plot=locate(manifest,lock)
      insist(result.maps.some(m=>m.id===lock.map)&&(!lock.lot||sha(lock.rect)===sha(plot.rect)),
        'A protected parcel moved or disappeared. Release it explicitly before redevelopment.')
    }
    for(const order of orders)locate(manifest,order)
    if(a.op==='inspect')result.location=structuredClone(project.location)
    else result.location.plan={version:1,basis:draft.sha256,orders,locks}
    const candidate=completed(ctx,result,manifest,target,manual)
    const evidence={version:1,before:sha(X.encode(project,ctx.reg)),action:a,changes:summarize(delta),manual:summarize(manual),
      locks,orders,repro,after:candidate.sha256}
    return {version:1,evidence,choices:[candidate]}
  }catch(e){
    const row=e.record
    const edit=row&&manual.find(r=>keyOf(r)===keyOf(row))
    const incident={message:reason(e),hint:e.hint||'Keep the current draft. Inspect the selected scope and its prerequisites.',
      ...(row&&{focus:focus(project,row)}),repro:{...repro,...(edit&&{edit})}}
    return {version:1,incident,choices:[]}
  }
}
