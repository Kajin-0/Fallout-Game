import {validateThrow} from './loc02/poles.mjs'
// Pure map contract shared by the desktop mapper, Servants playtest and Node.
// Coordinates are native floor pixels, independent of art resolution and camera.
import {structure,ceiling,raise,draftRise} from './shell.mjs'
import {nativeSeat} from './native-geometry.mjs'
import {physicalFrame,measured,installation} from './physical.mjs'
import {registered,exception} from './frame-fit.mjs'
import {A,B,ridge,kitX,kitY,markedPiece,lattice,populate} from './survey/grid.mjs'
import {landmarks} from './frontier/districts/landmarks.mjs'
import {validateFitting,workSide} from './survey/furniture.mjs'
import {checkObject, polygon, layers, blocker, contains, ray, paths, route, index} from './spatial.mjs'
export {blocker,contains,ray,paths,route}
export const KIT = 'turnout'
export const VERSION = 1
export const U = [96, -24], V = [64, 48]
export const ROOF = draftRise
export const heightOfRoof=ceiling
export const axes=map=>map.survey?[A,B]:[U,V]
export const HEX = {x: 75, dx: 84, dy: 32}
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const pair = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
const key = (u, v) => u + ',' + v
export const validId = s => s!=='constructor' && typeof s === 'string' && /^[a-z][a-z0-9-]{0,55}$/.test(s)
const require = (ok, reason) => { if (!ok) throw new Error(reason) }
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v)

export function project(map, u, v, elevation = 0) {
  if(elevation===ROOF)elevation=heightOfRoof(map)
  if(map.survey)return {x:map.origin[0]+A[0]*u+B[0]*v,y:map.origin[1]+A[1]*u+B[1]*v-(elevation===ROOF?ridge:elevation)}
  return {x: map.origin[0] + U[0]*u + V[0]*v, y: map.origin[1] + U[1]*u + V[1]*v - elevation}
}

export function unproject(map, p, elevation = 0) {
  const x = p.x - map.origin[0], y = p.y + (elevation===ROOF?heightOfRoof(map):elevation) - map.origin[1]
  if(map.survey)return [(64*x-84*y)/10752,(32*x+126*y)/10752]
  const det = U[0]*V[1] - U[1]*V[0]
  return [(V[1]*x - V[0]*y)/det, (U[0]*y - U[1]*x)/det]
}

// Half-open cells keep shared edges deterministic, including negative indices.
export function tileAt(map, p, elevation = 0) {
  return unproject(map, p, elevation).map(v => Math.floor(v + 1e-9))
}
export const address = (map, p, z) => key(...tileAt(map, p, z))
export function diamond(map, u, v, z = 0) {
  return [[0,0],[1,0],[1,1],[0,1]].map(([i,j]) => project(map,u+i,v+j,z))
}
export const screen = (cam, p) => ({x: p.x*cam.zoom + cam.x, y: p.y*cam.zoom + cam.y})
export const ground = (cam, p) => ({x: (p.x-cam.x)/cam.zoom, y: (p.y-cam.y)/cam.zoom})
export function zoomAt(cam, p, zoom) {
  const w = ground(cam, p)
  return {x: p.x - w.x*zoom, y: p.y - w.y*zoom, zoom}
}

export function hex(map, col, row) {
  return {x: HEX.x + (col + (row & 1)*.5)*HEX.dx, y: map.hexY + row*HEX.dy, col, row}
}

export function hexAt(map, p) {
  const row = Math.round((p.y-map.hexY)/HEX.dy)
  let best = null, score = Infinity
  for (let r = row-1; r <= row+1; r++) {
    const col = Math.round((p.x-HEX.x)/HEX.dx - (r & 1)*.5) || 0
    const c = hex(map,col,r)
    const d = ((p.x-c.x)/HEX.dx)**2 + .75*((p.y-c.y)/HEX.dy)**2
    if (d < score) { best = c; score = d }
  }
  return best
}

const citySurveys=new Set(['vctyctyd','vctydwtn','vctycocl','vctyvlt'])
// CE object.cc groups pairs of original columns and rows for roof
// occupancy. The east member's feet can lie on the next painted diamond.
// Undo convert.pin at the nearest hex, without moving any art or actors.
export function roomAddress(map,p,altitude=0){
  if(altitude||!citySurveys.has(map.survey?.source))return address(map,p,altitude)
  return surveyRoofKey(hexAt(map,p))
}

// Undo the original paired hex columns/rows (survey/convert.py pin).
// The roof stays on its own square even where the eastern foot projects
// across the painted diamond. Detached modules use the same native pins.
export function surveyRoofKey(c,[ox,oy]=[327,3589]){
  const row=(c.y-oy+5)/32
  const u=Math.floor((c.x-ox-84-42*row)/168)
  return key(u,Math.floor((row+u)/2))
}

