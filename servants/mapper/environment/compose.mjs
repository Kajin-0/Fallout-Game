// P19–P20. Rank potential supports in a spatial field, then materialize
// complete assemblies. No map coordinates or player callbacks in these rules.
import * as W from '../world.mjs'
import {ensure} from '../project.mjs'
import {sceneryBatch} from '../construction.mjs'
import {groups,prepare} from './library.mjs'
import {accepts,context,connected} from './edit.mjs'
import {plan,detached,key,pair} from './plan.mjs'
import {soil,noise} from './soil.mjs'
import {habitat,exposure,tufts,rows,fold,glades} from './habitat.mjs'
import {random} from './shapes.mjs'

// Contact intensities per 100 relevant hexes. Separate constructed work
// areas from natural growth. Never use the whole map as the denominator.
export const profiles={
  road:{cut:.581,passes:[
    ['house',2,'cull-pile crate-apron'],
    ['shoulder',.4,'paper-corner']]},
  wood:{cut:.547,passes:[
    ['belt',1.32,'back-belt'],
    ['grove',9.7,'forest-gap snag-line forest-gap nurse-rock forest-gap'],
    ['toe',2,'brush-island grass-islets seed-pair']]},
  rock:{cut:.429,passes:[
    ['ridge',6,'split-ledge outcrop talus-tail stone-halo stone-verge'],
    ['toe',3,'scree-run pebble-fan fines thorn-wedge cactus-toe']]},
  yard:{cut:.534,passes:[
    ['house',2,'cull-pile crate-apron barrel-strip'],
    ['shoulder',.5,'paper-corner']]},
  bank:{cut:.596,passes:[]}
}
const open='seed-pair grass-tongue grass-islets'
const ids=new Set([...open.split(' '),'wind-row','corn-furrow','cabbages','beach-line','dune-lip',...Object.values(profiles).flatMap(f=>f.passes.flatMap(p=>p[2].split(' ')))])
export const sources=[...new Set(groups.filter(g=>ids.has(g.id)).map(g=>g.site))]
export function compiler(reg,maps){
  const cache=new Map()
  return (id,seed)=>{
    if(!cache.has(id)){
      const d=groups.find(g=>g.id===id)
      ensure(d&&maps[d.site],'Missing original source for '+id)
      cache.set(id,prepare(reg,id,maps[d.site]))
    }
    return cache.get(id).generate(seed)
  }
}
const steps=(a,b)=>Math.hypot((a.x-b.x)/84,(a.y-b.y)*Math.sqrt(.75)/32)
const square=p=>p.u+','+p.v
function weight(type,t){
  const {mass,density,building,road,route,a,zone}=t
  if(!t.legal||!t.cells.length)return 0
  const e=Math.min(...t.cells.map(c=>c.edge))
  // Street surveys have a reserved inner yard. Keep the low rubbly
  // fringe on the distant, exposed shoulders of the relief, fading to
  // bare dirt at the playable boundary. Never concentrate it on a gate.
  if(type==='fringe'){
    if(e<4||zone==='sparse'||building<14||road<9||route<14)return 0
    return density*Math.min(1,(e-3)/10)*Math.min(1,(route-13)/8)
  }
  if(type==='belt')return e>=1&&e<=4?1:0
  if(type==='shore')return /^shore0[1-7]$/.test(a)?1:0
  if(e<1)return 0
  if(type==='house')return building<=9&&building>=2?(.06+density)/(1+Math.abs(building-5)):0
  if(type==='wear')return building<12&&route<7?.1+mass:0
  if(type==='shoulder')return road<=4?.15+density:0
  if(zone==='sparse')return type==='open'?.004:0
  if(type==='grove')return route>2?density+.002:0
  if(type==='ridge')return route>2?density*(t.mask===15?1.8:1):0
  return .006+density
}
const salt=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt())|0,0)
function attempt(map,reg,p,t,stamp,used,guards,type){
  const at=W.project(map,t.u,t.v),parts=stamp.objects.map(o=>({...o,x:o.x+at.x,y:o.y+at.y}))
  const d=stamp.environment
  if(!context(map,reg,d,parts))return 'backing'
  const mark=[]
  for(const o of parts){
    const c=W.hexAt(map,o),h=p.cells.get(key(c))
    if(c.x!==o.x||c.y!==o.y||!h?.legal||h.edge<1&&type!=='belt'&&type!=='shore'&&type!=='field')return 'reserved'
    if(!accepts(map,reg,o,d))return 'floor'
    for(const k of [h.k,...o.multiHex?h.adj:[]]){
      if(!p.cells.get(k)?.legal||used.has(k)||mark.includes(k))return 'occupied'
      mark.push(k)
    }
    const box=W.describePlacement(o,reg,map).rect
    if(box.h>110&&guards.some(a=>o.y>a.y&&box.x<a.x+24&&box.x+box.w>a.x-24&&
       box.y<a.y&&box.y+box.h>a.y-158))return 'view'
  }
  return {mark,at,parts}
}
// Thin and displace only independent wilderness contacts on the working
// copy. Keep authored groups, architectural joins, row axes and banks intact.
function adapt(stamp,type,roll){
  if(type==='belt'){
    const rear=Math.min(...stamp.objects.map(o=>o.y))
    stamp.objects=stamp.objects.filter(o=>o===stamp.objects[0]||o===stamp.objects[1]||(o.y===rear?roll(7)!==0:roll(3)!==0))
    return
  }
  if(type!=='grove'&&type!=='ridge'&&type!=='toe')return
  if(type==='grove')stamp.objects=stamp.objects.filter((o,i)=>
    !/^roks/.test(stamp.evidence[i].art)||roll(4)===0)
  const deltas=[[84,0],[42,32],[-42,32],[-84,0],[-42,-32],[42,-32]]
  for(const o of stamp.objects){
    if(roll(5)>=(type==='grove'?3:1))continue
    const [dx,dy]=deltas[roll(6)]
    const x=o.x+dx,y=o.y+dy
    if(!stamp.objects.some(t=>t.x===x&&t.y===y)){o.x=x;o.y=y}
  }
}
// Detached street service. Restrict the working apron to compatible
// groups without changing the ordinary ENV01 distribution.
const yards={stores:'crate-apron barrel-strip',trade:'crate-apron',repair:'barrel-strip',
  home:'cull-pile',salvage:'cull-pile paper-corner'}
