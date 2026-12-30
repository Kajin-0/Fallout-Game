import {nativeView} from './native-geometry.mjs'
import {exception} from './frame-fit.mjs'
// Editor operations are independent of the DOM. Only the result of a gesture
// reaches map history, even for a brush stroke, a linked move or a room copy.
import * as W from './world.mjs'
import {course} from './survey/drafts.mjs'
import {remap} from './references.mjs'

const at=(a,b)=>a.x===b.x && a.y===b.y
const origin=(o,delta)=>({x:o.x+delta.x,y:o.y+delta.y})
const delta=(a,b)=>({x:a.x-b.x,y:a.y-b.y})
const whole=p=>({x:Math.round(p.x),y:Math.round(p.y)})
const joint=(map,p)=>W.project(map,...W.unproject(map,p).map(Math.round))
const within=(map,p)=>p.x>=0 && p.x<=map.width && p.y>=0 && p.y<=map.height

// Split loose furniture by its real floor anchor. On-roof tanks, signs and
// awnings belong to the exterior. This remains a view of the same project.
export function contents(scene,e){
  if(e.p.layer!=='props')return e.p.layer
  return !e.o.onRoof&&scene.roofCells.has(W.address(scene.map,e.anchor))?'interior':'exterior'
}
export const barred=(scene,e,layers)=>layers.has(e.p.layer)||layers.has(contents(scene,e))
export function layerView(scene,hidden){
  if(!hidden.size)return scene
  const visible=e=>!barred(scene,e,hidden)
  return {...scene,hidden,
    map:hidden.has('terrain')?{...scene.map,terrain:{}}:scene.map,
    roofs:hidden.has('roof')?[]:scene.roofs,
    groundObjects:scene.groundObjects.filter(visible),
    fittings:scene.fittings.filter(visible),
    view:(...args)=>[...scene.view(...args)].filter(visible),
    pickIndex:(...args)=>[...scene.pickIndex(...args)].filter(visible)}
}
export function lockedChange(before,after,reg,locks) {
  if (!locks.size) return false
  if (locks.has('terrain') && JSON.stringify(before.terrain)!==JSON.stringify(after.terrain)) return true
  const fixed=doc=>{
    if(doc.objects.length&&(locks.has('interior')||locks.has('exterior'))){
      const roofCells=new Map(doc.objects.filter(o=>reg.get(o.proto).layer==='roof').map(o=>[W.address(doc,o),o.group]))
      return doc.objects.filter(o=>barred({roofCells,map:doc},{o,p:reg.get(o.proto),anchor:o},locks))
    }
    return doc.objects.filter(o=>locks.has(reg.get(o.proto).layer))
  }
  return JSON.stringify(fixed(before))!==JSON.stringify(fixed(after))
}

export function nextName(objects,key,prefix) {
  const existing=new Set(objects.map(o=>o[key]))
  let i=1
  while (existing.has(prefix+i)) i++
  return prefix+i
}

export function place(scene,p,mouse,free,zoom,ignore=[]) {
  if (p.survey || p.layer!=='walls' || free) return W.snap(scene.map,p,mouse,free)
  // Fractional spans end between lattice points. Prefer a nearby real joint.
  let dist=14/Math.max(.6,zoom), best
  for (const e of scene.groundObjects) {
    if (!e.dx || ignore.includes(e.o.id)) continue
    for (const point of [e.o, origin(e.o,{x:e.dx,y:e.dy})]) {
      const d=Math.hypot(point.x-mouse.x,point.y-mouse.y)
      if (d<dist) { dist=d; best={x:point.x,y:point.y} }
    }
  }
  return best || joint(scene.map,mouse)
}