// The browser uses the district rule. A map opened without the engine
// (editor, project validator) uses the equivalent axial coordinate form.
export function hexDistance(a,b){
  if(globalThis.localRange)return globalThis.localRange(a,b)
  const p=a.cell?.x!=null?a.cell:a,q=b.cell?.x!=null?b.cell:b
  const r=(q.y-p.y)/HEX.dy,x=(q.x-p.x)/HEX.dx-r/2
  return Math.max(0,Math.round(Math.max(Math.abs(r),Math.abs(x),Math.abs(x+r)))-Number(!!a.multiHex)-Number(!!b.multiHex))
}
export function neighbors(map, c) {
  const {col, row} = c, e = col + (row & 1)
  return [[e,row-1],[col+1,row],[e,row+1],[e-1,row+1],[col-1,row],[e-1,row-1]]
    .map(([i,j]) => hex(map,i,j))
}

// Swaps have to be photographs of the other face, never a shear or mirror.
const orientations=new Map()
for(const names of [
  ['boards','boards-end'],['frame','door-return'],['arch','arch-v'],['link-u','link-v'],['rail','rails'],
  ['tin-bay','tin-side'],['gate-u','gate-v'],['pane-u','pane-v'],['staff-door-u','staff-door-v'],
  ['shutter','shutter-v'],['siding','siding-v'],['safety-u','safety-v']
])for(const name of names)orientations.set(name,names)

export function prototypes(catalog,original=false) {
  require(catalog.id === KIT && catalog.version === VERSION, 'Unsupported asset kit')
  const reg = new Map()
  for (const piece of catalog.pieces) {
    const p=measured(registered(piece,original))
    require(validId(p.id) && !reg.has(p.id), 'Invalid or duplicate prototype ' + p.id)
    require(['terrain','roof','walls','props'].includes(p.layer), 'Invalid layer ' + p.id)
    require(p.width > 0 && pair(p.pivot) && Array.isArray(p.foot), 'Invalid placement data ' + p.id)
    if (p.layer === 'walls') require(['u','v'].includes(p.axis) && p.span > 0, 'Invalid wall ' + p.id)
    const pairViews=orientations.get(p.id)
    reg.set(p.id, Object.freeze(pairViews&&!p.views?{...p,views:pairViews}:p))
  }
  if(reg.has('tied-track'))landmarks(reg)
  return reg
}

