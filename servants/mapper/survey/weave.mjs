// Offline overlay compiler. Survey sheets and authored bindings stay with
// the private installation. This file contains neither positions nor art.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import * as W from '../world.mjs'
import * as X from '../project.mjs'
import {destination} from '../zone.mjs'

const [kit,planPath,report]=process.argv.slice(2)
const bytes=p=>readFileSync(join(kit,p+'.json'))
const get=p=>JSON.parse(bytes(p))
const catalog=get('catalog'),hash=catalog.charterHash,original=bytes('charter-'+hash)
X.ensure(createHash('sha256').update(original).digest('hex')===hash,'Check the original campaign master')
const reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(get('survey/pieces'))})
const root=X.decode(String(original),reg)
const plans=JSON.parse(readFileSync(planPath))
const delta={version:1,stock:hash,pages:[],added:[],paths:[]},log={}
// A side passage is always reciprocal, within the same settlement and
// downstream of a real campaign entrance. No new public travel landings.
const extensions=new Set()
for(const [key,v] of Object.entries(plans))if(v.extension){
  const {site,title,indoor=false,fixtures=[]}=v.extension
  X.ensure(!X.page(root,key)&&root.routes.sites[site],'Invalid additional place '+key)
  const blank=X.page(root,root.routes.sites[site].map)
  const {format,version,kit,width,height,hexY,spawn}=blank
  root.maps.push({format,version,kit,width,height,hexY,spawn,spatial:1,elevation:+(v.sheet.split(':')[1]||0),
    id:key,title,site,indoor,actors:[],triggers:[],exits:[],objects:fixtures})
  extensions.add(key)
}
for(const [key,v] of Object.entries(plans))if(v.extension){
  for(const [i,[parent,from,to,minutes=2]] of v.extension.links.entries()){
    const target=X.page(root,parent)
    X.ensure(target?.site===v.extension.site&&!target.district,'Unsafe link to '+parent)
    const id='way-'+key+'-'+i,back='return-'+i
    const [path]=X.link(root,{map:parent,id,cell:from},{map:key,id:back,cell:to},{minutes})
    if(plans[parent])plans[parent].exits[id]=from
    else {
      // A discovered trailhead keeps its existing plan and mechanics.
      // Its only delta is a walkable returnable spur. Never alter roads.
      const site=root.routes.sites[target.site],s=W.compile(target,reg)
      const c=s.byHex.get(String(from))
      X.ensure(site.find&&site.map===parent&&c&&s.cells.includes(c)&&c.near.length>=3&&
        !W.occupancy(s,target.actors).has(c)&&!target.exits.some(q=>q!==path&&String(q.cell)===String(from)),
        'No free trailhead at '+parent+' '+from)
      delta.paths.push({parent,path})
    }
    v.exits[back]=to
  }
}
const pair=c=>[c.col,c.row]
const xy=c=>({x:c.x,y:c.y})
const mark=o=>o.counter||o.detail||o.id
const interest=o=>o.counter||o.detail||o.action||o.examine||o.door||o.container||o.entrySide||
  o.effectFlag||o.effectUnless||o.lock||o.trap||o.landmark
