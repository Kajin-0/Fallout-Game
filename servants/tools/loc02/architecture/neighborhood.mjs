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
import {composeStreet} from '../../loc03/frontage.mjs'
import {network} from '../people/seats.mjs'
import {checkQuarters} from '../../loc03/occupancy.mjs'
import {SpaceConflict} from '../people/quarters.mjs'
import {reserveStock} from '../../loc03/reserve.mjs'
import {supportLots} from '../../loc03/lots.mjs'
import {formFor} from './program.mjs'
import {supports,parcel,source} from './parcel.mjs'
import {below,basement,translation,travelSeat} from './cellar.mjs'
import {dressRooms} from '../interiors/rooms.mjs'
import {workProof} from '../interiors/staff.mjs'
import {yards} from '../interiors/yards.mjs'
import {provePen} from '../interiors/pen.mjs'
import {timeline,record} from '../history/chronicle.mjs'
import {breach,verifyBreach,wear} from '../history/breach.mjs'
import {utilities,verifyWorks} from '../history/utilities.mjs'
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
    const reservation=brief.floors?.reserve(library,id,rng)||
      (brief.cellars?.[id]&&below(library,rng.get('basement/'+id)))
    const use=brief.purpose[id]
    // A recessed T cannot carry a broad loft over its open shoulders.
    const form=spec.layout&&reservation&&use==='tenement'&&formFor(use,seed)==='tee'?'fork':undefined
    const b=parcel(library,use,seed,{reservation,form})
    built.set(id,b)
    return formOf(id,b.unit)
  }
  const orders=brief.orders?.filter(o=>o.map===w.id)||[]
  const controls={seed:orders.find(o=>o.op==='district')?.seed,connections:orders.filter(o=>o.op==='connect')}
  const joint=spec.layout&&!brief.legacyLots
  const priority=joint?[]:undefined
  const request=(!spec.era||timeline(spec).pens)?brief.pens:undefined
  let layout,compact=false
  // Never transplant mutations from a failed frontage. Geometry, doors,
  // partition draws and shaft reservations stay fixed. Only retry space
  // conflicts, never a missing asset or an invalid construction proof.
  const variants=joint?[0,0,1,2]:spec.layout?[0,0]:[0]
  let issue,partitionSeeds
  for(const [i,rank] of variants.entries()){
    const frame=streetPlan(g,i?{...spec,layout:undefined}:spec,w,
      i?id=>formOf(id,built.get(id).unit):resolve,{...controls,rank})
    if(!frame)break
    if(!i)partitionSeeds={...frame.rng.seeds}
    const trial=new Map(built)
    const evidence={setback:i?'compact':'preferred',rank}
    priority?.push(evidence)
    if(i&&joint)frame.housing=evidence.housing=[]
    try{
      if(joint)frame.stock=reserveStock(frame,request)
      brief.reserveHousing?.({layout:frame,library,built:trial,formOf})
    }catch(error){
      if(!(error instanceof SpaceConflict))throw error
      issue=error
      Object.assign(evidence,{reason:error.message,...error.detail})
      continue
    }
    if(i)Object.assign(frame.rng.seeds,partitionSeeds)
    for(const [id,value] of trial)built.set(id,value)
    layout=frame
    compact=i>0
    evidence.result='reserved'
    if(frame.stock)evidence.stock=frame.stock.evidence
    break
  }
  if(!layout){
    if(!joint)throw issue
    throw Object.assign(new SpaceConflict(issue.message+' after '+priority.length+
      ' frontage plans. Enlarge the block or change the required uses.',priority),{attempts:priority})
  }
  // Saved v1 revisions keep their original six-lot rule and basis hash.
  const crowded=layout.plots.length>=6&&layout.plots.some(p=>brief.pens?.includes(p.id))
  const auxiliary=spec.layout&&(!joint&&crowded?[]:supportLots(layout,built,library,formOf,spec))
  const policy=auxiliary&&brief.historyPolicy?{...brief.historyPolicy,
    ...Object.fromEntries(layout.plots.filter(p=>p.parent).map(p=>[p.id,[3,p.reason]]))}:brief.historyPolicy
  const era=spec.era&&timeline(spec,policy)
  const plan=era&&layout.plots.map(era.plan)
  const breaches=[]
  let heritage
  const place=frame=>{
    const m=frame.m,units=[],checks=[],planned=[]
    const present=[]
    for(const [i,p]of frame.plots.entries()){
      const b=built.get(p.id),plot=plan?.[i]
      if(era||brief.damage){
        // Reserve even the sites which will only be occupied later.
        const t=translation(b.root.maps[0],m,p.origin.map((n,k)=>n-b.unit.origin[k]))
        planned.push({exterior:t.hex(b.unit.links[0].exterior),joins:b.unit.links.map(e=>({mouth:t.hex(e.mouth)}))})
      }
      if(plot?.status==='reserved')continue
      const c=plot?.conditions||spec.conditions
      const refit=orders.find(o=>o.op==='building'&&o.lot===p.id)
      if(c)dressRooms(b,ctx.reg,batch,refit?{...c,wealth:refit.wealth}:c)
      const held=m.reservedWork?.length||0
      const {t,main,unit}=install(m,p,b,ctx.reg,tokens)
      if(plot&&['caravan','salvage','shed'].includes(p.id)){
        const affected=p.id!=='shed'||era.order===4
        if(affected)plot.scars=wear(m,ctx.reg,unit,era.order,batch)
      }
      const damage=brief.damage?.[p.id]
      if(plot?.status==='breached'||damage){
        assert(!main,'Cannot remove an active landing')
        const scar=breach(m,ctx.reg,unit,batch,tokens,damage||era.order)
        if(damage)scar.plot={id:p.id,form:p.form,rect:p.rect,apron:p.apron}
        breaches.push(scar)
        m.reservedWork.length=held
        continue
      }
      present.push(p)
      units.push(unit)
      checks.push(approach(p,unit))
      if(main&&!brief.floors?.fit(library,b.extra,t,{m,main},p.id,batch,lower))
        lower.push(basement(library,b.extra,t,{m,main},brief.cellars[p.id]))
    }
    if(era||brief.damage){
      frame.poleFaces=planned
      frame.plots=present
    }
    const outdoor=spec.conditions||era?(f,c)=>{
      if(era)heritage=utilities(f,ctx.reg,batch,plan,era)
      const works=brief.square?.({frame:f,checks:c,units,batch,tokens,reg:ctx.reg,library,conditions:spec.conditions})
      const yard=yards(f,ctx.reg,batch,c,era?{...spec,conditions:era.conditions}:spec,
        era&&!era.pens?{...brief,pens:[]}:brief,tokens,plan)
      return works?{...yard,works}:yard
    }:undefined
    return {m,checks,units,outdoor}
  }
  const r=fitDistrict(layout,ctx.reg,batch,spec,place)
  if(joint&&!brief.openWalks&&spec.layout==='settled'&&w.pave){
    const seed=layout.rng.get('frontage')
    r.frontage=flights=>composeStreet(r.m,ctx.reg,batch,r.report,seed,spec.conditions,flights)
  }
  if(auxiliary)Object.assign(r.report,{auxiliary,compact,penPriority:joint?!!layout.stock:crowded,priority})
  r.report.units=r.units
  r.report.bounds=layout.bounds
  if(brief.damage)r.report.breaches=breaches
  if(era){
    r.report.history=record(r.m,r.report,spec.era,plan)
    r.report.utility=heritage
    r.report.breaches=breaches
    if(!era.power)for(const pole of r.report.lamps)if(pole.marker){
      delete r.m.objects.find(o=>o.id===pole.id).lamp
      pole.formerMarker=pole.marker
      pole.marker=null
    }
  }
  return r
}
export function checkBuildings(m,reg,d){
  const compound=d.yard?.works?.compound
  const buildings=compound?[...d.units,compound.unit]:d.units
  const check=wholeFloor(m,reg,buildings,d.yard?.pens,d.breaches,compound)
  if(d.yard){
    const scene=W.compilePlay(m,reg)
    if(d.history||d.breaches?.length)check.remnants=d.breaches.map(r=>verifyBreach(scene,r))
    if(d.history)check.utilities=verifyWorks(scene,d)
    check.work=workProof(scene,buildings)
    if(d.priority)check.housing=checkQuarters(scene,d)
    if(compound)check.cordon=provePen(scene,compound.gate)
    check.pens=d.yard.pens.map(y=>provePen(scene,y))
  }
  assert.equal(check.islands,0,'Isolated cells on '+m.id)
  const supply=deliveries(m,reg,d.front,d.units)
  return {...check,supply}
}
export function developed(ctx,spec,brief=briefs[spec.recipe.split('/')[1]]){
  assert(brief,'No such settlement')
  const settings=brief.conditions?{...spec,conditions:brief.conditions,dressing:0,profile:brief.profile}:spec
  const graph=basin(settings,brief),batch=ctx.batch(),lower=[],tokens={}
  const all=graph.wards.map(w=>construct(ctx,batch,graph,settings,brief,w,lower,tokens))
  const districts=all.map(d=>d.report)
  const generation=all.some(r=>r.frontage)?'loc03/v3':
    spec.layout?(brief.legacyLots?'loc03/v1':'loc03/v2'):brief.generation??(spec.era?'loc02/v2.5':spec.conditions?'loc02/v2.4':'loc02/v2.3')
  const root=X.create('loc02-'+spec.recipe.split('/')[1]+'-'+(spec.stage??'study')+'-'+(spec.era?spec.era+'-':'')+spec.seed,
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
  brief.floors?.finish(ctx,root,manifest,batch)
  const setup=brief.staff?.(ctx,root,manifest,batch)
  // Bind posts, shifts and arrivals before reserving public furniture.
  // Study routes and their witnesses must see the final walk mesh.
  for(const {m,report:d,frontage} of all)if(frontage){
    d.frontage=frontage(manifest.flights)
    d.proof=checkBuildings(m,ctx.reg,d)
    const ward=manifest.labor?.wards.find(w=>w.id===d.map)
    if(ward)Object.assign(ward.coverage,network(m,ctx.reg,m.actors.filter(a=>a.workPlan),d,root))
  }
  setup?.()
  if(manifest.labor)for(const d of districts)if(d.priority&&d.yard?.pens.length)
    d.stockAnimals=manifest.labor.wards.find(w=>w.id===d.map).animals
  Object.assign(inputs,batch.inputs())
  return finish(ctx,root,manifest)
}