export function validate(map, reg) {
  require(record(map) && map.format === 'servants.map' && map.version === VERSION, 'Unsupported map format or version')
  require(map.kit?.id === KIT && map.kit.version === VERSION, 'Map requires another kit')
  require(validId(map.id) && typeof map.title === 'string' && map.title.trim() && map.title.length <= 64, 'Invalid map name or ID')
  if(map.survey)require(map.width===21840&&map.height===10400&&map.hexY===0&&
    map.origin?.[0]===327&&map.origin[1]===3589&&Array.isArray(map.survey.pins)&&
    [map.survey.pins,map.survey.opaque||[],map.survey.scroll??[]].every(list=>Array.isArray(list)&&list.length<=40000&&
       list.every(c=>pair(c)&&c[0]<256&&c.every(n=>Number.isInteger(n)&&n>=0&&n<336))),
    'Invalid survey boundary')
  require(Number.isInteger(map.width) && map.width >= 640 && map.width <= (map.survey?21840:4096) &&
          Number.isInteger(map.height) && map.height >= 480 && map.height <= (map.survey?10400:2560), 'Invalid map dimensions')
  require(pair(map.origin) && map.origin.every(v => Math.abs(v) <= 4096), 'Invalid lattice origin')
  require(Number.isInteger(map.hexY) && map.hexY >= 0 && map.hexY < map.height, 'Invalid grid origin')
  require(pair(map.spawn) && map.spawn.every(v => Number.isInteger(v) && v >= 0), 'Invalid spawn hex')
  const start = hex(map, ...map.spawn)
  require(start.x <= map.width-42 && start.y <= map.height-36, 'Spawn outside the movement grid')
  require(Number.isInteger(map.elevation??0)&&Math.abs(map.elevation??0)<=16, 'Invalid elevation')
  if(map.streetBounds!==undefined){
    const b=map.streetBounds
    require(map.survey&&!map.survey.source&&map.roadGrids===1&&Array.isArray(b)&&b.length===4&&
      b.every(x=>Number.isInteger(x)&&x>=0&&x<100)&&b[0]<b[2]&&b[1]<b[3],'Street grid: bad field')
  }
  if(map.boundary)polygon(map.boundary,'walk boundary')
  for(const flag of ['indoor','lighting','roofShelter'])require(!(flag in map)||typeof map[flag]==='boolean','Invalid '+flag)
  require(!map.watch||validId(map.watch),'Invalid night watch')
  require(!map.outage||validId(map.outage),'Invalid map circuit')
  if('spatial' in map)require(map.spatial===1,'Unsupported spatial profile')
  require(record(map.terrain) && Object.keys(map.terrain).length <= (map.survey?10000:5000), 'Invalid terrain')
  for (const [k,id] of Object.entries(map.terrain)) {
    const uv = k.split(',').map(Number)
    require(pair(uv) && uv.every(n => Number.isInteger(n) && Math.abs(n) <= 160) && key(...uv) === k, 'Invalid tile ' + k)
    require(reg.get(id)?.layer === 'terrain', 'Missing terrain prototype at ' + k)
  }
  if('banks' in map){
    require(record(map.banks)&&Object.keys(map.banks).length<=256,'Invalid ground bands')
    for(const [id,blend] of Object.entries(map.banks)){
      require(reg.get(id)?.layer==='terrain'&&Array.isArray(blend)&&blend.length===2&&validId(blend[0])&&
        Number.isFinite(blend[1])&&blend[1]>=.05&&blend[1]<=1,'Invalid ground blend '+id)
    }
  }
  require(Array.isArray(map.objects) && map.objects.length <= 15000, 'Invalid object list')
  const used = new Set()
  let sources=0
  for (const obj of map.objects) {
    require(record(obj) && validId(obj.id) && !used.has(obj.id), 'Invalid or duplicate object ID')
    used.add(obj.id)
    if('verge' in obj)require(typeof obj.verge==='boolean','Invalid roadside revision')
    if('lamp' in obj){
      const l=obj.lamp
      require(++sources<=96,'Too many light sources on '+map.id)
      require(record(l)&&['honey','cool','soft','red'].includes(l.color)&&
        Number.isInteger(l.radius)&&l.radius>=32&&l.radius<=(l.beam?1024:560)&&Number.isFinite(l.strength)&&l.strength>0&&l.strength<=1&&
        (!l.enable||validId(l.enable))&&
        (!l.beam||pair(l.beam)&&Math.abs(l.beam[0])<=360&&l.beam[1]>=2&&l.beam[1]<=180)&&
        (!l.outage||validId(l.outage))&&(!('backup' in l)||typeof l.backup==='boolean')&&
        (!l.source||pair(l.source)&&l.source.every(n=>n>=0&&n<=1)),'Invalid lamp on '+obj.id)
    }
    if(obj.lamp&&'throw' in obj.lamp)
      require(map.survey&&!map.survey.source&&validateThrow(obj),'Invalid street light projection on '+obj.id)
    const p = reg.get(obj.proto)
    require(p && p.layer !== 'terrain', 'Missing object prototype on ' + obj.id)
    require(Number.isFinite(obj.x) && Number.isFinite(obj.y) &&
      obj.x >= -160 && obj.x <= map.width+160 && obj.y >= -72 && obj.y <= map.height+72,
      'Position outside the map on ' + obj.id)
    for (const flag of ['solid','sight','cutaway','container','onRoof','castsShadow']) {
      require(!(flag in obj) || typeof obj[flag] === 'boolean', 'Invalid ' + flag + ' on ' + obj.id)
    }
    const change=obj.action?.change
    if(change){
      const [dx,dy]=pair(change.by)?change.by:[NaN,NaN]
      require(p.layer==='props'&&!p.flat&&!obj.onRoof&&Math.abs(dx)<=200&&Math.abs(dy)<=160&&
        obj.x+dx>=0&&obj.x+dx<=map.width&&obj.y+dy>=0&&obj.y+dy<=map.height&&
        (!change.broken||reg.get(change.broken)?.layer==='props'&&!reg.get(change.broken).flat)&&
        (dx!==0||dy!==0||change.broken),'Invalid alternate position or wreck on '+obj.id)
    }
    if ('nativePrint' in obj)require(p.survey&&obj.nativePrint===true,'Invalid native print on '+obj.id)
    if ('multiHex' in obj)require(p.survey&&p.layer!=='roof'&&typeof obj.multiHex==='boolean','Invalid MultiHex on '+obj.id)
    if ('label' in obj) require(typeof obj.label === 'string' && obj.label.length <= 48, 'Invalid object label')
    if ('group' in obj) require(validId(obj.group), 'Invalid room ID')
    if ('bundle' in obj) require(validId(obj.bundle), 'Invalid selection group')
    if('designPrint' in obj)require(p.layer==='props'&&obj.designPrint===true,'Invalid standalone print')
    if ('worldFrame' in obj) require(typeof obj.worldFrame==='boolean','Invalid world basis on '+obj.id)
    if ('scaleFromFrame' in obj) require(typeof obj.scaleFromFrame==='boolean','Invalid scale basis on '+obj.id)
    if ('pivot' in obj) require(p.layer==='props' && pair(obj.pivot) &&
      obj.pivot.every(v=>v>=0 && v<=1), 'Invalid anchor on '+obj.id)
    if ('foot' in obj) require(p.layer==='props' && pair(obj.foot) &&
      obj.foot.every(v=>Number.isInteger(v) && v>=1 && v<=280), 'Invalid footprint on '+obj.id)
    if ('slope' in obj) require(p.layer==='props' && Number.isFinite(obj.slope) &&
      Math.abs(obj.slope)<=1, 'Invalid footprint angle on '+obj.id)
    if ('offset' in obj) require(pair(obj.offset) && Math.abs(obj.offset[0])<=128 && obj.offset[1]>=-520 && obj.offset[1]<=128, 'Invalid art offset')
    if(obj.fitting!==undefined)validateFitting(obj,p,map)
    if(obj.wallMount!==undefined){
      const {id,dx,dy}=obj.wallMount||{}
      const anchor=map.objects.find(o=>o?.id===id)
      require(map.survey&&!map.survey.source&&p.survey&&p.layer==='props'&&!obj.solid&&!obj.sight&&
        anchor&&reg.get(anchor.proto)?.layer==='walls'&&anchor.solid&&!anchor.door&&anchor.group===obj.group&&
        ((dx===0&&dy===0)||(dx===42&&dy===32))&&obj.x===anchor.x+dx&&obj.y===anchor.y+dy,
        'Missing or displaced sign support on '+obj.id)
    }
    if(obj.contactEnd!==undefined)require(map.survey&&p.survey&&p.layer==='props'&&obj.solid&&
      Array.isArray(obj.contactEnd)&&obj.contactEnd.length===2&&obj.contactEnd[0]!==0&&
      obj.contactEnd.every((v,i)=>Number.isInteger(v)&&Math.abs(v)<=(i?96:252)&&v%(i?32:42)===0),
      'Invalid survey contact on '+obj.id)
    if(obj.onRoof)require(p.layer==='props' && obj.group && !obj.container && !obj.action && !obj.door && !obj.footprints,
      'Roof fittings need a room and no floor interaction on '+obj.id)
    // A removable cover changes the drawing of a shaft only. Both states
    // retain the same stop, working face, adjacent stops and fall clearance.
    if('coveredBy' in obj){
      const flag=obj.coveredBy
      require(validId(flag)&&map.survey&&!map.survey.source&&obj.proto==='sv-s988-977-g'&&obj.solid&&
        !obj.effectFlag&&!obj.effectUnless&&map.exits?.some(e=>e.vertical?.fixture===obj.id&&
          e.vertical.method==='down'&&e.vertical.stack===2&&e.when?.flags?.[flag]===true)&&
        map.objects.some(o=>o.effectUnless===flag&&o.x===obj.x&&o.y===obj.y),
        'Missing paired cover or catch on '+obj.id)
    }
    if('effectFlag' in obj||'effectUnless' in obj)require(('effectFlag' in obj)!==('effectUnless' in obj)&&
      validId(obj.effectFlag||obj.effectUnless)&&obj.solid===false&&obj.sight===false&&
      p.layer==='props'&&!obj.channels&&!obj.footprints&&!obj.onRoof&&!obj.door&&!obj.container&&!obj.action&&!obj.examine,
      'Effects must leave the scene traversable · '+obj.id)
    checkObject(obj,p,reg)
    if(obj.foundation)require(p.layer==='roof'&&reg.get(obj.foundation.material)?.layer==='terrain'&&
      reg.get(obj.foundation.under)?.layer==='terrain','Invalid floor binding on '+obj.id)
    if(obj.prefab)require([obj.prefab.instance,obj.prefab.source,obj.prefab.local].every(validId),'Invalid assembly reference')
    if (obj.container) require(p.layer === 'props', 'Only props can be containers')
    if (p.layer === 'roof') require(!obj.solid && !obj.sight, 'A roof must leave the floor accessible')
  }
  if(map.variations!==undefined){
    require(Array.isArray(map.variations)&&map.variations.length<=12,'Invalid ground changes')
    const usedFlags=new Set(),bound=new Set()
    for(const v of map.variations){
      require(record(v)&&validId(v.flag)&&!usedFlags.has(v.flag)&&record(v.tiles)&&
        Object.keys(v.tiles).length>0&&Object.keys(v.tiles).length<=256,'Invalid ground condition')
      usedFlags.add(v.flag)
      for(const [k,id] of Object.entries(v.tiles))require(Object.hasOwn(map.terrain,k)&&
        reg.get(id)?.layer==='terrain','Invalid ground change at '+k)
      if(v.extend!==undefined||v.poly!==undefined){
        const o=map.objects.find(o=>o.id===v.extend)
        require(o?.solid&&o.footprints?.length<12&&!bound.has(o.id)&&!o.action&&!o.door,
          'Choose a distinct static solid footprint for '+v.flag)
        bound.add(o.id)
        polygon(v.poly,v.flag)
      }
    }
  }
  const edges=new Map(map.objects.filter(o=>o.behind).map(o=>[o.id,o.behind]))
  const complete=new Set(), pending=new Set()
  function visit(id) {
    require(used.has(id),'Missing depth reference '+id)
    if(complete.has(id))return
    require(!pending.has(id)&&pending.size<128,'Cyclic or excessive depth constraints on '+id)
    pending.add(id)
    for(const next of edges.get(id)||[])visit(next)
    pending.delete(id);complete.add(id)
  }
  for(const id of edges.keys())visit(id)
  if(map.spatial) {
    require(!map.actors || Array.isArray(map.actors)&&map.actors.length<=100,'Invalid residents')
    for(const a of map.actors||[]){
      require(validId(a.id)&&!used.has(a.id)&&typeof a.name==='string'&&a.name.length>0&&a.name.length<=56&&!/[<>&]/.test(a.name),'Invalid resident '+a.id)
      require(Number.isInteger(a.dir??2)&&(a.dir??2)>=0&&(a.dir??2)<6&&Number.isFinite(a.x)&&Number.isFinite(a.y),'Invalid pose '+a.id)
      require(Number.isFinite(a.scale??1)&&(a.scale??1)>=.5&&(a.scale??1)<=1.4,'Invalid size '+a.id)
      used.add(a.id)
    }
  }
  // All edits modify complete records. Unknown JSON fields survive a save.
  return map
}

