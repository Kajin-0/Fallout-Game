// Run against the installed survey with node test_coasts.mjs /path/to/kit
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import {sections,fieldEdges} from './borders.mjs'
import {page} from './project.mjs'
import {cameraFence} from './survey/camera.mjs'
import {edition} from './survey/edition.mjs'
import {outdoors} from './frontier/camps.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {deal} from './frontier/deck.mjs'
import {tripController} from './frontier/stops.mjs'
import {quote} from './frontier/roads.mjs'
import {families,roadCard,terrainFor,retireRange} from './frontier/range.mjs'
import {companies} from './frontier/companies.mjs'
import {placeCompany,surveyCell,loadDesert} from './frontier/desert.mjs'
import {loadHighlands,loadCoasts,sameStop} from './frontier/highlands.mjs'
import {loadRuins} from './frontier/ruins.mjs'
import {strips,land,surface} from './survey/apron.mjs'
import {roofAt} from './render.mjs'

const read=f=>JSON.parse(readFileSync(process.argv[2]+'/'+f+'.json'))
const kit=read('catalog')
const reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})

const root=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
const sites=new Map()
const old={...root},site=n=>read('survey/sites/survey-'+n)
for(const book of [old,root]){
  await loadHighlands(book,site)
  await loadDesert(book,site)
  await loadRuins(book,site)
  outdoors(book,reg)
}
await loadCoasts(root,n=>{const m=site(n);sites.set(n,m.maps[0]);return m})
const r=newRoad(227400)
const s={clockMin:740,profile:{level:14},story:{act1Outcome:'scandal'},caps:150}
docket(r,s)
r.at='redding'
r.known.navarro=true
const leg={...quote(root.routes,r,s,'navarro'),id:1},found=new Map()
for(let i=0;i<6000;i++){
  r.seed=227400+i
  const args=[root.encounters,leg,r,s,i%2?19:84,true]
  const after=deal(...args,root),before=deal(...args,old)
  const keep=({ruin,highland,desert,coast,...v})=>v
  assert.deepEqual(after.map(keep),before.map(keep))
  for(const c of after)if(c.coast){
    const card=roadCard(root,c),prior=before.find(b=>b.id===c.id)
    assert.ok(card.map.startsWith('trail-range-s'))
    assert.deepEqual(roadCard(root,prior),roadCard(old,prior))
    for(const bad of [{ruin:1},{coast:c.coast%12+1},{desert:1},{highland:1}])
      assert.equal(roadCard(root,{...c,...bad}),undefined)
    assert.equal(roadCard(root,JSON.parse(JSON.stringify(c))).map,card.map)
    found.set(c.coast,c)
  }
}
assert.equal(found.size,12)
const prompts=tripController({root,active:{road:r},live:{skill:()=>25}})
for(const c of found.values()){
  const message=prompts.advisory({...c,state:'at'})
  assert.match(message,/Reach an outdoor exit grid/)
  assert.doesNotMatch(message,/road marker|desert perimeter/)
}
const parties=families.flatMap(f=>f.variants).filter(c=>['ford','roadblock','overlook','patrol'].includes(c.family)).flatMap(c=>[c,...companies(c)])
const stats={forms:parties.length,fields:0,people:0,shifted:0,edges:0,indoor:0,cameras:0,clear:0,blocked:0,doors:0}
const stable=({x,y,id,shifts,...a})=>a
const key=p=>[p.col,p.row].join(',')
for(const [n,c]of found){
  const id=roadCard(root,c).map,m=page(root,id),raw=sites.get('coast'+n)
  W.validate(m,reg)
  assert.deepEqual(m.terrain,raw.terrain)
  assert.deepEqual(m.objects,raw.objects.map(({bag,caps,action,container,...o})=>o))
  assert.deepEqual(m.spawn,surveyCell(raw.survey.entry[0]))
  assert.equal(m.entryRotation,raw.survey.entry[2])
  const g=W.compile(structuredClone(m),reg),open=W.paths(g.start).cost
  const edges=sections(g,fieldEdges(root,m))
  assert.equal(edges.length,n===5?2:1)
  if(n===5){
    const door=m.exits[0],below=page(root,door.to)
    assert.ok(sameStop(below.id,id))
    assert.equal(below.exits[0].to,id)
    assert.equal(below.elevation,1)
    assert.deepEqual(below.spawn,door.arrival)
    assert.ok(!below.perimeter)
    assert.deepEqual(below.actors,[])
    const cave=W.compile(below,reg),grid=sections(cave,fieldEdges(root,below))
    assert.ok(grid.length===1&&!grid[0].apron&&grid[0].tiles.every(t=>W.route(cave.start,t)))
    assert.ok(!edges[0].apron)
  }
  const world=edges.find(t=>t.trail)
  assert.equal(typeof world.apron,'function')
  for(const pair of raw.survey.water)assert.ok(!open.has(g.byHex.get(String(pair))))
  const rim=land(surface(g))
  assert.ok(rim.length&&rim.every(p=>p.length>=6))
  const extension=strips(m.survey.band,world.tiles)
  assert.ok(extension.length>=world.tiles.length)
  assert.ok(extension.every(r=>r.length>=4))
  assert.deepEqual(world.hexes,world.tiles.map(t=>[t.x,t.y]))
  const ends=new Set(edges.flatMap(e=>e.tiles)),skip=new Set([...ends].map(key))
  const expected=new Set(raw.survey.ports.filter(p=>p.kind==='edge').map(p=>g.byHex.get(String(surveyCell(p.at)))).filter(t=>open.has(t)))
  assert.ok(ends.size>0&&!ends.has(g.start))
  assert.equal(ends.size,expected.size)
  for(const t of ends)assert.ok(expected.has(t))
  stats.edges+=ends.size
  const inner=W.paths(g.start,{occupied:ends}).cost
  const rooms=new Map()
  for(const t of inner.keys()){
    const [room]=roofAt(g,t)
    if(!room)continue
    stats.indoor++
    if(!rooms.has(room))rooms.set(room,t)
  }
  assert.ok([...rooms.values()].every(t=>t.near.length))
  const fence=cameraFence(m,g.cells)
  fence.setCrossings(edges)
  for(const t of [...ends,g.start,...rooms.values()])for(const [w,h]of [[960,540],[1536,960],[1860,940]]){
    const a=fence(t.x,t.y,w,h,t)
    assert.ok(Math.abs(a.x-t.x)<w/2&&Math.abs(a.y-t.y)<h/2,id+' camera')
    stats.cameras++
  }
  if(n===5)skip.add(String(page(root,m.exits[0].to).exits[0].arrival))
  // Reuse the actual compiled scene for the formation search on both
  // bearings. Never write occupants into a stored page.
  for(const group of parties)for(const east of [true,false]){
    const prior=terrainFor(group.map,reg),from=W.hex(prior,...prior.trailEnds[Number(east)])
    const cast=placeCompany({...m},g,skip,prior,east).actors
    assert.deepEqual(cast.map(stable),prior.actors.map(stable))
    const seats=new Set(),moves=new Set()
    for(const [j,a]of cast.entries()){
      const p=g.at(a),b=prior.actors[j]
      assert.ok(inner.has(p)&&p!==g.start&&!seats.has(p),n+' '+group.id+' '+east+' '+key(p))
      assert.deepEqual([p.x,p.y],[a.x,a.y])
      for(const shift of a.shifts||[])assert.ok(inner.has(g.byHex.get(String(shift.cell))))
      seats.add(p);moves.add([a.x-g.start.x-b.x+from.x,a.y-g.start.y-b.y+from.y].join(','))
      stats[g.trace(p,g.start,'shot')?'blocked':'clear']++
      stats.people++
    }
    assert.equal(moves.size,1)
    if(!moves.has('0,0'))stats.shifted++
    stats.fields++
  }
  for(const o of m.objects.filter(o=>o.door)){
    const before=o.door.open,flipped=W.changeDoor(g,o.id,!before)
    assert.equal(flipped.ids.get(o.id).solid,before)
    assert.equal(flipped.ids.get(o.id).sight,before)
    const restored=W.changeDoor(flipped,o.id,before)
    assert.equal(restored.cells.length,g.cells.length)
    stats.doors++
  }
  const visit={regions:{[id]:{}},deaths:{},seen:{}}
  retireRange(visit,{},id)
  assert.ok(visit.regions[id])
  retireRange(visit,{},null)
  assert.ok(!visit.regions[id])
  console.log(n,raw.survey.source,id,inner.size,rooms.size,ends.size)
}
assert.ok(stats.clear&&stats.blocked&&stats.doors)
assert.equal(stats.fields,parties.length*24)
console.log(JSON.stringify(stats))