export function move(scene,entries,leader,target,free,zoom) {
  const ids=entries.map(e=>e.o.id)
  const diff=delta(target,leader.o)
  let d
  if (entries.some(e=>e.p.layer==='roof')) {
    // Even if the grabbed object is a chair, keep the roof on its lattice.
    const base=scene.map.origin
    const [u,v]=W.unproject(scene.map,{x:base[0]+diff.x,y:base[1]+diff.y})
    const [a,b]=W.axes(scene.map)
    d={x:Math.round(u)*a[0]+Math.round(v)*b[0],y:Math.round(u)*a[1]+Math.round(v)*b[1]}
  } else if (free) d=whole(diff)
  else d=delta(place(scene,leader.p,target,false,zoom,ids),leader.o)
  return entries.map(({o})=>({...o,...origin(o,d)}))
}

// Keep the optical basis through inspector edits and re-pinning. Never
// promote a legacy installed socket into a free-standing world object.
export function keepFrame(o,entry){
  if(entry.p?.calibration&&!exception(entry.p,entry.o))o.scaleFromFrame=true
  if(entry.source||entry.loose&&!entry.p?.calibration)o.worldFrame=true
}

export function recenter(entry,mouse) {
  const {rect:r,o}=entry
  const p=whole(mouse)
  const pivot=[(p.x-r.x)/r.w,(p.y-r.y)/r.h]
  if (pivot.some(v=>v<0 || v>1)) throw Error('Pick a foot point within the image.')
  if(o.onRoof)p.y+=entry.rise??W.ROOF
  const pin={...o,...p,offset:[0,0],pivot}
  keepFrame(pin,entry)
  return pin
}

export function duplicate(map,reg,source,mouse) {
  source=structuredClone(source)
  const first=source[0], p=reg.get(first.proto)
  const offset=source.some(o=>reg.get(o.proto).layer!=='props')
    ? W.axes(map)[p.axis==='v'?1:0] : [W.HEX.dx,0]
  // Duplicate a whole wing beside itself instead of overlapping its first row.
  const roofs=source.filter(o=>reg.get(o.proto).layer==='roof')
  let spacing=1
  if (roofs.length) {
    const axis=p.axis==='v'?1:0
    const columns=roofs.map(o=>W.unproject(map,o)[axis])
    spacing=Math.ceil(Math.max(...columns)-Math.min(...columns))+1
  }
  const target=mouse && within(map,mouse)?mouse:null
  const entries=source.map(o=>({o,p:reg.get(o.proto)}))
  const shifted=target && move({map,groundObjects:[]},entries,entries[0],target,false,1)
  const useOffset=!shifted || at(first,shifted[0])
  const pasted=useOffset ? source.map(o=>({...o,x:o.x+offset[0]*spacing,y:o.y+offset[1]*spacing})) : shifted
  const links=new Map(), rooms=new Map(),index=new Map(),copies=new Map()
  const used=new Set(map.objects.map(o=>o.prefab?.instance).filter(Boolean))
  // Copying a complete roof makes a new cutaway room. A lone wall stays in its room.
  for (const o of pasted) if (reg.get(o.proto).layer==='roof') rooms.set(o.group||'bay',null)
  for (const o of pasted) {
    const prior=o.id
    Object.assign(o,W.instance(map,o.proto,o))
    index.set(prior,o.id)
    if(o.prefab){
      const source=o.prefab.instance
      if(!copies.has(source)){
        let n=1
        while(used.has('copy-'+n))n++
        const name='copy-'+n
        used.add(name);copies.set(source,name)
      }
      o.prefab.instance=copies.get(source)
    }
    if(o.foundation)o.foundation.under=map.terrain[W.address(map,o)]
    if (o.bundle) {
      if (!links.has(o.bundle)) links.set(o.bundle,nextName(map.objects,'bundle','set-'))
      o.bundle=links.get(o.bundle)
    }
    const old=o.group||'bay'
    if (rooms.has(old) && (o.group || reg.get(o.proto).layer!=='props')) {
      if (!rooms.get(old)) rooms.set(old,nextName(map.objects,'group','room-'))
      o.group=rooms.get(old)
    }
    map.objects.push(o)
  }
  for(const o of pasted)remap(o,index)
  return pasted.map(o=>o.id)
}