export function visiblePiece(o,flags){
  if(o.coveredBy)return !!flags?.[o.coveredBy]
  if(o.effectUnless)return !flags?.[o.effectUnless]
  return !o.effectFlag||!!flags?.[o.effectFlag]
}

// Resolve one arrival from the immutable page. Changes use local offsets
// of a real collider, so the visual, editor and game share a single pivot.
export function arrivalMap(map,flags){
  const enabled=map.variations?.filter(r=>flags?.[r.flag])
  if(!enabled?.length)return map
  const {variations,...page}=map
  const terrain={...page.terrain}
  for(const v of enabled)Object.assign(terrain,v.tiles)
  const objects=map.objects.map(o=>{
    const v=enabled.find(row=>row.extend===o.id)
    return v?{...o,footprints:[...o.footprints,{poly:v.poly}]}:o
  })
  return {...page,objects,terrain,phaseKey:enabled.map(v=>v.flag).join('/')}
}

export function decode(text, reg) {
  require(text.length <= 6_000_000, 'Map file is too large')
  return validate(JSON.parse(text), reg)
}
export const encode = (map, reg) => JSON.stringify(validate(map, reg), null, 2) + '\n'

// A new authoring document carries the placement gate across save and
// reopen. The blank primitive also reconstructs archived template sets.
export function newLocation(reg,width,height){
  return {...blank(reg,width,height),fittingReview:1}
}
export function blank(reg, width = 1672, height = 1008) {
  const map = {
    format: 'servants.map', version: VERSION, kit: {id:KIT, version:VERSION},
    id: 'new-yard', title: 'Untitled yard', width, height, origin:[430,404], hexY:160,
    spawn: [Math.floor(width / 168), Math.floor((height/2 - 160) / HEX.dy)],
    terrain: {}, objects: []
  }
  for (let i = -32; i <= height+72; i += 32) {
    for (let j = -64; j <= width+96; j += 48) map.terrain[address(map,{x:j,y:i})] = 'loam'
  }
  return validate(map,reg)
}

