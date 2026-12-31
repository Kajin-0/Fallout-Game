// Native ward floor plans on a prepared private kit, without the browser.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../world.mjs'
import {destination} from '../zone.mjs'
import {migrateLot,shift} from '../frontier/districts/doors.mjs'
import {clearance} from '../frontier/apron.mjs'
import {serviceWard} from './intake.mjs'

globalThis.window=globalThis
await import('../../data/npcs.js')
await import('../../data/zones.js')
const read=file=>JSON.parse(readFileSync(join(process.argv[2],file+'.json')))
const kit=read('catalog')
const reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const stock=read('charter-'+kit.charterHash)
const picked=stock.maps.filter(m=>m.district==='processingGate')
assert.equal(picked.length,1)
assert(!stock.maps.some(m=>m.district==='stacksTenements'))
// The four connected door graphs and all posts are checked on the actual same-map plan.
await import('../test-court-buildings.mjs')
for(const original of picked){
  const id=original.district
  const map=serviceWard(original,reg)
  const copy=JSON.parse(JSON.stringify(map))
  W.validate(copy,reg)
  const scene=W.compile(copy,reg)
  // The clerk and attendant routes are live stations, not charter
  // actors. A perfectly reachable desk can still block the clerk.
  if(id==='processingGate')clearance(scene,SERVANTS_ZONES[id],0,SERVANTS_NPCS)
  for(const e of scene.roofs){
    if(/^(bunk-eave|repair-eave|sitting-|store-)/.test(e.o.id))
      assert(!['records','eight','eleven','twelve'].includes(e.group),e.o.id)
  }
  const occupied=W.occupancy(scene,map.actors)
  const tree=W.paths(scene.start,{occupied})
  for(const a of map.actors){
    assert(scene.cells.includes(scene.at(a)),a.id)
    if(a.patrol)assert(shift(scene,a).length,a.id)
    assert(W.approach(scene,a,scene.start,occupied,tree),a.id)
  }
  for(const e of map.exits)assert(tree.prev.has(scene.at(W.hex(map,...e.cell))),e.id)
  // Preserve the inspection bindings on existing belongings as well
  // as active counters. No new loot or exit can be introduced here.
  assert.deepEqual(map.exits,original.exits)
  const contents=m=>m.objects.filter(o=>o.container).map(o=>o.id).sort()
  assert.deepEqual(contents(map),contents(original))
  for(const o of original.objects){
    if(!o.counter&&!o.examine&&!o.detail&&!o.door)continue
    const entry=scene.ids.get(o.id)
    assert(entry,o.id)
    for(const k of ['counter','examine','detail'])assert.equal(entry.o[k],o[k],o.id)
  }
  const doors=scene.entries.filter(e=>e.o.door)
  assert.equal(doors.length,1)
  for(const entry of scene.entries){
    const o=entry.o
    if(o.door||o.examine)
      assert(W.approach(scene,destination(entry),scene.start,occupied,tree),o.id)
  }
  for(const e of doors){
    const {group,id:key}=e.o
    const inside=scene.cells.filter(c=>scene.roofCells.get(W.roomAddress(map,c))===group)
    assert(inside.length>15&&inside.some(c=>tree.prev.has(c)),key)
    const closed=W.changeDoor(W.compile(structuredClone(map),reg),key,false)
    const point=destination(e)
    for(const channel of ['move','shot']){
      const line=scene=>scene.trace({...point,y:point.y-26},{...point,y:point.y+26},channel)
      assert(!line(scene),key+' open '+channel)
      assert(line(closed),key+' shut '+channel)
    }
    assert(!closed.cells.some(c=>closed.roofCells.get(W.roomAddress(map,c))===group),key+' leaks')
    for(const other of doors)if(other!==e)
      assert(closed.cells.some(c=>closed.roofCells.get(W.roomAddress(map,c))===other.o.group))
    assert.equal(W.changeDoor(closed,key,true).cells.length,scene.cells.length)
  }
  // Old positions on the new walls are settled once. Neither the item
  // nor the verdict nor the state of an unrelated door may be reset.
  const wall=scene.entries.find(e=>e.dx&&!e.o.door&&e.group===doors[0].o.group)
  const pos={...wall.anchor,zoneId:id}
  const record={story:{districtGrid:{[id]:true},cityDoors:{'stacksTenements/twelve-porch':false},
    tomaSaved:true},drops:[{...pos,id:'ledger',qty:1,cellIdx:5}],traps:[{...pos,armed:true}],
    companion:{...pos,waitingZone:id},npcCombat:{loss:{...pos,id:'loss',dead:true,hp:0}}}
  const story=structuredClone(record.story)
  const twin=structuredClone(record)
  for(const save of [record,twin]){
    const moved=migrateLot(save,id,scene)
    assert.deepEqual(moved.sort(),['companion','drops','loss','traps'])
    assert.deepEqual(migrateLot(save,id,scene),[])
    assert.deepEqual(save.story,story)
    assert.equal(save.drops.length,1)
    assert.equal(save.drops[0].qty,1)
    assert(save.traps[0].armed&&save.npcCombat.loss.dead)
    for(const t of [save.drops[0],save.traps[0],save.companion,save.npcCombat.loss])
      assert(scene.cells.includes(scene.at(t))&&!W.blocker(scene.solids,t))
  }
  assert.deepEqual(record,twin)
  console.log(id,doors.map(e=>e.o.id),'access, shot lines, patrols, door separation and migration passed')
}
