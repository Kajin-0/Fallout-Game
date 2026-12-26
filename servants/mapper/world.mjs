// Pure map contract shared by the desktop mapper, Servants playtest and Node.
// Coordinates are native floor pixels, independent of art resolution and camera.
export const KIT = 'turnout'
export const VERSION = 1
export const U = [96, -24], V = [64, 48]
export const ROOF = 194
export const HEX = {x: 75, dx: 84, dy: 32}
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const pair = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
const key = (u, v) => u + ',' + v
const validId = s => typeof s === 'string' && /^[a-z][a-z0-9-]{0,55}$/.test(s)
const require = (ok, reason) => { if (!ok) throw new Error(reason) }
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v)

export function project(map, u, v, elevation = 0) {
  return {x: map.origin[0] + U[0]*u + V[0]*v, y: map.origin[1] + U[1]*u + V[1]*v - elevation}
}

export function unproject(map, p, elevation = 0) {
  const x = p.x - map.origin[0], y = p.y + elevation - map.origin[1]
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
    const col = Math.round((p.x-HEX.x)/HEX.dx - (r & 1)*.5)
    const c = hex(map,col,r)
    const d = ((p.x-c.x)/HEX.dx)**2 + .75*((p.y-c.y)/HEX.dy)**2
    if (d < score) { best = c; score = d }
  }
  return best
}

export function neighbors(map, c) {
  const {col, row} = c, e = col + (row & 1)
  return [[e,row-1],[col+1,row],[e,row+1],[e-1,row+1],[col-1,row],[e-1,row-1]]
    .map(([i,j]) => hex(map,i,j))
}

export function prototypes(catalog) {
  require(catalog.id === KIT && catalog.version === VERSION, 'Unsupported asset kit')
  const reg = new Map()
  for (const p of catalog.pieces) {
    require(validId(p.id) && !reg.has(p.id), 'Invalid or duplicate prototype ' + p.id)
    require(['terrain','roof','walls','props'].includes(p.layer), 'Invalid layer ' + p.id)
    require(p.width > 0 && pair(p.pivot) && Array.isArray(p.foot), 'Invalid placement data ' + p.id)
    if (p.layer === 'walls') require(['u','v'].includes(p.axis) && p.span > 0, 'Invalid wall ' + p.id)
    reg.set(p.id, Object.freeze(p))
  }
  return reg
}