export function snap(map, p, point, free = false) {
  if (p.layer === 'roof') return project(map, ...tileAt(map,point,ROOF))
  if(p.survey&&!free){const {x,y}=hexAt(map,point);return {x,y}}
  if (p.layer === 'walls' && !free) return project(map, ...unproject(map,point).map(Math.round))
  if (!free) {
    const {x,y} = hexAt(map,point)
    return {x,y}
  }
  return {x: Math.round(point.x), y: Math.round(point.y)}
}

export function instance(map, proto, at) {
  const ids = new Set(map.objects.map(o => o.id))
  let i = 1
  while (ids.has(proto + '-' + i)) i++
  return {id: proto + '-' + i, proto, x: at.x, y: at.y}
}

// Fit the leaf behind the lintel. Wide openings require the full roller
// panel. Keep the silhouette and native scale of both pieces.
export function leafId(o,p) {
  if(p.survey)return p.opened||p.id
  if(o.door?.leaf)return o.door.leaf
  const span=(p.opening[1]-p.opening[0])*p.span
  return span<=1 ? 'staff-door-'+p.axis
    : p.axis==='v'?'shutter-v':span<=1.45?'roller':'shutter'
}

// Editor brushes, ghosts, placement and play all resolve the same frame.
// Geometry-only authoring passes can still inspect the native document.
export function describePlacement(o,reg,map){
  return describe(o,reg,map?.survey?map:{...map,[inPlay]:true})
}

