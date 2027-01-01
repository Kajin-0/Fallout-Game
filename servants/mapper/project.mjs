import {validateFloors,samePanel} from './vertical.mjs'
import {certifyStreets} from './road-grids.mjs'
import {reviewPlacements} from './placement-review.mjs'
import {checkTown} from './frontier/districts/passages.mjs'
import {validateRoutes} from './frontier/roads.mjs'
import {checkDeck} from './frontier/deck.mjs'
// The project is an envelope around ordinary version-one maps. Never write
// a visited door, a dead actor or a playtest inventory into this document.
import {checkContent} from './content.mjs'
import * as W from './world.mjs'
import {channels,crossesOpening} from './spatial.mjs'
import {destination} from './zone.mjs'
import {printedProject} from './frontier/charter/signatures.mjs'

export const FORMAT='servants.project'
export const VERSION=1
export const MAX_BYTES=12000000
export const REGIONAL_BYTES=56000000
export const isProject=x=>x?.format===FORMAT
export const documents=x=>isProject(x)?x.maps:[x]
// A live journey can materialize a local outdoor sector on demand. Keep
// these views out of the immutable document, project count and JSON.
const fieldPages=new WeakMap()
export const outdoorPages=(root,resolve)=>fieldPages.set(root,resolve)
export const page=(x,id)=>documents(x).find(d=>d.id===(id||x.entry||x.id))||fieldPages.get(x)?.(id)
export const ensure=(ok,message)=>{if(!ok)throw Error(message)}
export const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
export const short=(s,max=64)=>typeof s==='string'&&s.trim()!==''&&s.length<=max&&!/[<>\u0000-\u0008]/.test(s)
export const coord=a=>Array.isArray(a)&&a.length===2&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=335)
const commonKeys=new Set(['__proto__','prototype','constructor'])
export function safeTree(data,level=0){
  ensure(level<40,'Document nesting too deep')
  if(data && typeof data==='object'){
    for(const k of Object.keys(data)){
      ensure(!commonKeys.has(k),'Reserved field in document')
      safeTree(data[k],level+1)
    }
  }else if(typeof data==='number')ensure(Number.isFinite(data),'Non-finite number')
  return data
}
export function create(id,title,map){
  const first={...structuredClone(map),spatial:1}
  return {format:FORMAT,version:VERSION,id,title,revision:1,entry:first.id,maps:[first],
    prototypes:{},assemblies:[],dialogues:{},quests:{},tokens:{},hero:{caps:24,bag:{},hour:10}}
}
export function addMap(root,reg,id,title,width=1970,height=1200,elevation=0){
  ensure(isProject(root)&&W.validId(id)&&!page(root,id),'Choose a new map ID')
  const map={...W.newLocation(reg,width,height),id,title,elevation,spatial:1,actors:[],exits:[]}
  W.validate(map,reg)
  root.maps.push(map)
  return map
}
export function link(root,a,b,options={}){
  ensure(a.map!==b.map,'Choose two different levels or districts')
  const make=(u,v)=>{
    const m=page(root,u.map)
    ensure(m&&coord(u.cell)&&W.validId(u.id)&&!m.exits?.some(e=>e.id===u.id),'Invalid or duplicate exit on '+u.map)
    return {id:u.id,label:u.label||'To '+page(root,v.map)?.title,cell:[...u.cell],to:v.map,target:v.id,...options}
  }
  const x=make(a,b),y=make(b,a)
  ;(page(root,a.map).exits??=[]).push(x)
  ;(page(root,b.map).exits??=[]).push(y)
  return [x,y]
}
export function unlink(root,map,id) {
  const exit=map.exits?.find(e=>e.id===id)
  if(!exit)return
  const other=page(root,exit.to)
  if(other)other.exits=(other.exits||[]).filter(e=>!(e.id===exit.target&&e.to===map.id&&e.target===id))
  map.exits=map.exits.filter(e=>e.id!==id)
}
export function landing(root,exit){
  const map=page(root,exit.to)
  const dest=map?.exits?.find(e=>e.id===exit.target)
  const cell=exit.arrival||dest?.cell||(!exit.target&&map?.spawn)
  return map&&cell?{map,cell,point:W.hex(map,...cell),dest}:null
}

