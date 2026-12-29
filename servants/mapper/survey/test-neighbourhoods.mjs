// node survey/test-neighbourhoods.mjs /path/to/verified/kit
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../world.mjs'
import {edition} from './edition.mjs'
import {beforeStreets} from './neighbourhoods.mjs'
import {relocateField} from './addresses.mjs'
import {destination} from '../zone.mjs'
import {street} from './thresholds.mjs'
import {clearance} from '../frontier/apron.mjs'
import {migrateLot} from '../frontier/districts/doors.mjs'

globalThis.window=globalThis
await import('../../data/npcs.js')
await import('../../data/zones.js')
const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const catalog=read('catalog'),reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(read('survey/pieces'))})
const stock=read('charter-'+catalog.charterHash),patch=read('survey/bound')
const root=edition(stock,reg,patch)
assert.equal(edition(stock,reg,patch,root),root)
const at=(...ids)=>ids.map(id=>root.maps.find(m=>m.id===id))
const [meter,harp,processing,stacks]=at('meter','harp','processing-apron','stacks')
const has=(m,id)=>m.objects.some(o=>o.id===id)
assert(!has(meter,'bath-basin')&&!has(harp,'wash-2-stack'))
for(const id of ['fork','heaps','sort','gallery','outer-court','citizens','plaza','medbay']){
  const [m]=at(id)
  assert(m.survey&&!m.objects.some(o=>o.id.startsWith('ld-')))
}
const list=root.maps.filter(m=>beforeStreets(m)!==m||m.objects.some(o=>o.id.startsWith('ld-')))
let lost=0,links=0
for(const m of list){
  const original=stock.maps.find(p=>p.id===m.id)
  assert(!m.survey)
  const scene=W.compile(m,reg)
  const lids=new Set()
  for(const {o} of scene.roofs){
    const k=W.address(m,o)
    assert(!lids.has(k),m.id+' double roof '+k)
    lids.add(k)
    if(o.id.startsWith('ld-'))assert.equal(o.foundation.material,m.terrain[k])
  }
  if(m.district){
    if(m===processing)clearance(scene,SERVANTS_ZONES[m.district],0,SERVANTS_NPCS)
    if(m===processing||m===stacks){
      for(const door of m.objects.filter(o=>o.door)){
        const t=W.compile(structuredClone(m),reg),pt=destination(t.ids.get(door.id))
        const closed=W.changeDoor(t,door.id,false)
        for(const channel of ['move','shot']){
          const crosses=s=>s.trace({...pt,y:pt.y-26},{...pt,y:pt.y+26},channel)
          assert(!crosses(scene)&&crosses(closed),door.id)
        }
        assert(!closed.cells.some(c=>closed.roofCells.get(W.roomAddress(m,c))===door.group),door.id)
        assert.equal(W.changeDoor(closed,door.id,true).cells.length,scene.cells.length)
      }
      const wall=scene.entries.find(e=>e.o.id.startsWith('ld-')&&e.p.axis)
      const rec={story:{tomaSaved:true},drops:[{...wall.anchor,zoneId:m.district,id:'ledger',qty:1}]}
      assert.deepEqual(migrateLot(rec,m.district,scene),['drops'])
      assert.deepEqual(migrateLot(rec,m.district,scene),[])
      assert.equal(rec.drops[0].qty,1)
    }
    continue
  }
  const old=beforeStreets(m)
  assert.notEqual(old,m)
  for(const k of ['actors','triggers','exits','spawn','boundary','origin'])assert.deepEqual(m[k],old[k],m.id+' '+k)
  assert.deepEqual(m.exits.map(e=>e.id),original.exits.map(e=>e.id))
  const branch=p=>p.objects.filter(o=>o.door||o.examine||o.action||o.container||o.landmark||o.effectFlag||o.effectUnless)
  const expected=structuredClone(branch(old))
  if(m.id==='meter'){
    expected.find(o=>o.id==='thread').y=1292
    const door=expected.find(o=>o.id==='bath-front-2')
    assert.equal(door.proto,'shutter-door')
    assert.deepEqual(door.door,{open:true})
    door.proto='frame'
    door.door.leaf='staff-door-u'
    const target=destination(scene.ids.get(door.id))
    const closed=W.changeDoor(W.compile(structuredClone(m),reg),door.id,false)
    const reopened=W.changeDoor(closed,door.id,true)
    for(const channel of ['move','shot']){
      const blocked=s=>s.trace({...target,y:target.y-26},{...target,y:target.y+26},channel)
      assert(!blocked(scene)&&blocked(closed)&&!blocked(reopened),channel)
    }
  }
  assert.deepEqual(branch(m),expected,m.id+' functional change')
  const {open,occupied,from}=street(m,reg)
  for(const e of open.groundObjects)if(e.o.examine||e.o.action||e.o.container){
    assert(W.approach(open,destination(e),open.start,occupied,from),m.id+' '+e.o.id)
    links++
  }
  const prior=W.compile(old,reg)
  const missing=prior.cells.filter(c=>!scene.at(c))
  for(const c of missing){
    const candidates=[...W.paths(c,{limit:6}).cost.keys()].map(p=>scene.at(p))
    assert(candidates.some(p=>p?.near.length&&!m.exits.some(e=>String(e.cell)===p.col+','+p.row)),m.id)
  }
  lost+=missing.length
  if(missing.length){
    const start=missing[0]
    const region={actors:{dead:{dead:true,x:start.x,y:start.y}},doors:{}}
    const saved={visit:{here:m.id,regions:{[m.id]:region}},at:{cell:[start.col,start.row]}}
    const twin=structuredClone(saved)
    for(const f of [saved,twin]){
      assert.equal(relocateField(f,m,reg),1)
      assert.equal(relocateField(f,m,reg),0)
      assert(scene.byHex.get(String(f.at.cell)))
      assert.equal(f.visit.regions[m.id].actors.dead.x,start.x)
    }
    assert.deepEqual(saved,twin)
  }
}
assert(list.includes(processing)&&list.includes(stacks)&&list.includes(meter)&&list.includes(harp))
console.log({maps:list.length,fieldTargets:links,oldCellsWithNewObstructions:lost})