export function describe(o, reg, map, parent) {
  if(!map?.survey)structure(map,reg)
  const p = reg.get(o.proto)
  if(p.survey||map?.survey&&p.layer==='roof')return markedPiece(o,reg,o.nativePrint&&!map?.survey?ROOF:0)
  const {x,y} = o
  const [ox,oy] = o.offset || [0,0]
  const wall = p.layer === 'walls', roof = p.layer === 'roof'
  // Catalog art and default feet are in the original Mapper basis. Pins,
  // offsets and inspector overrides are already in this document's units.
  const sx=map?.survey?kitX:1,sy=map?.survey?kitY:1
  const [vx,vy] = wall ? axes(map||{})[p.axis==='u'?0:1] : [0,0]
  const dx = wall ? vx*p.span : 0, dy = wall ? vy*p.span : 0
  const anchor = {x:x+dx/2+(roof?80:0),y:y+dy/2+(roof?12:0)}
  const z = roof || o.onRoof ? heightOfRoof(map||{}) : 0
  const game=!!(map?.[inPlay]||map?.survey||o.designPrint)
  const base=physicalFrame(p,o,exception(p,o),game,installation(p,o,map))
  const {loose,width,height,source}=base
  const upgrade=game&&!source&&nativeSeat(p,o,map)
  const pivot=upgrade?upgrade.frame.pivot:base.pivot
  const registration=upgrade?'native subject':base.registration
  const px=game&&loose?kitX:sx,py=game&&loose?kitY:sy
  const scale=o.scale??1,brushHeight=roof?72:py*scale*height
  const w=upgrade?upgrade.frame.w:width*scale*px,h=upgrade?upgrade.frame.h:brushHeight
  const foot = (o.foot || p.foot).map((v,i)=>v*scale*(o.foot?1:i?sy:sx))
  const slope = o.slope ?? (p.slope ?? (foot[0]>55*sx ? -.16 : 0))*sy/sx
  const rect = {x:anchor.x+ox-w*pivot[0], y:anchor.y+oy-z-h*pivot[1], w, h}
  if(upgrade){
    rect.x+=upgrade.x
    rect.y+=upgrade.y
  }
  if (wall && p.overhang) {
    // F02 wall banks have individually measured transparent margins.
    // Expand their pick and render rectangles, keeping the logical joint fixed.
    rect.x -= p.overhang[0]*sx
    rect.w += (p.overhang[0] + p.overhang[1])*sx
  }
  const solid = o.channels?.move ?? o.solid ?? p.channels?.move ?? (wall || !!foot.length)
  const sight = o.sight ?? p.channels?.sight ?? (solid && !p.tags.includes('fence'))
  const shapes = []
  if(o.footprints){
    for(const part of o.footprints)shapes.push(part.poly.map(([u,v])=>({x:x+u*scale,y:y+v*scale})))
  }else if (wall) {
    const spans = p.opening && (!o.door||o.door.open) ? [[0,p.opening[0]],[p.opening[1],1]] : [[0,1]]
    for (const [a,b] of spans) {
      // Narrow bands stop movement even when neither hex center lies in them.
      shapes.push([[a,-6],[b,-6],[b,6],[a,6]].map(([t,d]) => ({x:x+dx*t,y:y+dy*t+d*sy})))
    }
  } else if (!roof && !o.onRoof) {
    const [rx=20*sx,ry=12*sy] = foot
    shapes.push(Array.from({length: 10}, (_,i) => {
      const a = i*Math.PI/5, u = rx*Math.cos(a)
      return {x:x+u, y:y+ry*Math.sin(a) + slope*u}
    }))
  }
  let leaf=null
  if(o.door&&!o.door.open){
    const [a,b]=p.opening
    const id=leafId(o,p),half=(reg.get(id)?.span||1)/2
    if(reg.has(id))leaf=describe({id:o.id,proto:id,x:x+dx*((a+b)/2-half/p.span),y:y+dy*((a+b)/2-half/p.span)},reg,map,{group:o.group||'bay'})
  }
  return raise({o,p,anchor,rect,brushHeight,dx,dy,foot,pivot,slope,registration,loose,source,artX:px,artY:py,rise:z,solid:!o.onRoof&&solid,sight:!o.onRoof&&sight,shapes,leaf,group:o.group || 'bay'},map,reg,parent)
}

// Only registered views can rotate a painted object. Preserve its floor pin.
export function turn(o,reg) {
  const p=reg.get(o.proto)
  if(o.footprints)throw Error('Rotate the custom footprint explicitly on '+o.id)
  const views=p.views?.filter(id=>reg.has(id))||[]
  const next=views[(views.indexOf(p.id)+1)%views.length]
  if(!next||next===p.id)throw Error('No registered alternate view on '+o.id)
  const rotated={...o,proto:next}
  if(o.door?.leaf)rotated.door={...o.door,leaf:turn({id:o.id,proto:o.door.leaf},reg).proto}
  return rotated
}

// Build the physical layers once, before expansion to a navigation graph.
// A save needs only to confirm standing room at a handful of exact hexes.
// No flood, neighbor lists, depth order or render index for inactive sites.
export function survey(map, reg) {
  validate(map, reg)
  structure(map,reg,true)
  const entries = map.objects.map(o => describe(o, reg,map))
  if(map.spatial)for(const entry of entries)entry.physical=true
  return geometry(map,entries)
}

function geometry(map,entries,floor){
  const masks=layers(entries,map)
  const boundary=map.boundary && polygon(map.boundary)
  const mask=map.survey&&lattice(map,entries,floor)
  const admits=c=>(!mask||mask.floor.has(key(c.col,c.row))&&!mask.blocked.has(key(c.col,c.row)))&&c.col>=0 && c.row>=0 && c.x<=map.width-42 && c.y<=map.height-36 &&
    (!boundary || contains(boundary,c)) && !blocker(masks.move,c)
  return {entries,masks,admits,mask}
}

