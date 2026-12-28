// Compile a private, repeatable expansion over an immutable earlier binding.
// Arguments: kit, prior bound.json, local authoring file, receipt.
// Nothing in this file knows which settlements are present in the archive.
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../world.mjs'
import * as X from '../project.mjs'
import {edition} from './edition.mjs'
import {pin,distance,street} from './thresholds.mjs'
import {signature} from '../frontier/explore.mjs'
import {destination} from '../zone.mjs'
const [kit,previous,input,receipt]=process.argv.slice(2)
const read=f=>JSON.parse(readFileSync(f))
const get=f=>read(join(kit,f+'.json'))
const write=(name,body)=>{
  const path=join(kit,'survey',name+'.json')
  writeFileSync(path+'.pending',JSON.stringify(body))
  renameSync(path+'.pending',path)
}
const plans=read(input),patch=read(previous),index=get('survey/index')
const catalog=get('catalog'),reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(get('survey/pieces'))})
const base=get('charter-'+catalog.charterHash)
X.ensure(patch.stock===catalog.charterHash&&!patch.stops,'Wrong prior edition')
const root=edition(base,reg,patch)
const members=new Map([...patch.pages,...patch.added].map(m=>[m.id,m]))
const oldSides=new Set(patch.paths.map(p=>p.parent))
const source=m=>m.survey.source+'-'+m.survey.level
const seen=new Set([...members.values()].map(source))
const report={previous:signature(root.routes),fields:[],joins:[],adjusted:[]}
patch.stops=plans.stops
const cache=new Map()
function area(m){
  if(!cache.has(m)){
    if(cache.size>=4)cache.delete(cache.keys().next().value)
    cache.set(m,street(m,reg))
  }
  return cache.get(m)
}
function approach(m,anchor,cap,outside=false){
  const nav=area(m)
  const pos=anchor||m.spawn
  const start=outside?new Set(nav.now.cells.map(c=>String(pin(c)))):null
  const clear=c=>!nav.now.roofCells.has(W.address(m,c))&&start.has(String(pin(c)))
  return nav.reserve(pos,cap,outside?clear:undefined)
}
for(const f of plans.fields){
  X.ensure(!X.page(root,f.id)&&!seen.has(f.source),'Used sheet or ID '+f.id)
  const record=get('survey/sites/survey-'+f.source.slice(0,-2))
  const ref=record.maps.find(q=>q.id==='survey-'+f.source)
  X.ensure(ref,'Unknown sheet '+f.source)
  const {format,version,kit,width,height,origin,terrain,objects,survey,spawn}=ref
  const m={format,version,kit,width,height,hexY:0,origin,spatial:1,terrain,objects,survey,
    spawn,id:f.id,title:f.title,site:f.site,indoor:!!f.indoor,elevation:f.depth??ref.elevation,
    actors:[],triggers:[],exits:[]}
  if(f.inland)m.inland=true
  if(f.sector)m.spawn=f.sector
  if(f.fixture){
    // Small, documented additions to bare landings. Never replace an object
    // or award inventory. A container must use the normal authoring tools.
    const provisional=street(m,reg)
    const origin=W.hex(m,...m.spawn)
    const first=new Set(provisional.now.cells.map(c=>String(pin(c))))
    const candidates=provisional.possible.filter(c=>c.near.length>=4&&
      distance(c,origin)>=2&&first.has(String(pin(c))))
    const pos=candidates.sort((a,b)=>distance(a,origin)-distance(b,origin))[0]
    X.ensure(pos&&reg.get(f.fixture)?.layer==='props','No clear fixture shelf on '+m.id)
    m.objects.push({id:'station-reading',proto:f.fixture,x:pos.x,y:pos.y,label:f.label,
      solid:true,sight:false,examine:f.note})
    m.survey.readings=['station-reading']
  }
  const s=area(m)
  X.ensure(s.now.cells.length>1&&s.possible.length>1,'Isolated field '+m.id)
  const landing=approach(m,f.start||m.spawn)
  // Choose a safe first step with room for a following party.
  const c=s.now.byHex.get(String(landing))
  if(c?.near.length>=3&&s.now.cells.includes(c))m.spawn=landing
  if(f.note&&!f.fixture){
    const entries=s.open.groundObjects.filter(({o,p})=>!o.door&&!o.container&&
      !o.onRoof&&p.layer==='props'&&!o.label&&(!f.labels||f.labels.includes(p.label)))
    const aim=W.hex(m,...m.spawn)
    entries.sort((a,b)=>distance(a.o,aim)-distance(b.o,aim))
    const found=entries.find(e=>W.approach(s.open,destination(e),s.open.start,s.occupied,s.from))
    if(found){
      found.o.label=f.label||'Signs of use'
      found.o.examine=f.note
      m.survey.readings=[found.o.id]
    }
  }
  seen.add(f.source)
  patch.added.push(m)
  members.set(f.id,m)
  root.maps.push(m)
  report.fields.push({id:f.id,source:source(m),visit:m.site,arrival:m.spawn,rooms:s.open.roofCells.size,
    first:s.now.cells.length,accessible:s.from.prev.size,reading:survey.readings})
}
for(const {id,to,exit,at,other,limit=4} of plans.move||[]){
  const m=members.get(id),e=m.exits.find(e=>e.to===to&&(!exit||e.id===exit))
  const n=members.get(to),b=n.exits.find(v=>v.id===e.target&&v.to===id)
  for(const [p,u,mark] of [[m,e,at],[n,b,other]])if(mark){
    X.ensure(u,'Missing reciprocal on '+p.id)
    const before=u.cell
    u.cell=approach(p,mark,limit)
    report.adjusted.push({map:p.id,exit:u.id,before,after:u.cell})
  }
}
for(const [i,l] of plans.links.entries()){
  const m=X.page(root,l.from),n=X.page(root,l.to)
  X.ensure(m&&n&&m.site===n.site&&m.site&&!m.district&&!n.district,'Wrong precinct on '+l.from+' to '+l.to)
  const key='path-'+l.to+'-'+i
  const a={map:m.id,id:key,cell:approach(m,l.at,l.limit,l.road),label:l.label}
  const b={map:n.id,id:'back-'+i,cell:approach(n,l.other,l.limit,l.road),label:l.back}
  const [path,back]=X.link(root,a,b,{minutes:l.minutes||3})
  if(l.when)Object.assign(path,{when:l.when,denied:l.denied})
  if(l.returnWhen)Object.assign(back,{when:l.returnWhen,denied:l.denied})
  if(!members.has(m.id)){
    X.ensure(!oldSides.has(m.id)&&base.routes.sites[m.site]?.find&&base.routes.sites[m.site].map===m.id,
      'Cannot attach to '+m.id)
    oldSides.add(m.id)
    patch.paths.push({parent:m.id,path})
  }
  X.ensure(members.has(n.id),'Missing extension')
  report.joins.push({from:a,to:b,minutes:path.minutes})
}
const final=edition(get('charter-'+catalog.charterHash),reg,patch)
report.current=signature(final.routes)
report.total=final.maps.length
index.areas=final.maps.map(m=>({id:m.id,title:m.title,region:m.site||m.district||'',level:m.elevation||0,
  ...(m.survey?{source:'survey-'+source(m)}:{})}))
writeFileSync(receipt,JSON.stringify(report,null,1))
write('bound',patch)
write('index',index)
console.log(report.total,'fields,',report.joins.length,'new connections. Chart',report.previous,'→',report.current)