function closest(candidates,point,accept=()=>true){
  let best=Infinity,winner
  for(const c of candidates){
    const score=(c.x-point.x)**2+2.5*(c.y-point.y)**2
    if(score<best&&accept(c)){best=score;winner=c}
  }
  return winner
}
function neighbors(c){
  const seen=new Set([c])
  for(const p of seen)for(const n of p.near)seen.add(n)
  return seen
}
function contents(o){
  const fields=['counter','detail','container','action','contents','lock','trap','landmark','label','examine','requires','owner']
  return Object.fromEntries(fields.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]))
}
function stitch(old,plan){
  const [file,deck=0]=plan.sheet.split(':')
  const page=get('survey/sites/survey-'+file).maps.find(m=>m.elevation===Number(deck))
  const info=log[old.id]={sheet:plan.sheet,exits:{},posts:{},targets:{},warnings:[]}
  const survey={...page.survey,previous:{width:old.width,height:old.height,hexY:old.hexY,spawn:old.spawn}}
  const {boundary,banks,objects,terrain,variations,steam,...keep}=structuredClone(old)
  const m={...keep,survey,origin:page.origin,hexY:0,terrain:page.terrain,objects:page.objects,
    width:page.width,height:page.height,spawn:page.spawn}
  const grid=a=>W.hex(m,...a)
  const skip=new Set(plan.remove||[])
  m.objects=m.objects.filter(o=>!skip.has(o.id))
  for(const o of m.objects){
    // An archive chest has no retail inventory. Do not invent a reward.
    if(o.container&&m.district)delete o.container
    if(o.door&&plan.open?.includes(o.id))o.door.open=true
    if(o.lamp&&plan.unlit)delete o.lamp
    // A second sprite (e.g. a fire under a pot) may occupy the
    // same pin. Keep collision and projectiles. Only allow reaching
    // the named item on that stack, never a click through a wall.
    if(plan.underlay?.includes(o.id)){
      X.ensure(reg.get(o.proto).layer==='props'&&!o.door&&o.lamp&&
        m.objects.some(top=>o!==top&&o.x===top.x&&o.y===top.y&&top.solid),
        'Expected a stacked emitter at '+o.id)
      o.channels={...o.channels,interact:false}
    }
  }
  if(plan.lights)m.lighting=true
  const active=objects.filter(interest)
  const matched=new Set()
  const touched=new Set()
  const nav=W.compile(m,reg)
  const op=W.compile(X.unlocked(m),reg)
  const sector=plan.sector?op.at(grid(plan.sector)):op.start
  X.ensure(sector,'No initial component at '+m.id)
  const reach=neighbors(sector)
  const pool=nav.allCells.filter(c=>reach.has(op.at(c))&&c.near.length>=2)
  const noSpace=new Set()
  const reserve=(want,choices=pool,filter=()=>true,burn=true)=>{
    const found=closest(choices,grid(want),c=>!noSpace.has(String(pair(c)))&&filter(c))
    X.ensure(found,'No free position in '+m.id+' near '+want)
    if(burn)noSpace.add(String(pair(found)))
    return found
  }
  function position(c,want,mark){
    const dx=Math.round(Math.hypot(c.col-want[0],(c.row-want[1])*.62))
    if(dx>4)info.warnings.push([mark,want,pair(c),dx])
    return pair(c)
  }
  m.spawn=pair(reserve(plan.start||page.spawn,pool,c=>c.near.length>=3))
  const startZone=neighbors(nav.byHex.get(String(m.spawn)))
  const hall=pool.filter(c=>startZone.has(c))
  const doors=nav.groundObjects.filter(e=>e.o.door)
  const floor=c=>!nav.roofCells.has(W.address(m,c))
  const street=new Set(plan.street||[])
  const inside=new Set(plan.inside||[])
  const openAir=hall.filter(floor)
  // Route identity, requirements, skill conditions and the receiving
  // district's return remain the ones owned by the campaign.
  for(const e of m.exits){
    const target=plan.exits?.[e.id]||plan.exits?.[e.to]
    X.ensure(target,'Missing crossing '+m.id+' → '+e.to)
    const primary=e.crossing==='carpet'||e.arrivalSide||plan.main?.includes(e.to)
    const exposed=street.has(e.id)||street.has(e.to)
    const c=reserve(target,exposed?openAir:primary?hall:pool,c=>c.near.length>=3&&(!e.arrivalSide||floor(c)))
    info.exits[e.to]=e.cell=position(c,target,e.id)
    if(e.crossing==='carpet')e.moved=true
  }
  for(const a of m.actors){
    const spot=plan.posts?.[a.script||a.id]
    X.ensure(spot,'Missing post '+m.id+' · '+a.id)
    const c=reserve(spot,street.has(a.id)?openAir:inside.has(a.id)?hall:pool,c=>c.near.length>=3)
    Object.assign(a,xy(c))
    info.posts[a.script||a.id]=position(c,spot,a.id)
    if(plan.facing?.[a.id]!=null)a.dir=plan.facing[a.id]
    if(a.patrol?.length||a.shifts?.length){
      const room=nearRoom(nav,c)
      const near=Array.from(neighbors(c)).filter(p=>p!==c&&nearRoom(nav,p)===room&&p.near.length>2&&
        !noSpace.has(String(pair(p))))
      const mark=(i,aim)=>pair(closest(near,grid(aim||[c.col+(i%2?-3:3),c.row+(i%3?-2:2)]))||c)
      if(a.patrol)a.patrol=a.patrol.map((v,i)=>mark(i,plan.patrol?.[a.script||a.id]?.[i]))
      for(const [i,v] of (a.shifts||[]).entries())if(v.cell)v.cell=mark(i)
    }
  }
  function nearRoom(s,p){return s.roofCells.get(W.address(m,p))}
  // Prefer a selected existing surface. Added working parts occupy an
  // already free hex and retain their own active state, never a whole
  // second building or a duplicate actor. Source and placement IDs differ.
  const inserts=[]
  const office=plan.targets||{}
  // Test the real landing with workers at their posts. A visible wall
  // panel on the far side of a decorative void is not a usable surface.
  const landing=op.at(grid(m.spawn)),busy=W.occupancy(op,m.actors)
  const aisle=W.paths(landing,{occupied:busy})
  for(const o of active){
    const key=mark(o)
    const spec=office[key]
    if(!spec){
      if(o.action||o.counter||o.detail||o.examine||o.door||o.container||o.trap||o.entrySide||o.landmark||o.effectFlag||o.effectUnless)
        throw Error('Missing working fixture '+m.id+' · '+key)
      continue
    }
    matched.add(key)
    const want=Array.isArray(spec)?spec:spec.cell
    const mode=spec.mode||'add'
    X.ensure(want,'Need binding at '+key)
    const pos=grid(want)
    let part
    if(o.door){
      const e=closest(doors.map(e=>e.o),pos,q=>!touched.has(q.id))
      X.ensure(e,'No historic door for '+o.id)
      touched.add(e.id)
      part=e
      part.sourceId=e.id
      part.id=o.id
      Object.assign(part,contents(o),{door:o.door})
    }else if(mode==='bind'||mode==='wall'){
      const onWall=mode==='wall'
      const strong=!!(o.examine||o.counter||o.detail||o.action||o.container||o.landmark)
      const candidates=nav.groundObjects.filter(e=>!e.o.door&&!touched.has(e.o.id)&&!e.o.counter&&!e.o.detail&&
        !e.o.action&&!e.o.sourceId&&(onWall?e.p.layer==='walls':e.p.layer==='props')&&
        !e.o.onRoof&&(!o.action?.change||!e.p.flat)&&(!spec.name||e.p.label===spec.name))
      const chosen=closest(candidates.map(e=>e.o),pos,q=>!strong||!!W.approach(op,q,landing,busy,aisle))
      X.ensure(chosen,'No free binding for '+o.id)
      touched.add(chosen.id)
      part=chosen
      part.sourceId=part.id
      for(const k of ['examine','container','label'])delete part[k]
      Object.assign(part,contents(o),{id:o.id})
    }else{
      const places=street.has(key)?openAir:(o.entrySide||inside.has(key))?hall:pool
      const c=reserve(want,places,q=>!o.entrySide||floor(q),!(o.effectFlag||o.effectUnless))
      part={...o,...xy(c),solid:false,sight:false}
      for(const k of ['footprints','prefab','cutaway','slope','bundle','group','onRoof','behind','channels','offset','depth','foot','foundation'])delete part[k]
      if(spec.proto)part.proto=spec.proto
      if(spec.scale&&reg.get(part.proto).layer==='props')part.scale=spec.scale
      if(spec.offset)part.offset=spec.offset
      if(spec.depth)part.depth=spec.depth
      if(spec.solid){
        part.solid=true
        part.foot=spec.foot||[27,14]
      }
      inserts.push(part)
    }
    info.targets[key]=[...position(W.hexAt(m,part),want,key),part.proto,part.sourceId||'placed']
  }
  for(const k of Object.keys(office))X.ensure(matched.has(k),'Unused pin '+m.id+' · '+k)
  m.objects.push(...inserts)
  // Preserve authored switch lights. A source level may already consume
  // the entire emitter allowance before adding a working light.
  const lamps=m.objects.filter(o=>o.lamp)
  const budget=lamps.length-96
  if(budget>0){
    const staticLights=lamps.filter(o=>o.id.startsWith('survey-')).sort((a,b)=>
      a.lamp.radius*a.lamp.strength-b.lamp.radius*b.lamp.strength)
    info.unlit=staticLights.slice(0,budget).map(o=>{delete o.lamp;return o.id})
  }
  if(plan.road)m.survey.road=pair(reserve(plan.road,hall))
  if(plan.dog)m.survey.dog=plan.dog.map(v=>pair(reserve(v,hall,c=>c.near.length>=4,false)))
  if(plan.custody)m.survey.custody=pair(reserve(plan.custody))
  if(plan.steam)m.steam=plan.steam
  if(steam)X.ensure(m.steam,'Preserve pressure vent layout '+m.id)
  for(const t of m.triggers||[]){
    const area=plan.triggers?.[t.id]
    X.ensure(area,'Missing trigger '+t.id)
    Object.assign(t,area)
  }
  X.ensure(!variations,'Retain variable ground on '+m.id+' until remapped')
  const after=W.compile(m,reg),wide=W.compile(X.unlocked(m),reg)
  const open=new Set(wide.cells)
  const alive=c=>open.has(c)
  const idle=W.occupancy(wide,m.actors)
  // Opt-in, private frame references. A Look remains a Look. It
  // cannot take ownership of a door, container or scripted counter.
  if(plan.readings){
    const tree=W.paths(wide.start,{occupied:idle})
    info.readings={}
    for(const [labels,[label,examine]] of Object.entries(plan.readings)){
      const eligible=wide.groundObjects.filter(({o,p})=>labels.split('|').includes(p.label)&&
        p.survey&&p.layer==='props'&&o.id.startsWith('survey-')&&!o.sourceId&&
        !interest(o)&&!o.onRoof&&!o.label)
      const surface=closest(eligible.map(e=>e.o),wide.start,o=>!!W.approach(wide,o,wide.start,idle,tree))
      if(!surface){
        info.warnings.push(['no reachable surface',labels])
        continue
      }
      Object.assign(surface,{label,examine})
      ;(m.survey.readings??=[]).push(surface.id)
      info.readings[surface.id]=[label,...pair(W.hexAt(m,surface))]
    }
  }
  const must=(ok,name)=>X.ensure(ok,'No approach '+m.id+' · '+name)
  must(after.start&&after.cells.length>=18,'start')
  for(const e of m.exits)must(alive(wide.at(grid(e.cell)))&&after.at(grid(e.cell)),e.id)
  for(const a of m.actors){
    must(alive(wide.at(a))&&after.at(a)&&W.approach(wide,a),a.id)
    for(const v of a.patrol||[])must(alive(wide.at(grid(v))),a.id+' patrol')
  }
  for(const e of wide.groundObjects){
    const o=e.o
    if(o.action||o.counter||o.detail||(o.container||o.examine)&&info.targets[o.id]||o.landmark){
      const goal=destination(e)
      const available=W.approach(wide,goal)
      must(available,o.id)
      if(idle.has(available)&&!W.approach(wide,goal,wide.start,idle))
        info.warnings.push(['crowded',o.id])
    }
  }
  info.count={closed:after.cells.length,open:wide.cells.length,retained:matched.size,
    doors:wide.groundObjects.filter(e=>e.o.door).length,added:inserts.length,source:m.objects.length-inserts.length}
  return m
}

