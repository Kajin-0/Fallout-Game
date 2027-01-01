// Detached authoring only. A preview owns a candidate map, never the live
// document. Local operations inherit the same planner and assembly checks as
// whole landscapes. Save the ordinary map, not the plan or spatial indexes.
import * as W from '../world.mjs'
import {ensure} from '../project.mjs'
import {groups} from './library.mjs'
import {random} from './shapes.mjs'
import {plan,detached,key} from './plan.mjs'
import {profiles,populate,bake,owned,footprint,checkGraph} from './compose.mjs'
import {soil} from './soil.mjs'
import {selection,paint,distance} from './strokes.mjs'

export const tools=['terrain','cluster','fill','path','transition','region']
const count=(stats,why)=>stats.skipped[why]=(stats.skipped[why]||0)+1
const groupKeys=(map,g)=>new Set(g.objects.flatMap(o=>footprint(map,o)))
export const profileOf=m=>m.landscape?.profile||m.id.replace(/^plain-/,'')
function ledger(map,profile,seed){
  map.landscapeInput??={}
  map.landscape??={version:1,soilEdges:1,profile,seed,under:{},prints:{...map.terrain},lock:[],groups:[]}
  ensure(map.landscape.version===1,'Unknown landscape version.')
  return map.landscape
}
function deny(map,p,keys){
  for(const o of map.objects)for(const k of footprint(map,o))keys.add(k)
  for(const [k,t] of p.tiles)if(t.cells.some(c=>c.protected||c.type!=='play')||
    t.zone==='clear'||t.zone==='inside'||t.zone==='back')keys.add(k)
}
// Only pristine owned groups qualify. Freeze every part when any contact,
// including a multi-hex neighbor, straddles the selection. Erased members
// keep their old support reserved for subsequent strokes.
function trim(map,reg,old,opts,mask,stats,retire){
  const {clean,lock}=owned(map,old,opts)
  const frozen=new Set([...lock,...opts.brushLocks||[]])
  for(const k of Object.keys(opts.zones||{}))if(opts.zones[k]==='keep')frozen.add(k)
  const candidates=new Set(),ids=new Set()
  for(const g of old.groups){
    const keys=groupKeys(map,g),hit=[...keys].filter(k=>mask.has(k)).length
    if(!clean(g)||hit&&hit<keys.size||[...keys].some(k=>frozen.has(k))){
      for(const k of keys)frozen.add(k)
      if(hit)stats.retained++
    }else if(hit&&retire){
      candidates.add(g)
      for(const o of g.objects)ids.add(o.id)
    }
  }
  if(retire){
    const stripped={...map,objects:map.objects.filter(o=>!ids.has(o.id))}
    const available=plan(stripped,reg,opts)
    deny(stripped,available,frozen)
    const drop=new Set()
    old.groups=old.groups.filter(g=>{
      if(!candidates.has(g))return true
      const keys=groupKeys(map,g)
      if([...keys].some(k=>frozen.has(k))){
        for(const k of keys)frozen.add(k)
        stats.retained++
        return true
      }
      for(const o of g.objects)drop.add(o.id)
      stats.removed++
      return false
    })
    map.objects=map.objects.filter(o=>!drop.has(o.id))
    for(const [k,v] of Object.entries(old.under)){
      if(!mask.has(k)||frozen.has(k)||map.terrain[k]!==old.prints[k])continue
      if(opts.paint&&!available.tiles.get(k)?.paint)continue
      map.terrain[k]=old.prints[k]=v
      delete old.under[k]
    }
  }
  return frozen
}

