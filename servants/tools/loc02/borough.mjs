// Ordinary editable surface maps. The economic graph is computed first.
// Freeze reservations before recovering native shells and placing props.
import {checkStock} from '../loc03/occupancy.mjs'
import {margins} from '../loc03/margins.mjs'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {brief,insist} from '../../mapper/location-brief.mjs'
import {pair} from '../../mapper/environment/plan.mjs'
import {pin} from '../../mapper/loc02/ground.mjs'
import {roadCover} from '../../mapper/road-grids.mjs'
import {scatter} from '../../mapper/loc02/habitat.mjs'
import {lot,forms,build} from '../gen01/city/shell.mjs'
import {leg} from '../gen01/settlement/native.mjs'
import {sha,compact} from './inputs.mjs'
import {streetPlan,surface,polyline,settleMargins} from './axis.mjs'
import {basin,opposite} from './basin.mjs'
import {poles,verifyPower} from './power.mjs'
import {exterior} from './exterior.mjs'

export const revision='loc02/v2.2'
export function shells(frame,reg,batch){
  const sites={}
  const parcels=frame.plots.map(({id,form,origin})=>{
    const {site,hash}=forms[form.type]
    sites[site]??=batch.site(site)
    insist(sha(sites[site])===hash,'Changed shell source '+site)
    return lot(id,form.type,origin)
  })
  return build({reg,sites},frame.m,parcels)
}

export function reserve(frame,m,checks,reg){
  const keep=[],routes=[],work=[],zones={}
  for(const e of Object.values(frame.edges)){
    keep.push(...e.grid,e.landing,...e.seats)
    routes.push([e.landing,e.cell])
  }
  for(const g of frame.nodes.values())if(g.lot||g.keep)zones[g.k]=g.lot?'keep':'clear'
  for(const stroke of frame.lines)routes.push(stroke.points.map(p=>pin(m,p)))
  // A wall-supported two-square eave can cover the exterior door
  // witness. Keep the covered tail as reserved work space. Feed only
  // the open portion of the path to the outdoor terrain brushes.
  const eaves=new Set(m.objects.filter(o=>o.id.endsWith('-porch-cap-0')||o.id.endsWith('-porch-cap-1'))
    .map(o=>W.address(m,o)))
  const scene=eaves.size?W.compilePlay(m,reg):null
  for(const c of checks){
    if(c.service)work.push(c.service)
    const p=frame.plots.find(p=>p.id===c.id)
    const apron=pin(m,p.apron),yard=pin(m,p.yard)
    const covered=h=>eaves.has(W.address(m,W.hex(m,...h)))
    if(scene&&covered(c.exterior)){
      const path=leg(scene,apron,c.exterior)
      insist(path.length>1&&!covered(apron),'Approach starts under canopy')
      while(covered(path.at(-1)))keep.push(path.pop())
      routes.push(path)
    }else routes.push([apron,c.exterior])
    work.push(c.exterior,apron,yard)
    insist(W.hexDistance(W.hex(m,...apron),W.hex(m,...c.exterior))<=7,
      'Door faces away from its public approach at '+p.id)
  }
  return {keep,routes,work,zones}
}
export function fitDistrict(frame,reg,batch,spec,construct=shells){
  const basis=surface(frame,reg)
  const {m,checks,units,outdoor}=construct(frame,reg,batch)
  basis.margins=settleMargins(frame,m,reg)
  const lamps=poles(m,reg,frame,frame.poleFaces||checks)
  const yard=outdoor?.(frame,checks)
  const opts=reserve(frame,m,checks,reg)
  const {profile,rng,nodes,w}=frame
  const stats=scatter(m,reg,batch.make,{...profile,rate:profile.rate*.52},nodes,rng,opts,spec.dressing)
  if(spec.layout)stats.margins=margins(frame,reg,batch,spec,opts)
  const front=frame.plots.map(p=>{
    const {id,type,door,exterior,inside,receiver,joins,via,worker}=checks.find(c=>c.id===p.id)
    return {...p,type,door,exterior,inside,receiver,worker,
      joins:joins.map(({door,a,b,mouth})=>({door,a,b,mouth})),via:via.map(j=>j.door)}
  })
  const report={map:w.id,front,lines:frame.lines,center:w.center,edges:frame.edges,lamps,stats,
    seeds:rng.seeds,cut:frame.deposits,basis}
  if(yard)report.yard=yard
  return {m,report,units,checks}
}