let errors=0
for(const [id,plan] of Object.entries(plans)){
  try{
    const old=X.page(root,id)
    X.ensure(old&&old.id===id&&plan.sheet,'Invalid binding plan for '+id)
    const page=stitch(old,plan)
    if(extensions.has(id)){
      delete page.survey.previous
      delta.added.push(page)
    }else delta.pages.push(page)
    console.log(id,log[id].count.open,'open ·',log[id].warnings.length,'notes')
  }catch(e){console.error(id,e.message);errors++}
}
if(report)writeFileSync(report,JSON.stringify(log,null,2))
if(errors)throw Error('Some overlays failed. The previous edition was left alone.')
const table=new Map(delta.pages.concat(delta.added).map(m=>[m.id,m]))
const result={...root,m01:1,maps:root.maps.map(m=>table.get(m.id)||m)}
X.validate(result,reg)
for(const m of result.maps)for(const e of m.exits||[]){
  if(e.arrival&&table.has(e.to))throw Error('A landing needs adjustment on '+m.id+' → '+e.to)
}
// Keep the development shelf small. These appointments only select an
// editor page. They are never consumed as journey routes or discoveries.
const shelf=get('survey/index')
shelf.areas=result.maps.map(m=>({
  id:m.id,title:m.title,region:m.site||m.district||'',level:m.elevation||0,
  ...(m.survey?{source:'survey-'+m.survey.source+'-'+m.survey.level}:{})
}))
writeFileSync(join(kit,'survey','bound.json'),JSON.stringify(delta))
writeFileSync(join(kit,'survey','index.json'),JSON.stringify(shelf))
console.log(delta.pages.length,delta.added.length,'survey districts in',JSON.stringify(result).length,'characters')