export function populate(map,reg,p,make,profile,seed,stats,brush,adaptive=false,service){
  const guards=[...p.cells.values()].filter(c=>c.route===0||c.works===0||c.rays===0||c.reserved===0)
  const used=new Set(),origins=[],stamps=[],footprints=new Set()
  const refuse=k=>stats.veto[k]=(stats.veto[k]||0)+1
  const area=[...p.cells.values()].filter(c=>c.core).length
  stats.area=area
  const land=brush?null:habitat(p)
  if(land)stats.supports=land
  const climate=land&&adaptive?exposure(land):null
  if(climate)stats.exposure=climate
  if(land&&profile===profiles.wood){
    for(const k of glades(p,land,seed))used.add(k)
    stats.glade=used.size
  }
  if(land?.plants){
    // About one crop per cultivated square, capped at two thirds of the free
    // contacts so a narrow protected corner is never forced to carry a bed.
    // Leave additional breathing room where most of the bed is usable.
    const reserve=Math.max(0,land.plants-land.bed/2)/20
    const budget=Math.round(Math.min(land.bed/4-reserve,land.plants*2/3))
    const strips=rows(p,seed,land.plants>land.bed/2)
    const row={type:'field',budget,candidates:strips.length,planned:0}
    stats.passes.push(row)
    for(const strip of strips){
      if(row.planned>=budget)break
      const first=strip.cells[0],t=p.tiles.get(first.addr)
      const at=W.project(map,t.u,t.v)
      const localSeed=Math.floor(noise(seed,first.col,first.row,88)*4294967296)
      let stamp,test
      // When tall plants would cover a protected face, try the low bed
      // at the same supports. The original visibility test still decides.
      for(const crop of ['corn-furrow','cabbages']){
        stamp=make(crop,localSeed)
        const stock=stamp.objects.filter((o,i)=>/^(corn|cab)/.test(stamp.evidence[i].art))
        stamp.objects=stock.slice(0,Math.min(strip.cells.length,budget-row.planned))
        for(const [i,o] of stamp.objects.entries()){
          o.x=strip.cells[i].x-at.x
          o.y=strip.cells[i].y-at.y
        }
        test=attempt(map,reg,p,t,stamp,used,guards,'field')
        if(test!=='view')break
      }
      if(typeof test==='string'){refuse(test);continue}
      for(const k of test.mark)used.add(k)
      stamps.push({t,stamp,at,type:'field',id:'ls-'+seed.toString(36)+'-row-'+first.col+'-'+first.row})
      row.planned+=stamp.objects.length
    }
  }
  // Keep existing beach wreckage as a landmark. Only consider an
  // additional strand assembly on an otherwise vacant wash line.
  const bareShore=profile===profiles.bank&&!map.objects.some(o=>/^shorjnk/.test(reg.get(o.proto)?.tags?.[2]))
  const passes=brush?profile.passes:[...profile.passes,...bareShore?[['shore',.4,'beach-line dune-lip']]:[],['open',0,open]]
  if(!brush&&map.roadGrids===1&&(profile===profiles.road||profile===profiles.yard)){
    const scrub='thorn-wedge brush-island cactus-toe stone-halo'
    passes.push(['fringe',1.75,profile===profiles.yard?scrub+' brush-island grass-islets':scrub+' stone-verge talus-tail'])
  }
  if(service)ensure(Object.hasOwn(yards,service),'Unknown street service')
  for(const [type,rate,choices] of passes){
    const yard=service&&type==='house'
    const keys=(yard?yards[service]:choices).split(' '),candidates=[],seen=new Map()
    const id=salt(type)
    const face=yard&&(map.objects.find(o=>o.id==='unit-service')||map.objects.find(o=>o.id==='unit-entry'))
    for(const t of p.tiles.values()){
      // The low fringe favours gaps between crowns. Avoid concentrating
      // all undergrowth at the same high-mass anchors as the canopy.
      const fringe=type==='toe'&&stats.glade&&t.zone==='auto'
      const w=brush?t.legal?brush.weight(t,type):0:weight(type,t)*(fringe?(1-t.mass)**2:1)
      if(!w)continue
      const access=face?1/(1+(steps(W.project(map,t.u,t.v),face)/8)**3):1
      candidates.push({t,rank:-Math.log(1-noise(seed,t.u,t.v,id))/(w*access)})
    }
    candidates.sort((a,b)=>a.rank-b.rank||a.t.u-b.t.u||a.t.v-b.t.v)
    const scope=brush?area:type==='house'?land.front:type==='shoulder'?land.verge:
      type==='fringe'||type==='ridge'||type==='toe'&&profile===profiles.rock?land.deep:land.play
    // Utility and shoreline assemblies already contain accent plants.
    const accents=type==='open'?stamps.filter(a=>['house','shore','shoulder'].includes(a.type))
      .flatMap(a=>a.stamp.objects).filter(o=>/^weed(0[1-4]|2[456])$/.test(reg.get(o.proto)?.tags?.[2])).length:0
    const budget=brush?.limit?.(type,rate,area)??brush?.budget??(type==='open'?Math.max(0,(climate?.count??tufts(land))-accents):Math.round(scope*rate/100))
    const row={type,budget,candidates:candidates.length,planned:0}
    stats.passes.push(row)
    const order=candidates.slice()
    for(const candidate of order){
      const {t}=candidate
      if(row.planned>=budget||budget<2&&type!=='open'||type==='house'&&seen.size===keys.length||type==='shoulder'&&seen.size)break
      const roll=random(Math.floor(noise(seed,t.u,t.v,id+9)*4294967296))
      const center=W.project(map,t.u,t.v)
      const nearest=origins.reduce((a,b)=>Math.min(a,steps(center,b)),Infinity)
      const remaining=budget-row.planned
      const groveGap=brush?2.2:2.65+1.2*(1-t.mass)
      const gap=type==='fringe'?5.5:type==='belt'?11:type==='shore'?10:type==='open'?(climate?.broken>.25?3:5):type==='grove'?groveGap:type==='toe'&&stats.glade?2.3:3.2
      // A short tail belongs just beyond the broken dry line. Leave
      // the wider expanse clear instead of starting a distant singleton.
      const tail=type==='open'&&!brush&&remaining===1&&seen.has('wind-row')
      if(tail?nearest<3||nearest>5:nearest<gap){refuse('gap');continue}
      // Give isolated stands first refusal before packing another fork
      // against an existing thicket. Keep viable sites as fallbacks.
      if(type==='grove'&&stats.glade&&!candidate.deferred){
        let crowd=0
        for(const b of origins)if(steps(center,b)<=7)crowd++
        if(crowd>=3){order.push({t,deferred:true});continue}
      }
      if(type==='toe'&&nearest>7&&origins.length&&roll(6)){refuse('remote');continue}
      const wild=!brush&&type==='open'
      const remnant=wild&&climate?.broken>.25
      const narrow=wild&&(remnant||land.verge>land.earth/2)
      const sweep=wild&&remaining>=6&&land.deep>land.earth/3&&
        land.front+land.verge+land.beach+land.bed<land.earth/4
      const gid=type==='open'&&(remaining<=2||narrow)?'seed-pair':sweep?'wind-row':keys[roll(keys.length)]
      const s=roll(65536)*65536+roll(65536)
      if(type==='house'&&seen.has(gid)&&[...seen.values()].some(n=>n<seen.get(gid))){refuse('diversity');continue}
      if((type==='house'||type==='shore')&&seen.has(gid)&&seen.size<keys.length&&roll(12)){refuse('diversity');continue}
      if((type==='house'||type==='shoulder')&&seen.has(gid))continue
      const stamp=make(gid,s)
      if(wild&&land.beach>land.earth/3&&gid==='grass-tongue'){
        // Keep the off-axis seed head even on a shortened tongue.
        // Salt dieback opens the space between it and the short line.
        const last=stamp.objects.at(-1),first=stamp.objects[0]
        last.x+=last.x-first.x
        last.y+=last.y-first.y
        stamp.objects=[...stamp.objects.slice(0,remaining-1),last]
      }
      if(type==='open')stamp.objects=stamp.objects.slice(0,remaining)
      if(remnant&&t.zone!=='grove')stamp.objects=stamp.objects.slice(0,1)
      if(sweep)fold(stamp.objects,stamp.environment.axes,roll)
      adapt(stamp,type,roll)
      if(stamp.objects.length>remaining+2&&(row.planned||type==='house'||type==='shoulder'))continue
      let test=attempt(map,reg,p,t,stamp,used,guards,type)
      if(type==='grove'&&typeof test==='string'){
        // A tree fork may narrow to one side. Never truncate architectural
        // or brush assemblies. Recheck every surviving contact together.
        stamp.objects=stamp.objects.filter(o=>typeof attempt(map,reg,p,t,{...stamp,objects:[o]},used,guards,type)!=='string')
        if(stamp.objects.length>=2)test=attempt(map,reg,p,t,stamp,used,guards,type)
      }
      if(typeof test==='string'){refuse(test);continue}
      const mask=gid+stamp.objects.map(o=>o.x+','+o.y).sort().join('/')
      if(footprints.has(mask)&&roll(5)){refuse('repeat');continue}
      const item={t,stamp,at:test.at,type,id:'ls-'+seed.toString(36)+'-'+t.u+'-'+t.v}
      for(const k of test.mark)used.add(k)
      footprints.add(mask)
      row.planned+=stamp.objects.length
      seen.set(gid,(seen.get(gid)||0)+1)
      origins.push(center)
      stamps.push(item)
    }
  }
  return stamps
}
export function checkGraph(p,scene,opts){
  connected(p.sc,scene,opts)
  for(const k of p.route)ensure(scene.byHex.has(k),'Route obstructed.')
  for(const path of p.paths){
    let prev
    for(const pt of path){
      const c=scene.byHex.get(String(pt))
      ensure(c&&(!prev||prev.near.includes(c)),'Route severed.')
      prev=c
    }
  }
  for(const [id,cell] of p.faces){
    const o=scene.ids.get(id).o
    const face=scene.byHex.get(String(cell))
    ensure(face&&W.approach(scene,o)&&!W.blocker(scene.layers.interact,face,o,id),'Lost a working side.')
  }
}
export function bake(map,reg,p,items,opts,stats){
  const kept=[]
  // Compile whole batches. If a narrow gap closed, bisect to isolate
  // only the bad composition. Never leave a partial group.
  function add(batch){
    if(!batch.length)return
    const next={...map,objects:map.objects.slice()}
    const fresh=[]
    const baked=sceneryBatch(next,reg,batch)
    for(const [i,r] of baked.entries()){
      const {stamp,type,t}=batch[i]
      for(const o of r.objects){
        o.prefab.seed=stamp.seed
        o.prefab.surface=stamp.environment.surface
      }
      fresh.push({id:r.instance,design:stamp.environment.id,seed:stamp.seed,type,
        tile:square(t),objects:r.objects})
    }
    try{checkGraph(p,W.compilePlay(next,reg),opts)}
    catch(e){
      if(e instanceof TypeError||e instanceof RangeError)throw e
      if(batch.length===1){
        stats.veto[e.message]=(stats.veto[e.message]||0)+1
        return
      }
      const mid=batch.length>>1
      add(batch.slice(0,mid));add(batch.slice(mid))
      return
    }
    kept.push(...fresh)
    map.objects=next.objects
  }
  add(items)
  return kept
}