export function validate(map, reg) {
  require(record(map) && map.format === 'servants.map' && map.version === VERSION, 'Unsupported map format or version')
  require(map.kit?.id === KIT && map.kit.version === VERSION, 'Map requires another kit')
  require(validId(map.id) && typeof map.title === 'string' && map.title.trim() && map.title.length <= 64, 'Invalid map name or ID')
  require(Number.isInteger(map.width) && map.width >= 640 && map.width <= 4096 &&
          Number.isInteger(map.height) && map.height >= 480 && map.height <= 2560, 'Invalid map dimensions')
  require(pair(map.origin) && map.origin.every(v => Math.abs(v) <= 4096), 'Invalid lattice origin')
  require(Number.isInteger(map.hexY) && map.hexY >= 0 && map.hexY < map.height, 'Invalid grid origin')
  require(pair(map.spawn) && map.spawn.every(v => Number.isInteger(v) && v >= 0), 'Invalid spawn hex')
  const start = hex(map, ...map.spawn)
  require(start.x <= map.width-42 && start.y <= map.height-36, 'Spawn outside the movement grid')
  require(record(map.terrain) && Object.keys(map.terrain).length <= 5000, 'Invalid terrain')
  for (const [k,id] of Object.entries(map.terrain)) {
    const uv = k.split(',').map(Number)
    require(pair(uv) && uv.every(n => Number.isInteger(n) && Math.abs(n) <= 160) && key(...uv) === k, 'Invalid tile ' + k)
    require(reg.get(id)?.layer === 'terrain', 'Missing terrain prototype at ' + k)
  }
  require(Array.isArray(map.objects) && map.objects.length <= 1200, 'Invalid object list')
  const used = new Set()
  for (const obj of map.objects) {
    require(record(obj) && validId(obj.id) && !used.has(obj.id), 'Invalid or duplicate object ID')
    used.add(obj.id)
    const p = reg.get(obj.proto)
    require(p && p.layer !== 'terrain', 'Missing object prototype on ' + obj.id)
    require(Number.isFinite(obj.x) && Number.isFinite(obj.y) &&
      obj.x >= -160 && obj.x <= map.width+160 && obj.y >= -72 && obj.y <= map.height+72,
      'Position outside the map on ' + obj.id)
    for (const flag of ['solid','sight','cutaway','container']) {
      require(!(flag in obj) || typeof obj[flag] === 'boolean', 'Invalid ' + flag + ' on ' + obj.id)
    }
    if ('label' in obj) require(typeof obj.label === 'string' && obj.label.length <= 48, 'Invalid object label')
    if ('group' in obj) require(validId(obj.group), 'Invalid room ID')
    if ('bundle' in obj) require(validId(obj.bundle), 'Invalid selection group')
    if ('pivot' in obj) require(p.layer==='props' && pair(obj.pivot) &&
      obj.pivot.every(v=>v>=0 && v<=1), 'Invalid anchor on '+obj.id)
    if ('foot' in obj) require(p.layer==='props' && pair(obj.foot) &&
      obj.foot.every(v=>Number.isInteger(v) && v>=1 && v<=280), 'Invalid footprint on '+obj.id)
    if ('slope' in obj) require(p.layer==='props' && Number.isFinite(obj.slope) &&
      Math.abs(obj.slope)<=1, 'Invalid footprint angle on '+obj.id)
    if ('offset' in obj) require(pair(obj.offset) && obj.offset.every(v => Math.abs(v) <= 128), 'Invalid art offset')
    if (obj.container) require(p.layer === 'props', 'Only props can be containers')
    if (p.layer === 'roof') require(!obj.solid && !obj.sight, 'A roof must leave the floor accessible')
  }
  // All edits modify complete records. Unknown JSON fields survive a save.
  return map
}

export function decode(text, reg) {
  require(text.length <= 2_000_000, 'Map file is too large')
  return validate(JSON.parse(text), reg)
}
export const encode = (map, reg) => JSON.stringify(validate(map, reg), null, 2) + '\n'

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

export function describe(o, reg) {
  const p = reg.get(o.proto)
  const {x,y} = o
  const [ox,oy] = o.offset || [0,0]
  const wall = p.layer === 'walls', roof = p.layer === 'roof'
  const [vx,vy] = wall ? (p.axis === 'u' ? U : V) : [0,0]
  const dx = wall ? vx*p.span : 0, dy = wall ? vy*p.span : 0
  const anchor = {x:x+dx/2+(roof?80:0),y:y+dy/2+(roof?12:0)}
  const z = roof ? ROOF : 0
  const w = p.width, h = roof ? 72 : (p.height || w * p.pixels[1]/p.pixels[0])
  const pivot = o.pivot || p.pivot, foot = o.foot || p.foot
  const slope = o.slope ?? (foot[0]>55 ? -.16 : 0)
  const rect = {x:anchor.x+ox-w*pivot[0], y:anchor.y+oy-z-h*pivot[1], w, h}
  if (wall && p.overhang) {
    // F02 wall banks have individually measured transparent margins.
    // Expand their pick and render rectangles, keeping the logical joint fixed.
    rect.x -= p.overhang[0]
    rect.w += p.overhang[0] + p.overhang[1]
  }
  const solid = o.solid ?? (wall || !!foot.length)
  const sight = o.sight ?? (solid && !p.tags.includes('fence'))
  const shapes = []
  if (wall) {
    const spans = p.opening ? [[0,p.opening[0]],[p.opening[1],1]] : [[0,1]]
    for (const [a,b] of spans) {
      // Narrow bands stop movement even when neither hex center lies in them.
      shapes.push([[a,-6],[b,-6],[b,6],[a,6]].map(([t,d]) => ({x:x+dx*t,y:y+dy*t+d})))
    }
  } else if (!roof) {
    const [rx=20,ry=12] = foot
    shapes.push(Array.from({length: 10}, (_,i) => {
      const a = i*Math.PI/5, u = rx*Math.cos(a)
      return {x:x+u, y:y+ry*Math.sin(a) + slope*u}
    }))
  }
  return {o,p,anchor,rect,dx,dy,foot,pivot,slope,solid,sight,shapes,group:o.group || 'bay'}
}

