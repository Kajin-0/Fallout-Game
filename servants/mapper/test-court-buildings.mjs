// Run with the installed historical kit. Compile both editions independently.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import {reviewPlacements} from './placement-review.mjs'
import {edition} from './survey/edition.mjs'
import {fitCourtyard} from './frontier/districts/courtyard.mjs'
import {streetMap,door,bindStreet} from './frontier/districts/work-street.mjs'

import {courtPlan,rooms,bunkDoor,movePosts,bindCourt} from './frontier/districts/buildings.mjs'
import {roofAt} from './render.mjs'
import {cityEdges,sections,inside} from './borders.mjs'

const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'),reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const root=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
const map=root.maps.find(m=>m.id==='outer-court')
const street=streetMap(map),snapshot=JSON.stringify(street)
const plan=courtPlan(street)
assert.equal(JSON.stringify(street),snapshot)
assert.equal(plan.objects.filter(t=>t.id==='chain').length,1)
assert.equal(new Set(plan.objects.map(t=>t.id)).size,plan.objects.length)
const cells=[
  [door,[117,167],[116,164],'processingAnnex'],
  ['survey-151148',[141,151],[141,147],'vcSpittoon'],
  ['survey-156964',[144,153],[146,149],'vcSpittoon'],
  [bunkDoor,[107,174],[105,172],'stacksTenements']
]
const yard={id:'outerCourtyard',zoneActors:[]}
// Geometry probes need only the script identities, never a live save.
globalThis.SERVANTS_ZONES={processingAnnex:{zoneProps:{}}}
globalThis.DistrictDetails={entries:{get:detail=>({detail,id:'see-'+detail})}}
for(const [name,ids] of [['vcSpittoon','curtisBar cassVisitor redGambler oldSkeev dornBounty pitPromoter barPatron1 barPatron2 barCaravan1'],
  ['stacksTenements','tessaStacks ricoStacks vexStacks joraStacks tomaStacks stServant1 stServant2 stServant3 stServant4 washHand lineMender stackPorter scrapRat ragRat']])
  (name==='stacksTenements'?globalThis:SERVANTS_ZONES)[name==='stacksTenements'?'SERVANTS_TENANTS':name]={zoneActors:ids.split(' ').map(id=>({id})),
    zoneProps:Object.fromEntries(['noticeBoard','tap','casks','booth','nixonDollShelf','bottleCrate','gamblingTable'].map(name=>[name,{name}]))}