// Retire only unchanged members of a previous bake. Retain the entire
// edited group, its footprint and erased contacts as author decisions.
export function owned(map,old,opts){
  const index=new Map(map.objects.map(o=>[o.id,o]))
  const lock=new Set([...old.lock,...opts.lock||[]])
  for(const [k,id] of Object.entries(old.prints))if(map.terrain[k]!==id)lock.add(k)
  const counts=new Map()
  for(const o of map.objects)if(o.bundle)counts.set(o.bundle,1+(counts.get(o.bundle)||0))
  const clean=group=>counts.get(group.id)===group.objects.length&&group.objects.every(o=>o.id.startsWith('ls-')&&o.bundle===group.id&&
    o.prefab?.source==='env-'+group.design&&JSON.stringify(o)===JSON.stringify(index.get(o.id))&&
    opts.zones?.[W.address(map,o)]!=='keep'&&!lock.has(W.address(map,o)))
  return {lock,clean}
}
function release(map,opts){
  const old=map.landscape
  if(!old)return
  ensure(old.version===1,'Unknown landscape draft.')
  const {lock,clean}=owned(map,old,opts),drop=new Set()
  const frozen=new Set(opts.brushLocks),kept=[]
  for(const group of old.groups){
    const parts=group.objects
    if(!clean(group)){
      for(const o of parts)for(const k of footprint(map,o))lock.add(k)
    }else if(parts.some(o=>footprint(map,o).some(k=>frozen.has(k)))){
      kept.push(group)
      for(const o of parts)for(const k of footprint(map,o))frozen.add(k)
    }else for(const o of parts)drop.add(o.id)
  }
  map.objects=map.objects.filter(o=>!drop.has(o.id))
  // A newly authored object or a dragged member may now stand on a
  // previously painted tile. Preserve the actual surface under it.
  const occupied=new Set(map.objects.map(o=>W.address(map,o)))
  for(const [k,id] of Object.entries(old.under))if(!occupied.has(k)&&!frozen.has(k)&&!lock.has(k)&&opts.zones?.[k]!=='keep'&&Object.hasOwn(map.terrain,k))map.terrain[k]=id
  opts.lock=[...lock]
  delete map.landscape
  return {kept,under:Object.fromEntries(Object.entries(old.under).filter(([k])=>frozen.has(k)&&!lock.has(k)))}
}
export function footprint(map,o){
  const at=W.hexAt(map,o)
  return [W.address(map,o),...o.multiHex?W.neighbors(map,at).map(c=>W.address(map,c)):[]]
}
export function compose(input,reg,make,recipe){
  ensure(detached(input),'Use a detached outdoor survey draft.')
  const {profile,seed}=recipe
  random(seed)
  ensure(Object.hasOwn(profiles,profile),'Unknown landscape.')
  const map=structuredClone(input),opts=structuredClone({...input.landscapeInput,...recipe.constraints})
  opts.lock??=[]
  const saved=release(map,opts)
  const p=plan(map,reg,opts),before={...map.terrain}
  const stats={passes:[],veto:{}}
  ensure(recipe.context==null||recipe.context==='exposure-v1','Unknown soil context')
  const adaptive=recipe.context==='exposure-v1'
  stats.masks=soil(map,reg,p,profiles[profile],seed,adaptive)
  const service=recipe.service??input.landscape?.service
  const items=populate(map,reg,p,make,profiles[profile],seed,stats,null,adaptive,service)
  const placed=bake(map,reg,p,items,opts,stats)
  const under=Object.fromEntries(Object.entries(before).filter(([k,a])=>map.terrain[k]!==a))
  stats.tiles=Object.keys(under).length
  stats.groups=placed.length
  stats.parts=placed.reduce((n,g)=>n+g.objects.length,0)
  map.landscapeInput=opts
  map.landscape={version:1,soilEdges:1,...adaptive?{context:recipe.context}:{},profile,seed,...service?{service}:{},lock:opts.lock||[],prints:{...map.terrain},under:{...saved?.under,...under},groups:[...saved?.kept||[],...structuredClone(placed)]}
  W.validate(map,reg)
  return {map,plan:p,stats}
}