function cross(a,b,c) {
  return (b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x)
}
export function contains(poly,p) {
  // Footprints are convex and their boundaries are solid.
  let pos=false, neg=false
  for (let i=0;i<poly.length;i++) {
    const d=cross(poly[i],poly[(i+1)%poly.length],p)
    if (d>1e-7) pos=true
    if (d< -1e-7) neg=true
    if (pos && neg) return false
  }
  return true
}
function overlap(a,b,c,d) {
  return Math.max(a,b) >= Math.min(c,d) && Math.max(c,d) >= Math.min(a,b)
}
function crosses(a,b,c,d) {
  return overlap(a.x,b.x,c.x,d.x) && overlap(a.y,b.y,c.y,d.y) &&
    cross(a,b,c)*cross(a,b,d) <= 1e-7 && cross(c,d,a)*cross(c,d,b) <= 1e-7
}
function areas(entries, type) {
  return entries.filter(e => e[type]).flatMap(e => e.shapes.map(poly => {
    const xs = poly.map(p => p.x), ys = poly.map(p => p.y)
    return {id:e.o.id, poly, l:Math.min(...xs), r:Math.max(...xs), t:Math.min(...ys), b:Math.max(...ys)}
  }))
}
export function blocker(areas, a, b = a) {
  for (const f of areas) {
    if (!overlap(a.x,b.x,f.l,f.r) || !overlap(a.y,b.y,f.t,f.b)) continue
    if (contains(f.poly,a) || (b !== a && f.poly.some((v,i) => crosses(a,b,v,f.poly[(i+1)%f.poly.length])))) return f.id
  }
  return null
}

export function compile(map, reg) {
  validate(map, reg)
  const entries = map.objects.map(o => describe(o, reg))
  const solids = areas(entries,'solid'), sight = areas(entries,'sight')
  const byHex = new Map(), denied = []
  for (let r=0; r*HEX.dy + map.hexY <= map.height-36; r++) {
    for (let i=0; ; i++) {
      const c=hex(map,i,r)
      if (c.x > map.width-42) break
      if (blocker(solids,c)) denied.push(c)
      else byHex.set(key(i,r),c)
    }
  }
  for (const c of byHex.values()) {
    c.near = neighbors(map,c).map(n => byHex.get(key(n.col,n.row))).filter(n => n && !blocker(solids,c,n))
  }
  const start = byHex.get(key(...map.spawn))
  const connected = new Set(start ? [start] : [])
  for (const c of connected) for (const next of c.near) connected.add(next)
  const cells = [], islands = []
  for (const c of byHex.values()) (connected.has(c) ? cells : islands).push(c)
  const ids = new Map(entries.map(e => [e.o.id,e]))
  const roofs = entries.filter(e => e.p.layer === 'roof')
  const groundObjects = entries.filter(e => e.p.layer !== 'roof')
  // A linked item lifted onto a work surface shares its depth and cover.
  // An ordinary edit group never makes distant members fade together.
  for (const e of groundObjects) {
    if (!e.o.bundle || e.solid || !(e.o.offset?.[1]<0) || e.p.layer!=='props') continue
    e.support=groundObjects.find(base=>base.o.bundle===e.o.bundle && base.solid &&
      base.p.layer==='props' && base.shapes.some(poly=>contains(poly,e.o)))
  }
  const order=e=>e.p.flat?-1:e.support?e.support.anchor.y+.01:e.anchor.y
  groundObjects.sort((a,b)=>order(a)-order(b))
  return {map, reg, entries, ids, roofs, groundObjects, solids, sight, start, cells, denied, islands}
}

// Both the preview and inspector must agree on which side of a box can be reached.
export function approach(scene,o) {
  const dist=c=>Math.hypot(c.x-o.x,(c.y-o.y)*1.45)
  const obstacles=scene.solids.filter(s=>s.id!==o.id)
  return scene.cells.filter(c=>dist(c)<138 && !blocker(obstacles,c,o))
    .sort((a,b)=>dist(a)-dist(b))[0]
}
