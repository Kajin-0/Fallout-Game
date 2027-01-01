import assert from 'node:assert/strict'
import * as X from '../../../mapper/project.mjs'
import * as W from '../../../mapper/world.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {leg} from '../../gen01/settlement/native.mjs'
import {basin,towns} from '../basin.mjs'
import {connect,fitDistrict,finish} from '../borough.mjs'
import {streetPlan} from '../axis.mjs'
import {sha} from '../inputs.mjs'
import {supports,parcel,source} from './parcel.mjs'
import {below,basement,translation,travelSeat} from './cellar.mjs'
import {dressRooms} from '../interiors/rooms.mjs'
import {workProof} from '../interiors/staff.mjs'
import {yards} from '../interiors/yards.mjs'
import {provePen} from '../interiors/pen.mjs'
import {wholeFloor} from './contracts.mjs'

const blackpit={
  ...towns.mine,bounds:[21,23,79,77],
  purpose:{caravan:'trading-post',saloon:'saloon',clinic:'clinic',repair:'workshop',cut:'mine-head',
    scales:'warehouse',store:'shop',sheriff:'sheriff',lodging:'tenement',house:'home',salvage:'garage',shed:'shack'},
  cellars:{saloon:'cellar'},pens:['caravan']
}
export const briefs={mine:blackpit}
export function formOf(id,unit){
  const {d}=unit
  const first=d.gates[0],service=d.gates.find(t=>t.id==='service')
  assert(first.axis==='H'&&first.y===d.height&&(!service||!service.y||d.court&&service.y===d.height))
  return {id,kind:'network',type:d.program,shape:d.form,width:d.width+2,height:d.height+2,
    side:'front',opening:[1+first.x,1+d.height],offset:[1,1],...(service&&{service:1+service.x,...(service.y?{secondFront:true}:{})})}
}

export function install(m,p,built,reg,tokens){
  const {root,unit,attempts}=built
  const src=root.maps[0]
  const prefix=p.id+'-',stamp=k=>prefix+k
  const token=stamp('key')
  if(root.tokens.dispatch)tokens[token]=root.tokens.dispatch+' · '+p.id
  const t=translation(src,m,p.origin.map((n,i)=>n-unit.origin[i]))
  const {d}=unit
  for(const [y,row]of d.rows.entries())for(const [x,room]of row.entries()){
    if(['street','court'].includes(room))continue
    const k=[unit.origin[0]+x,unit.origin[1]+y]
    const target=t.tile(k)
    assert(m.terrain[target]&&src.terrain[k],'Missing footing')
    m.terrain[target]=src.terrain[k]
  }
  for(const o of structuredClone(src.objects)){
    const h=pair(W.hexAt(src,o))
    Object.assign(o,t.point(o))
    assert.deepEqual(t.hex(h),pair(W.hexAt(m,o)),'Anchor drift')
    o.id=stamp(o.id)
    if(o.group)o.group=stamp(o.group)
    if(o.wallMount)o.wallMount.id=stamp(o.wallMount.id)
    if(o.lock?.key==='dispatch')o.lock.key=token
    if(o.action?.apply?.tokens?.dispatch)o.action.apply={...o.action.apply,once:stamp('check-in'),tokens:{[token]:1}}
    m.objects.push(o)
  }
  m.survey.pins.push(...src.survey.pins.map(t.hex))
  const links=unit.links.map(g=>({...g,id:stamp(g.id),a:t.hex(g.a),b:t.hex(g.b),mouth:t.hex(g.mouth),
    exterior:g.exterior&&t.hex(g.exterior)}))
  const visits=unit.visits.map(v=>({...v,id:stamp(v.id),door:stamp(v.door),work:t.hex(v.work),
    in:t.hex(v.in),out:t.hex(v.out),companion:t.hex(v.companion),...(v.staff&&{staff:t.hex(v.staff)})}))
  const fittings=unit.fittings.map(f=>({id:stamp(f.id),face:t.hex(f.face)}))
  const next={...unit,id:stamp(unit.id),lot:p.id,origin:p.origin,links,visits,fittings,
    locks:unit.locks.map(stamp),attempts,mounts:unit.mounts.map(a=>({...a,id:stamp(a.id),face:t.hex(a.face)}))}
  if(unit.interior){
    const r=structuredClone(unit.interior)
    for(const entry of Object.values(r.roles))for(const item of entry.active)item.id=stamp(item.id)
    if(r.sign?.id){
      r.sign.id=stamp(r.sign.id)
      r.sign.support=stamp(r.sign.support)
    }
    for(const a of [...r.lamps,...r.withdrawn])a.id=stamp(a.id)
    next.interior=r
    const held=m.reservedWork??=[]
    for(const v of visits)held.push(v.work,v.companion,v.staff)
    for(const l of links)held.push(l.a,l.b,l.mouth)
  }
  const main=built.extra&&travelSeat(built.extra.main,t,prefix)
  return {unit:next,t,main}
}
function approach(p,u){
  const {links,visits}=u
  const v=visits[0],e=links[0]
  const joins=links.map(a=>({...a,door:a.id}))
  return {id:p.id,type:p.form.type,door:e.id,exterior:e.exterior,inside:v.in,receiver:v.work,
    worker:v.companion,joins,via:[joins[0]],service:links.find(g=>g.access==='delivery')?.exterior}
}