// Fractional grid traversal fills skipped cells on fast pointer events.
export function sweep(map,a,b,width,z=0) {
  const [u,v]=W.unproject(map,a,z), [x,y]=W.unproject(map,b,z)
  const size=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))*3) || 1
  const points=new Map(), r=(width-1)/2
  for (let i=0;i<=size;i++) {
    const col=Math.floor(u+(x-u)*i/size+1e-9), row=Math.floor(v+(y-v)*i/size+1e-9)
    for (let j=col-r;j<=col+r;j++) for (let k=row-r;k<=row+r;k++) {
      const key=j+','+k
      if (key in map.terrain) points.set(key,W.project(map,j,k))
    }
  }
  return points
}

export function wallRun(scene,p,start,end,free,zoom) {
  const a=place(scene,p,start,free,zoom)
  if(p.survey)return course(a,p,scene.reg,delta(end,start),point=>within(scene.map,point))
  const v=W.axes(scene.map)[p.axis==='u'?0:1]
  const step={x:v[0]*p.span,y:v[1]*p.span}
  const d=delta(end,start)
  const projection=(d.x*step.x+d.y*step.y)/(step.x**2+step.y**2)
  const count=Math.min(96,Math.floor(Math.abs(projection)+.18))
  const result=[]
  for (let i=0;i<=count;i++) {
    const n=i*Math.sign(projection)
    const point={x:a.x+n*step.x,y:a.y+n*step.y}
    if (within(scene.map,point)) result.push(point)
  }
  return result
}

// Only new, standalone subjects receive a native print. Preserve custom
// installations, imported scale controls and every existing draft.
export function printDefaults(p) {
  return p?.layer==='props'&&nativeView(p)?.loose?{designPrint:true}:{}
}

export function stamps(map,reg,brush,points,defaults) {
  const ids=[]
  for (const point of points) {
    const piece=point.proto&&brush.survey?reg.get(point.proto):brush
    const prior=map.objects.find(o=>at(o,point) &&
      (o.proto===piece.id || brush.layer==='roof' && reg.get(o.proto).layer==='roof'))
    if (prior) {
      if (brush.layer==='roof') {
        prior.proto=brush.id
        if (defaults.group) prior.group=defaults.group
      }
      ids.push(prior.id)
      continue
    }
    const obj={...W.instance(map,piece.id,point),...printDefaults(piece),...defaults}
    if(piece.survey&&piece.opening)obj.door={open:false}
    map.objects.push(obj)
    ids.push(obj.id)
  }
  return ids
}

export function roofOverlap(map,reg) {
  const used=new Set()
  for (const o of map.objects) if (reg.get(o.proto).layer==='roof') {
    const key=o.x+','+o.y
    if (used.has(key)) return true
    used.add(key)
  }
  return false
}

// Build once per edit. Paths use the very same edges as Servants.
export function survey(scene) {
  const {prev:back,cost}=W.paths(scene.start), warnings=[]
  if (!scene.start) warnings.push('Start is blocked')
  const shut=scene.groundObjects.some(e=>e.o.door&&!e.o.door.open)
  if (scene.islands.length) warnings.push(scene.islands.length+(shut?' hexes outside reach with doors shut':' detached hexes'))
  if (roofOverlap(scene.map,scene.reg)) warnings.push('Overlapping roof tiles')
  const roofGroups=new Set(scene.roofs.map(e=>e.group))
  for (const e of scene.groundObjects) {
    if (e.o.container && !shut && !W.approach(scene,e.o)) warnings.push('No approach to '+e.o.id)
    if (e.o.cutaway && !roofGroups.has(e.group)) warnings.push('No roof for '+e.o.id)
  }
  return {warnings,back,cost}
}

export function trace(scene,back,mouse) {
  const cell=W.hexAt(scene.map,mouse)
  const to=scene.cells.find(c=>at(c,cell))
  const route=to&&back.has(to)?[scene.start,...W.route(scene.start,to)]:[]
  const obstacle=scene.start && W.blocker(scene.sight,scene.start,cell)
  return {cell,route,obstacle,cost:route.length?route.length-1:Infinity,
    shot:scene.start && scene.trace(scene.start,cell),cover:scene.start&&scene.trace(scene.start,cell,'cover')?.opacity||0}
}