// No art paths or dimensions can be substituted by a project. A local
// prototype affects *all* instances which have no explicit override.
export function registry(base,root){
  if(!isProject(root)||!Object.keys(root.prototypes||{}).length)return base
  const reg=new Map(base)
  for(const [id,fields] of Object.entries(root.prototypes)){
    const p=base.get(id)
    ensure(p&&record(fields),'Unknown prototype '+id)
    for(const [k,v] of Object.entries(fields)){
      const pair=Array.isArray(v)&&v.length===2
      const valid=k==='pivot'?p.layer==='props'&&pair&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=1)
        :k==='foot'?p.layer==='props'&&pair&&v.every(n=>Number.isInteger(n)&&n>=1&&n<=280)
        :k==='channels'?['walls','props'].includes(p.layer)&&record(v)&&Object.entries(v).every(([c,n])=>channels.includes(c)&&
          (typeof n==='boolean'||['sound','light','cover'].includes(c)&&Number.isFinite(n)&&n>=0&&n<=1))
        :k==='approved'?typeof v==='boolean'
        :k==='grade'?['A','B','C'].includes(v)
        :['family','material'].includes(k)&&short(v,44)
      ensure(valid,'Invalid prototype property '+id+' / '+k)
    }
    reg.set(id,Object.freeze({...p,...fields,channels:{...p.channels,...fields.channels}}))
  }
  return reg
}
export function validate(root,base){
  safeTree(root)
  if(!isProject(root))return W.validate(root,base)
  ensure(root.version===VERSION,'Unsupported project version')
  ensure(W.validId(root.id)&&short(root.title)&&Number.isInteger(root.revision)&&root.revision>0,'Invalid project identity or revision')
  ensure(Array.isArray(root.maps)&&root.maps.length>0&&root.maps.length<=(root.m01===1?512:384),'Invalid number of project maps')
  for(const k of ['prototypes','quests','dialogues','tokens','hero'])if(root[k]!=null)ensure(record(root[k]),'Invalid '+k)
  const reg=registry(base,root),names=new Set(),people=new Set()
  for(const m of root.maps){
    W.validate(m,reg)
    const seenSides=new Set()
    for(const o of m.objects)if(o.entrySide!==undefined){
      ensure(!m.district&&['north','south','east','west'].includes(o.entrySide)&&
        !seenSides.has(o.entrySide)&&o.solid===false&&short(o.landmark),'Invalid approach on '+m.id)
      seenSides.add(o.entrySide)
    }
    ensure(!names.has(m.id),'Repeated map '+m.id)
    names.add(m.id)
    ensure(m.spatial===1&&short(m.title),'Project map needs a title and the shared spatial profile')
    const local=new Set(m.objects.map(o=>o.id))
    for(const a of m.actors||[]){
      ensure(!people.has(a.id)&&!['yardDog','companion','enemy','cache','dose','keeper','fitter'].includes(a.id),'Duplicate or reserved person '+a.id)
      people.add(a.id);local.add(a.id)
    }
    ensure(!m.exits||Array.isArray(m.exits)&&m.exits.length<=40,'Invalid exits on '+m.id)
    for(const e of m.exits||[]){
      ensure(W.validId(e.id)&&!local.has(e.id)&&short(e.label)&&coord(e.cell)&&W.validId(e.to)&&
        (e.target===undefined||W.validId(e.target))&&(!e.arrival||coord(e.arrival)),'Invalid exit on '+m.id)
      if(e.arrivalSide!==undefined){
        const lane=page(root,e.to),back=lane?.exits?.find(x=>x.id===e.target)
        ensure(root.charter===1&&!m.district&&m.site&&root.routes?.sites?.[m.site]?.map===m.id&&
          ['north','south','east','west'].includes(e.arrivalSide)&&!seenSides.has(e.arrivalSide)&&
          lane?.vergeOf===m.id&&lane.site===m.site&&!lane.indoor&&!lane.district&&!lane.trail&&
          back?.to===m.id&&back.target===e.id&&!back.when&&!e.when,'Invalid road connection on '+m.id)
        seenSides.add(e.arrivalSide)
      }
      local.add(e.id)
    }
  }
  validateFloors(root,reg)
  ensure(names.has(root.entry),'Entry map is missing')
  for(const m of root.maps)if(m.roadGrids!==undefined||(!root.m01&&m.exits?.some(e=>e.side&&e.cells)))certifyStreets(root,m,reg)
  if(root.edition===5){
    checkTown(root.maps.filter(m=>m.district))
    for(const s of Object.values(root.routes?.sites||{}))
      ensure(!page(root,s.map)?.district,'Public travel cannot bypass district permissions')
    for(const m of root.maps)if(!m.district)
      ensure(!m.exits?.some(e=>page(root,e.to)?.district),'District permissions require a town entry on '+m.id)
  }
  if(root.routes)validateRoutes(root)
  if(root.encounters)checkDeck(root)
  const sets=new Set()
  ensure(!root.assemblies||Array.isArray(root.assemblies)&&root.assemblies.length<=256,'Invalid assembly library')
  for(const a of root.assemblies||[]){
    if('survey' in a)ensure(typeof a.survey==='boolean','Invalid assembly lattice')
    ensure(W.validId(a.id)&&!sets.has(a.id)&&short(a.name)&&Array.isArray(a.objects)&&a.objects.length<=500,'Invalid assembly')
    sets.add(a.id)
    const ids=new Set()
    for(const o of a.objects){
      ensure(reg.has(o.proto)&&W.validId(o.id)&&!ids.has(o.id)&&Number.isFinite(o.x)&&Number.isFinite(o.y),'Invalid assembly part '+o.id)
      ids.add(o.id)
    }
    for(const t of a.floor||[])ensure(t.length===3&&Number.isInteger(t[0])&&Number.isInteger(t[1])&&reg.get(t[2])?.layer==='terrain','Invalid assembly floor')
  }
  checkContent(root)
  return root
}
export function decode(text,base){
  ensure(typeof text==='string'&&text.length<=REGIONAL_BYTES,'Project file is too large')
  const project=printedProject(JSON.parse(text))
  ensure(text.length<=MAX_BYTES||project?.m01===1&&project.charter===1,'Project file is too large')
  return validate(project,base)
}
export const encode=(doc,base)=>JSON.stringify(validate(doc,base),null,doc.edition===5||doc.survey?0:2)+'\n'
export function manifest(map,reg){
  const pieces=new Set(['loam',...Object.values(map.terrain)])
  for(const v of map.variations||[])for(const id of Object.values(v.tiles))pieces.add(id)
  for(const o of map.objects){
    pieces.add(o.proto)
    if(o.action?.change?.broken)pieces.add(o.action.change.broken)
    if(o.door)pieces.add(W.leafId(o,reg.get(o.proto)))
  }
  const skins=new Set((map.actors||[]).map(a=>a.skin||'Peasant'))
  const estimate=[...pieces].reduce((n,id)=>{const [x,y]=reg.get(id)?.pixels||[0,0];return n+x*y*4},0)
  return {id:map.id,level:map.elevation||0,pieces:[...pieces].sort(),skins:[...skins].sort(),sourceRGBA:estimate}
}
export function unlocked(map) {
  if(!map.objects.some(o=>o.door&&!o.door.open))return map
  return {...map,objects:map.objects.map(o=>o.door?{...o,door:{...o.door,open:true,locked:false}}:o)}
}