// Service travel is independent of the front door and can be demonstrated
// on a served building without entering a public or private room.
export function deliveries(m,reg,plots,units){
  const closed=W.compilePlay(m,reg)
  const avoid=new Set(m.exits.flatMap(e=>e.cells||[]).map(h=>closed.byHex.get(String(h))))
  const result=[]
  for(const u of units){
    const p=plots.find(p=>p.id===u.lot)
    if(!p.service)continue
    const e=u.links.find(e=>e.access==='delivery')
    const to=u.visits.find(v=>v.role===e.to)
    const a=pin(m,p.service)
    const blocked=new Set([...avoid,closed.byHex.get(String(u.links[0].exterior))])
    const road=leg(closed,m.spawn,a,blocked),last=leg(closed,a,e.exterior,blocked)
    const inside=String(e.exterior)===String(e.a)?e.b:e.a
    const length=leg(closed,inside,to.work,new Set([closed.byHex.get(String(to.companion))])).length-1
    result.push({lot:p.id,entry:e.id,yard:a,exterior:e.exterior,inside,station:to.id,
      face:to.work,outsideSteps:road.length+last.length-2,workSteps:length})
  }
  return result
}
export function construct(ctx,batch,g,spec,brief,w,lower,tokens){
  const library=supports(ctx),built=new Map()
  const resolve=(id,rng)=>{
    const seed=rng.get('partition/'+id)
    const reservation=brief.cellars?.[id]&&below(library,rng.get('basement/'+id))
    const b=parcel(library,brief.purpose[id],seed,{reservation})
    built.set(id,b)
    return formOf(id,b.unit)
  }
  const layout=streetPlan(g,spec,w,resolve)
  const place=frame=>{
    const m=frame.m,units=[],checks=[]
    for(const p of frame.plots){
      const b=built.get(p.id)
      if(spec.conditions)dressRooms(b,ctx.reg,batch,spec.conditions)
      const {t,main,unit}=install(m,p,b,ctx.reg,tokens)
      units.push(unit)
      checks.push(approach(p,unit))
      if(main)lower.push(basement(library,b.extra,t,{m,main},brief.cellars[p.id]))
    }
    const outdoor=spec.conditions?(f,c)=>yards(f,ctx.reg,batch,c,spec,brief,tokens):undefined
    return {m,checks,units,outdoor}
  }
  const r=fitDistrict(layout,ctx.reg,batch,spec,place)
  r.report.units=r.units
  r.report.bounds=layout.bounds
  return r
}
export function checkBuildings(m,reg,d){
  const check=wholeFloor(m,reg,d.units,d.yard?.pens)
  if(d.yard){
    const scene=W.compilePlay(m,reg)
    check.work=workProof(scene,d.units)
    check.pens=d.yard.pens.map(y=>provePen(scene,y))
  }
  assert.equal(check.islands,0,'Isolated cells on '+m.id)
  const supply=deliveries(m,reg,d.front,d.units)
  return {...check,supply}
}
export function developed(ctx,spec,brief=briefs[spec.recipe.split('/')[1]]){
  assert(brief,'No such settlement')
  const graph=basin(spec,brief),batch=ctx.batch(),lower=[],tokens={}
  const all=graph.wards.map(w=>construct(ctx,batch,graph,spec,brief,w,lower,tokens))
  const districts=all.map(d=>d.report)
  const generation=spec.conditions?'loc02/v2.4':'loc02/v2.3'
  const root=X.create('loc02-'+spec.recipe.split('/')[1]+'-'+spec.stage+'-'+spec.seed,
    graph.title+' · '+spec.seed,all[0].m)
  root.maps=all.map(a=>a.m).concat(lower.map(b=>b.m))
  Object.assign(root.tokens,tokens)
  connect(root,graph,districts)
  root.hero.hour=spec.time==='night'?22:10
  root.location={version:2,generation,spec}
  const inputs={...batch.inputs(),architecture:source}
  const manifest={generation,spec,inputs,graph,districts,below:lower.map(b=>b.proof),
    roadHash:sha(districts.map(d=>d.lines)),seeds:Object.assign({},graph.seeds,...districts.map(d=>d.seeds))}
  for(const d of districts)d.proof=checkBuildings(X.page(root,d.map),ctx.reg,d)
  return finish(ctx,root,manifest)
}