// Apply changes on the runtime copy. Keep cells that have not changed so
// existing player, follower and AI references still refer to the same graph.
// Mark a transient play copy, never the editor document or its export.
// A door or fixture revision keeps this symbol through object spread.
const inPlay=Symbol('play')
export function compilePlay(map,reg){
  return compile(map.survey?map:{...map,[inPlay]:true},reg)
}

export function compile(map, reg, previous=null) {
  return connect(map,reg,previous,survey(map,reg))
}

function connect(map,reg,previous,{entries,masks,admits,mask},door){
  const solids=masks.move,sight=masks.sight
  const byHex = new Map(), denied = []
  if(mask)populate(map,mask,previous,hex,admits,(a,b)=>!blocker(solids,a,b),byHex,denied,door)
  else for (let r=0; r*HEX.dy + map.hexY <= map.height-36; r++) {
    for (let i=0; ; i++) {
      const c=hex(map,i,r)
      if (c.x > map.width-42) break
      if (!admits(c)) denied.push(c)
      else byHex.set(key(i,r),previous?.byHex.get(key(i,r))||c)
    }
  }
  if(!mask)for (const c of byHex.values()) {
    c.near = neighbors(map,c).map(n => byHex.get(key(n.col,n.row))).filter(n => n && !blocker(solids,c,n))
  }
  const start = byHex.get(key(...map.spawn))
  const connected = new Set(start ? [start] : [])
  for (const c of connected) for (const next of c.near) connected.add(next)
  const cells = [], islands = []
  for (const c of byHex.values()) (connected.has(c) ? cells : islands).push(c)
  const ids = new Map(entries.map(e => [e.o.id,e]))
  const roofs = entries.filter(e => e.p.layer === 'roof')
  const fittings=entries.filter(e=>e.o.onRoof).sort((a,b)=>a.anchor.y-b.anchor.y)
  const groundObjects = entries.filter(e => e.p.layer !== 'roof' && !e.o.onRoof)
  // A linked item lifted onto a work surface shares its depth and cover.
  // An ordinary edit group never makes distant members fade together.
  for (const e of groundObjects) {
    if (!e.o.bundle || e.solid || !(e.o.offset?.[1]<0) || e.p.layer!=='props') continue
    e.support=groundObjects.find(base=>base.o.bundle===e.o.bundle && base.solid &&
      base.p.layer==='props' && base.shapes.some(poly=>contains(poly,e.o)))
  }
  const order=e=>e.p.flat?-1:(e.support?e.support.anchor.y+.01:e.anchor.y)+(e.o.depth||0)
  groundObjects.sort((a,b)=>order(a)-order(b))
  const roofCells=new Map()
  for(const e of roofs)roofCells.set(address(map,e.o),e.group)
  for(const e of entries){
    const a=e.rect,b=e.leaf?.rect||a
    e.bounds={l:Math.min(a.x,b.x)-3,t:Math.min(a.y,b.y)-3,
      r:Math.max(a.x+a.w,b.x+b.w)+3,b:Math.max(a.y+a.h,b.y+b.h)+3}
  }
  const view=index(groundObjects,e=>e.bounds)
  const pickIndex=roofs.length||fittings.length?index([...groundObjects,...roofs,...fittings],e=>e.bounds):view
  groundObjects.forEach((e,i)=>e.rank=i)
  const scene={map, reg, entries, ids, roofs, fittings, roofCells, groundObjects, view, pickIndex, layers:masks,solids, sight, start, cells,
    denied, islands,byHex,allCells:[...byHex.values()]}
  if(mask&&citySurveys.has(map.survey.source))scene.surveyFloor=mask.floor
  scene.at=p=>{const c=hexAt(map,p);return byHex.get(key(c.col,c.row))}
  scene.trace=(a,b,channel='shot',ignore)=>ray(scene,channel,a,b,ignore)
  return scene
}

// Consume a validated city address graph once, before any visit or actor
// binding. Restore only leaf state. Never reuse this path for map edits.
// The terrain lattice survives, but masks, neighbours and reachable sets
// must reflect every closed door (including doors on a loaded visit).
export function takeSurvey(scene,doors){
  const {reg,surveyFloor}=scene
  require(surveyFloor,'Expected a validated city survey')
  const map={...scene.map,exits:[]}
  const entries=scene.entries.map(e=>{
    if(!e.o.door)return e
    const {open,locked}=doors.get(e.o.id)
    const door={...e.o.door,open,locked}
    const leaf=describe({...e.o,door},reg,map)
    if(map.spatial)leaf.physical=true
    return leaf
  })
  map.objects=entries.map(e=>e.o)
  return connect(map,reg,scene,geometry(map,entries,surveyFloor))
}