// Audit the graph after physical unlocks as well as the authored starting
// state. A lock may be deliberate. A doorway with no traversable edge isn't.
export function audit(root,base) {
  validate(root,base)
  const reg=registry(base,root), errors=[],warnings=[],maps=[], reached=new Set()
  const scenes=new Map()
  for(const m of documents(root)){
    const strict=!!m.spatial
    const now=W.compile(m,reg), open=unlocked(m)
    const s=open===m?now:W.compile(open,reg)
    scenes.set(m.id,s)
    const fail=msg=>errors.push(m.id+' · '+msg)
    const note=msg=>warnings.push(m.id+' · '+msg)
    const issue=strict?fail:note
    // Archived maps retain the non-destructive fitting inspector.
    // Enforce placement checks on newly authored locations.
    if(m.fittingReview)for(const msg of reviewPlacements(now))fail(msg)
    if(!now.start)fail('Blocked start')
    for(const o of m.objects)if(o.entrySide){
      const c=now.at(o)
      if(!c||!now.cells.includes(c)||now.roofCells.get(W.address(m,c))||m.actors?.some(a=>now.at(a)===c)||
        m.exits?.some(e=>String(e.cell)===c.col+','+c.row))fail('Blocked road approach '+o.id)
    }
    if(s.islands.length)note(s.islands.length+' isolated hexes with doors open')
    const actors=new Set()
    for(const a of m.actors||[]){
      const c=s.at(a)
      if(!c||!s.cells.includes(c)||!now.at(a)||a.x!==c.x||a.y!==c.y)fail('No reachable home hex for '+a.id)
      if(actors.has(c)||c===s.start)fail('Occupied start at '+a.id)
      actors.add(c)
      for(const v of a.shifts||[]){
        if(!v.cell)continue
        const p=coord(v.cell)&&s.at(W.hex(m,...v.cell))
        if(!p||!s.cells.includes(p)||p===s.start||m.exits?.some(e=>String(e.cell)===String(v.cell)))
          fail('Shift at '+v.at+' for '+a.id+' needs a free reachable hex')
      }
      for(const uv of a.patrol||[]){
        const p=coord(uv)&&s.at(W.hex(m,...uv))
        if(!p||!s.cells.includes(p))fail('Bad patrol for '+a.id)
      }
    }
    const exitSites=new Map()
    for(const e of m.exits||[]){
      const c=s.at(W.hex(m,...e.cell))
      if(!s.cells.includes(c)||!now.at(W.hex(m,...e.cell))||actors.has(c)||
          (exitSites.has(c)&&!samePanel(exitSites.get(c),e)))fail('No clear exit at '+e.id)
      exitSites.set(c,e)
      const link=landing(root,e)
      if(!link)fail('Missing destination for '+e.id)
      else if(e.target&&!e.oneWay&&(link.dest?.to!==m.id||link.dest?.target!==e.id))fail('Return link disagrees at '+e.id)
    }
    const rooms=new Set(),sites=new Set(),inside=new Set(s.cells.map(c=>W.address(m,c)))
    for(const e of s.roofs){
      const at=W.address(m,e.o)
      if(sites.has(at))issue('Overlapping roof '+e.o.id)
      sites.add(at)
      if(inside.has(at))rooms.add(e.group)
    }
    for(const id of new Set(s.roofs.map(e=>e.group)))if(!rooms.has(id))issue('No reachable room under '+id)
    for(const e of s.fittings)if(s.roofCells.get(W.address(m,e.o))!==e.group)
      issue('Fitting outside its roof on '+e.o.id)
    const portals=[]
    for(const e of s.groundObjects){
      const {o,p}=e
      if((o.container||o.action||o.door)&&!W.approach(s,destination(e)))issue('No approach to '+o.id)
      if(o.cutaway&&!rooms.has(e.group))note('No occupied roof for '+o.id)
      if(o.target&&!s.ids.has(o.target))fail('Missing local target for '+o.id)
      if(!p.opening||!e.solid)continue
      const a=s.cells.find(c=>Math.abs(c.x-e.anchor.x)<e.dx+100&&Math.abs(c.y-e.anchor.y)<Math.abs(e.dy)+84&&
        c.near.some(n=>crossesOpening(e,c,n)))
      if(!a)(o.door?issue:note)('No crossing through '+o.id)
      else portals.push(o.id)
    }
    // The intersection of traversable cells is the strictest state.
    // Alternate ground may only add to an existing solid.
    if(m.variations?.some(r=>r.extend)){
      const all=Object.fromEntries(m.variations.map(r=>[r.flag,true]))
      const alt=W.compile(W.arrivalMap(open,all),reg)
      const reachable=new Set(alt.cells)
      for(const a of m.actors||[]){
        if(!reachable.has(alt.at(a)))fail('Ground change blocks resident '+a.id)
        for(const uv of [...(a.patrol||[]),...(a.shifts||[]).filter(r=>r.cell).map(r=>r.cell)])
          if(!reachable.has(alt.at(W.hex(m,...uv))))fail('Ground change blocks shift for '+a.id)
      }
      for(const e of m.exits||[])if(!reachable.has(alt.at(W.hex(m,...e.cell))))fail('Ground change blocks exit '+e.id)
      for(const e of alt.groundObjects){
        const {o}=e
        if((o.container||o.action||o.door)&&!W.approach(alt,destination(e)))fail('Ground change blocks '+o.id)
      }
      if(alt.islands.length>s.islands.length)fail('Ground change cuts a route')
    }
    maps.push({id:m.id,objects:m.objects.length,terrain:Object.keys(m.terrain).length,residents:actors.size,
      merchants:(m.actors||[]).filter(a=>a.shop).length,containers:m.objects.filter(o=>o.container).length,
      reachable:now.cells.length,unlocked:s.cells.length,portals,rooms:[...rooms],exits:(m.exits||[]).length,assets:manifest(m,reg).pieces.length})
  }
  const queue=[page(root)],visit=new Set()
  if(root.routes){
    if(root.edition===5&&page(root,'processing-apron'))queue.push(page(root,'processing-apron'))
    // Road stops are reachable through confirmed journeys. Only a real
    // site or an authored encounter can act as another graph root.
    const seen=new Set(['city'])
    for(const [id,s] of Object.entries(root.routes.sites))if(s.map&&s.find)seen.add(id)
    for(const from of seen){
      const site=root.routes.sites[from]
      if(site.map)queue.push(page(root,site.map))
      for(const l of root.routes.links)if(l.a===from||l.b===from){
        const to=l.a===from?l.b:l.a
        if(root.routes.sites[to].map)seen.add(to)
      }
    }
    for(const c of root.encounters||[])queue.push(page(root,c.map))
  }
  for(let i=0;i<queue.length;i++){
    const m=queue[i];if(visit.has(m.id))continue
    visit.add(m.id)
    for(const e of m.exits||[]){
      const row=landing(root,e);if(!row)continue
      const scene=scenes.get(row.map.id),dest=scene.at(row.point)
      if(!dest||!scene.cells.includes(dest)||W.blocker(scene.solids,row.point)||row.map.actors?.some(a=>scene.at(a)===dest))
        errors.push(m.id+' · blocked arrival from '+e.id)
      else if(!reached.has(row.map.id)){reached.add(row.map.id);queue.push(row.map)}
    }
  }
  for(const m of maps)if(!visit.has(m.id))errors.push('Disconnected map '+m.id)
  return {id:root.id,maps,errors,warnings}
}