function limit(p,mask,frozen,stats,cluster){
  for(const c of p.cells.values()){
    if(!mask.has(c.addr)||frozen.has(c.addr))c.core=c.legal=false
  }
  for(const [k,t] of p.tiles){
    t.excluded=!mask.has(k)||frozen.has(k)
    t.legal=t.cells.some(c=>c.legal)
    t.paint=t.paint&&t.zone!=='clear'&&mask.has(k)&&!frozen.has(k)&&t.cells.every(c=>!c.protected&&c.type==='play')
    if(!mask.has(k))continue
    const cause=frozen.has(k)?'reserved':(cluster?!t.legal:!t.paint)?t.cells.some(c=>c.protected)?'clearance':'support':null
    if(cause)count(stats,cause)
  }
}
export function preview(input,reg,make,recipe){
  ensure(detached(input),'Choose a detached outdoor floor.')
  const profile=profileOf(input)
  const cfg={profile:Object.hasOwn(profiles,profile)?profile:'road',seed:24,size:3,
    density:50,material:'rough',group:'grass-tongue',...recipe}
  const {tool,action,points,seed,size,density,group}=cfg
  random(seed)
  ensure(tools.includes(tool)&&Object.hasOwn(profiles,cfg.profile),'Unknown tool or landscape.')
  ensure(['rough','packed','mixed'].includes(cfg.material)&&!(tool==='transition'&&cfg.material==='mixed'),'Choose a compatible soil.')
  ensure(Number.isInteger(density)&&density>0&&density<=100,'Density must be 1–100.')
  const mask=selection(input,cfg)
  ensure(mask.size,'Selection misses the floor.')
  const map=structuredClone(input)
  const stats={skipped:{},veto:{},passes:[],retained:0,removed:0,groups:0,parts:0,tiles:0}
  const region=tool==='region'
  if(region)ensure(['lock','unlock','clear','regenerate'].includes(action),'Choose a region action.')
  const opts=map.landscapeInput??={}
  if(region&&(action==='lock'||action==='unlock')){
    const locks=new Set(opts.brushLocks)
    const changed=new Set()
    for(const k of mask)if(locks.has(k)!==(action==='lock')){
      if(action==='lock')locks.add(k)
      else locks.delete(k)
      changed.add(k)
    }
    if(locks.size)opts.brushLocks=[...locks].sort()
    else delete opts.brushLocks
    stats.locks=changed.size
    return {map:changed.size?map:input,mask,changed,stats,ok:!!changed.size}
  }
  const old=ledger(map,cfg.profile,seed)
  const frozen=trim(map,reg,old,opts,mask,stats,region)
  const p=plan(map,reg,{...opts,paint:opts.paint||[...mask]})
  limit(p,mask,frozen,stats,tool==='cluster')
  const before={...map.terrain}
  let added=[]
  if(tool==='cluster'||region&&action==='regenerate'){
    let config=profiles[cfg.profile],brush
    if(tool==='cluster'){
      ensure(groups.some(g=>g.id===group),'Unknown group.')
      config={passes:[['brush',1,group]]}
      const area=[...p.cells.values()].filter(c=>c.legal).length
      brush={budget:Math.max(2,Math.round(area*density/500)),weight:t=>
        1/(1+distance(points,t.u,t.v).d/size)**3}
    }else soil(map,reg,p,config,seed,old.context==='exposure-v1')
    const items=populate(map,reg,p,make,config,seed,stats,brush,region&&old.context==='exposure-v1')
    added=bake(map,reg,p,items,opts,stats)
    old.groups.push(...structuredClone(added))
  }else if(!region)paint(map,reg,p,cfg)
  const changed=new Set()
  for(const k of mask){
    if(map.terrain[k]!==before[k]){
      old.under[k]??=before[k]
      old.prints[k]=map.terrain[k]
      if(old.under[k]===map.terrain[k])delete old.under[k]
    }
    if(map.terrain[k]!==input.terrain[k])changed.add(k)
  }
  stats.tiles=changed.size
  stats.groups=added.length
  for(const g of added)for(const o of g.objects){
    stats.parts++
    for(const k of footprint(map,o)){
      ensure(mask.has(k)&&!frozen.has(k),'Outside the selected region.')
      changed.add(k)
    }
  }
  if(stats.removed){
    const kept=new Set(map.objects.map(o=>o.id))
    for(const o of input.objects)if(!kept.has(o.id))changed.add(W.address(map,o))
  }
  W.validate(map,reg)
  const scene=W.compilePlay(map,reg)
  checkGraph(p,scene,opts)
  if(region)checkGraph(plan(input,reg,opts),scene,opts)
  const ok=(stats.removed+stats.groups+stats.tiles)>0&&JSON.stringify(input)!==JSON.stringify(map)
  return {map:ok?map:input,scene,mask,changed,stats,ok}
}

// Count actual brush and landscape contacts in a two-hex neighborhood.
// The overlay never changes the collision layer or the density budget.
export function density(map){
  const cells=new Map()
  for(const o of map.objects){
    if(!o.prefab?.source?.startsWith('env-'))continue
    const at=W.hexAt(map,o),ring=new Map([[key(at),at]])
    for(let i=0;i<2;i++)for(const c of [...ring.values()])for(const x of W.neighbors(map,c))ring.set(key(x),x)
    for(const [k,c] of ring)if(map.terrain[W.address(map,c)]){
      const a=cells.get(k)||{x:c.x,y:c.y,count:0}
      a.count++;cells.set(k,a)
    }
  }
  return cells
}