movePosts(yard,map)
yard.selectRoster(true)
assert.equal(yard.zoneActors.length,23)
const closed=W.compile(plan,reg)
assert.deepEqual(reviewPlacements(closed,map),[])
assert.deepEqual(reviewPlacements(W.compile(street,reg),map),[])
assert(!plan.objects.some(o=>['shirt-pole','basin','receipt','yellow-board'].includes(o.proto)&&!map.objects.includes(o)))
assert.equal(closed.ids.get('intake').o.offset,undefined)
const point=(s,xy)=>s.at(W.hex(plan,...xy))
for(const [id,out,inside,name] of cells){
  const a=point(closed,out),b=point(closed,inside)
  assert.ok(closed.cells.includes(a)&&closed.islands.includes(b),name)
  assert.ok(!W.route(a,b))
  const current=W.compile({...plan,objects:plan.objects.map(o=>o.id===id?{...o,door:{open:true}}:o)},reg)
  const site=rooms(current),start=point(current,out),dest=point(current,inside)
  assert.equal(site(start),undefined)
  assert.equal(site(dest),name)
  const m={scene:current,siteAt:site,trace:current.trace,actors:()=>yard.zoneActors}
  const z={id:yard.id,zoneProps:{['part-'+door]:{goal:current.ids.get(door).o,subject:door}}}
  m.fixtureImage=()=>null
  m.roomAt=actor=>[...roofAt(current,actor)][0]
  fitCourtyard(z,m)
  bindStreet(z,m)
  bindCourt(z,m)
  for(const xy of [[106,143],[105,145],[106,145],[105,146]])
    assert.equal(current.entrance('eave-37-29',W.hex(plan,...xy)),false,'customer behind an overhang')
  assert.equal(current.entrance('eave-37-29',W.hex(plan,104,140)),true,'shop interior')
  // The exterior patrol crosses the roof diamond twice without
  // entering the tent. A resident at the bunk is still indoors.
  for(const [x,y] of [[10701,5024],[10656,5024],[10620,4992],[10953,5152],[9735,5440]])
    assert.equal(roofAt(current,{x,y}).size,0,'pavement '+x+','+y)
  assert.ok(roofAt(current,{x:10911,y:4928}).has('eave-50-47'))
  // Neither the public terminal nor the solid desk occupies a walkable
  // roof cell. Their common lack of a roof must never authorize entry.
  const counter=point(current,[120,163])
  globalThis.player={...counter,cell:counter}
  const refusal=m.approach(z.zoneProps.hatch,counter)
  assert.equal(refusal,point(current,[117,167]))
  globalThis.player={...refusal,cell:refusal}
  assert.ok(m.closeTo(z.zoneProps.hatch,player))
  assert.equal(roofAt(current,dest).size,1)
  assert.equal(roofAt(current,start).size,0)
  const occupied=W.occupancy(current,[...yard.zoneActors,W.hex(plan,118,167)])
  const path=(from,to)=>W.route(from,to,{occupied})
  assert.ok(path(start,dest)?.includes(current.at(current.ids.get(id).o)),id)
  assert.ok(path(dest,start))
  const stores=Object.values(z.zoneProps).filter(t=>t.courtyard)
  assert.equal(new Set(stores.map(t=>t.courtyard)).size,19)
  if(id===door)assert.ok(m.approach(z.zoneProps['part-survey-145928'],dest))
  if(id===door)for(const id of ['property','intake','bond','shaft']){
    const obj=current.ids.get(id).o
    const c=W.approach(current,obj,dest,occupied)
    assert.equal(site(c),name,id)
    assert.ok(!current.trace(c,obj,'interact',id))
  }
  if(id===bunkDoor){
    const locker=z.zoneProps['part-shared']
    assert.ok(m.approach(locker,dest))
    // A resident behind the locker can hide its latch even when both
    // feet and the approach cell are clear. Reserve a central click.
    for(const a of yard.zoneActors)
      assert.ok(Math.abs(a.x-locker.x)>50||a.y<locker.y-22||a.y>locker.y+210,a.id)
  }
  console.log('PASS',name,id,'steps',path(start,dest).length,path(dest,start).length)
}
const open=W.compile({...plan,objects:plan.objects.map(o=>o.door?{...o,door:{open:true}}:o)},reg)
for(const a of yard.zoneActors)assert.ok(open.cells.includes(open.at(a)),a.id)
assert.equal(new Set(yard.zoneActors.map(a=>open.at(a))).size,23)
// Retire the west crossing only. Keep every other street border
// contiguous with clear return and fallback positions.
const links=plan.exits.filter(e=>e.crossing&&e.crossing!=='action')
const exits=links.map(e=>({id:e.id,to:e.to,kind:'town'}))
exits.push({id:'world',kind:'world'})
const gates=new Map(links.map(e=>[e.to,point(closed,e.cell)]))
const grids=sections(closed,cityEdges(plan,exits,gates))
assert.equal(grids.length,4)
const busy=W.occupancy(closed,[...plan.actors,...yard.zoneActors,W.hex(plan,118,167)])
const reach=W.paths(point(closed,[121,155]),{occupied:busy}).cost
const edge=new Set(grids.flatMap(e=>e.tiles))
for(const grid of grids){
  assert.ok(grid.tiles.length>=20&&grid.tiles.every(c=>reach.has(c)))
  const part=new Set(grid.tiles),seen=new Set([grid.tiles[0]])
  for(const c of seen)for(const n of c.near)if(part.has(n))seen.add(n)
  assert.equal(seen.size,part.size)
  const arrival=inside(closed,grids,grid,busy)
  const other=inside(closed,grids,grid,new Set([...busy,arrival]))
  assert.ok(arrival!==other&&[arrival,other].every(c=>reach.has(c)&&!edge.has(c)))
  console.log('PASS',grid.to||'world',grid.tiles.length,'return + blocked landing')
}
yard.selectRoster(false)
assert.equal(yard.zoneActors.length,0)