// Both the preview and inspector must agree on which side of a box can be reached.
export function approach(scene,o,start=scene.start,occupied,tree,contact=false) {
  if(!start)return
  const dist=c=>Math.hypot(c.x-o.x,(c.y-o.y)*1.45)
  let local=scene.allCells
  if(scene.map.survey){
    const {col,row}=hexAt(scene.map,o)
    local=[]
    for(let j=row-3;j<=row+3;j++)for(let i=col-2;i<=col+2;i++){
      const c=scene.byHex.get(key(i,j))
      if(c)local.push(c)
    }
  }
  const targets=local.filter(c=>workSide(o,c)&&(contact?hexDistance(c,o)<=1:dist(c)<138)&&!occupied?.has(c)&&
    !blocker(scene.layers.interact,c,o,o.id)).sort((a,b)=>dist(a)-dist(b))
  if(!occupied && start===scene.start)return targets.find(c=>scene.cells.includes(c))
  const reach=tree||paths(start,{occupied})
  return targets.filter(c=>reach.prev.has(c)).sort((a,b)=>reach.cost.get(a)-reach.cost.get(b))[0]
}

export function occupancy(scene,actors,except) {
  const taken=new Set()
  for(const actor of actors){
    if(!actor||actor===except||actor.dead||actor.hp<=0)continue
    const stock=actor.skin==='Brahmin'&&(actor.grazing||actor.pen!=null)
    for(const p of [actor,actor.escape?.to,actor.nextCell,stock&&actor.grazing?.next])if(p){
      const c=scene.at(p)
      if(c)taken.add(c)
      if((stock||actor.multiHex)&&c)for(const n of c.near)taken.add(n)
    }
  }
  return taken
}

// A shut door can split a map. Keep both sides playable and test approach
// from the player's component. Never close a leaf over somebody's feet.
export function changeDoor(scene,id,open,actors=[]) {
  const e=scene.ids.get(id)
  if(!e?.o.door)throw Error('Unknown door')
  if(open && e.o.door.locked)throw Error('Locked')
  if(open===e.o.door.open)return scene
  if(!open) {
    const closed=describe({...e.o,door:{...e.o.door,open:false}},scene.reg,scene.map)
    const frame=layers([closed],scene.map).move
    if(actors.some(a=>a&&(
      blocker(frame,a,a.nextCell||a)||a.escape&&blocker(frame,a,a.escape.to)||
      a.multiHex&&[a,a.nextCell].some(p=>p&&scene.at(p)?.near.some(c=>blocker(frame,c)))
    )))throw Error('Someone is in the doorway.')
  }
  e.o.door.open=open
  const {map,reg,surveyFloor}=scene,o=e.o
  // A live leaf toggle changes no terrain, editor record or other
  // placement. Rebuild every physical layer and connected component,
  // but keep the validated floor lattice and untouched neighbour lists.
  if(surveyFloor&&e.p.survey&&!o.footprints&&!o.foot&&!o.scale&&!o.multiHex&&
    Number.isInteger(o.y/32)&&Number.isInteger((o.x-75-42*((o.y/32)&1))/84)){
    const leaf=describe(o,reg,map)
    if(map.spatial)leaf.physical=true
    const entries=scene.entries.map(old=>old===e?leaf:old)
    return connect(map,reg,scene,geometry(map,entries,surveyFloor),o)
  }
  return compile(map,reg,scene)
}

// Physical edits belong to a visit. A file may select an authored end
// state once, never inject coordinates, substitute art or bypass a lock.
export function restoredObject(o,area){
  if(o.door&&area.doors[o.id])return {...o,door:{...o.door,...area.doors[o.id]}}
  if(!area.fixtures?.[o.id])return o
  const {action,...rest}=o
  const {by:[dx,dy],broken,after}=action.change
  return {...rest,x:o.x+dx,y:o.y+dy,proto:broken||o.proto,examine:after}
}
export function changeFixture(scene,id,actors=[]){
  const o=scene.ids.get(id)?.o
  require(o?.action?.change,'That has already moved.')
  const after=restoredObject(o,{fixtures:{[id]:true}})
  const e=describe(after,scene.reg,scene.map)
  e.physical=true
  const solid=layers([e],scene.map).move
  require(!blocker(scene.solids,o,after,id),'Clear the way first.')
  require(!actors.some(a=>a&&!a.dead&&blocker(solid,a,a.nextCell||a)),'Someone is in the way.')
  const map={...scene.map,objects:scene.map.objects.map(item=>item.id===id?after:item)}
  const pins=[map.spawn,...(map.exits||[]).map(e=>e.cell)]
  require(!pins.some(c=>blocker(solid,hex(map,...c))),'Keep the crossing clear.')
  // Do not mutate the old graph until every check is complete. In
  // particular a failed push cannot sever links used by queued routes.
  const draft=compile(map,scene.reg)
  for(const cell of pins){
    const here=key(...cell)
    if(scene.cells.includes(scene.byHex.get(here)))require(draft.cells.includes(draft.byHex.get(here)),'That would cut off an exit.')
  }
  return compile(map,scene.reg,scene)
}