export function connect(root,g,records){
  const edges=id=>records.find(r=>r.map===id).edges
  for(const {from,to,side} of g.links){
    const a=edges(from)[side],b=edges(to)[opposite[side]]
    const [out,back]=X.link(root,{map:from,id:'to-'+to,cell:a.cell},
      {map:to,id:'to-'+from,cell:b.cell},{minutes:2})
    for(const [e,o,d] of [[out,a,b],[back,b,a]])Object.assign(e,
      {side:o.side,frontage:o.design,cells:o.grid,arrival:d.landing})
  }
}
function length(sc,from,to,busy){
  return leg(sc,from,to,busy).length-1
}
export function verifyDistrict(root,m,reg,r){
  const sc=W.compilePlay(m,reg),taken=new Set(),occupied=new Set(),access={},grids=[]
  const outside=new Set(sc.cells)
  const at=h=>sc.byHex.get(String(h))
  const leaf=h=>insist(outside.has(at(h)),'Inaccessible '+m.id+' '+h)
  verifyPower(sc,r.lamps)
  const reserved=new Set()
  for(const e of Object.values(r.edges)){
    for(const h of e.seats){leaf(h);occupied.add(at(h))}
    for(const h of e.grid){leaf(h);reserved.add(at(h))}
  }
  const places={hub:m.spawn}
  for(const c of r.front){
    // A service pad and public approach must still work with the other
    // occupied. Neither proof can cut a corner by triggering an exit.
    const yard=pin(m,c.yard)
    leaf(c.exterior);leaf(yard)
    const gate=sc.ids.get(c.door)
    insist(gate?.o.door&&!gate.o.door.open&&!W.blocker(sc.layers.interact,at(c.exterior),gate.o,c.door),
      'Lost entrance '+c.id)
    places[c.id]=c.exterior
    const closed=new Set([...occupied,...reserved])
    const into=length(sc,m.spawn,c.exterior,new Set([...closed,at(yard)]))
    const delivery=length(sc,m.spawn,yard,new Set([...closed,at(c.exterior)]))
    access[c.id]={into,delivery,through:gate.o.id}
  }
  for(const e of m.exits){
    if(e.vertical)continue
    const d=X.landing(root,e),p=r.edges[e.side]
    insist(d.dest?.to===m.id&&d.dest.target===e.id&&String(d.dest.arrival)===String(p.landing),'Missing return '+e.id)
    const cover=roadCover(m,e.side,e.frontage,t=>!!m.terrain[W.address(m,t)])
    const live=new Set(e.cells.map(String))
    for(const t of cover.values()){
      const k=String(pair(t))
      insist(!taken.has(k)&&(!sc.byHex.has(k)||live.has(k)),'Conflicting approach to '+e.id)
      taken.add(k)
    }
    insist(cover.size>live.size,'Missing margin '+e.id)
    places[e.id]=p.landing
    // The outermost vertex of a folded lip can have only two neighbors,
    // both on the same grid. Pointer orders stop on the first paid contact.
    const reached=p.grid.map(h=>{
      const journey=leg(sc,p.landing,h,occupied)
      const i=journey.findIndex(c=>reserved.has(at(c)))
      insist(i>0&&live.has(String(journey[i])),'Wrong or missing first contact.')
      return {ordered:h,entered:journey[i],steps:i}
    })
    grids.push({id:e.id,side:e.side,backed:cover.size,trigger:live.size,
      turn:p.design.turn,landing:p.landing,steps:reached})
  }
  for(const t of reserved)occupied.add(t)
  const matrix={}
  for(const [a,from] of Object.entries(places)){
    matrix[a]={}
    for(const [b,to] of Object.entries(places))matrix[a][b]=length(sc,from,to,occupied)
  }
  // Confirm every individual street waypoint on the actual play mesh.
  const lines=r.lines.map(l=>{
    const path=[]
    for(const p of l.points){
      const h=pin(m,p)
      leaf(h)
      if(path.length)path.push(...leg(sc,path.at(-1),h).slice(1))
      else path.push(h)
    }
    return {id:l.id,steps:path.length-1,bends:Math.max(0,polyline(l.path).length-2)}
  })
  const stock=r.priority&&r.yard?.pens.length?checkStock(sc,r):undefined
  return {access,matrix,grids,lines,exterior:exterior(sc),art:m.objects.length,...(stock&&{stock})}
}
export function finish(ctx,root,manifest){
  const text=X.encode(root,ctx.reg),opened=X.decode(text,ctx.reg)
  insist(text===X.encode(opened,ctx.reg),'Reopen changed district state.')
  const report=X.audit(opened,ctx.reg)
  insist(!report.errors.length,report.errors.slice(0,4).join('. '))
  const checks=manifest.districts.map(r=>verifyDistrict(opened,X.page(opened,r.map),ctx.reg,r))
  const hash=sha(text)
  return {spec:manifest.spec,text,report,sha256:hash,manifest:compact({...manifest,sha256:hash,checks})}
}
export function town(ctx,input){
  const spec=brief(input),batch=ctx.batch(),graph=basin(spec)
  const drafts=graph.wards.map(w=>fitDistrict(streetPlan(graph,spec,w),ctx.reg,batch,spec))
  const root=X.create('loc02-'+spec.recipe.split('/')[1]+'-'+spec.seed,graph.title+' · '+spec.seed,drafts[0].m)
  root.maps=drafts.map(d=>d.m)
  const districts=drafts.map(d=>d.report)
  connect(root,graph,districts)
  root.hero.hour=spec.time==='night'?22:10
  root.location={version:2,generation:revision,spec}
  return finish(ctx,root,{generation:revision,spec,inputs:batch.inputs(),graph,districts,
    roadHash:sha(districts.map(d=>d.lines)),seeds:Object.assign({},graph.seeds,...districts.map(d=>d.seeds))})
}
