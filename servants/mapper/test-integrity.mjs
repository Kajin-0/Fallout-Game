// Run with an installed private kit. No private images or save data in fixtures.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import {identify,placement,recommended} from './piece-use.mjs'
import {fittingNotes} from './fitting-check.mjs'
import {integrityNotes,pinMargin} from './clearance.mjs'
import {edition} from './survey/edition.mjs'
import {kitX,kitY} from './survey/grid.mjs'
import {fitStations} from './survey/stations.mjs'

const read=n=>JSON.parse(readFileSync(join(process.argv[2],n+'.json')))
const kit=read('catalog'),reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const stock=read('charter-'+kit.charterHash),patch=read('survey/bound')
const root=edition(stock,reg,patch),page=k=>root.maps.find(m=>m.id===k)
const obj=(m,k)=>page(m).objects.find(o=>o.id===k)
const codes=(...objects)=>integrityNotes({objects},reg).map(f=>f.code)
const bath=obj('meter','bath-shelf')
const screen={id:'end',proto:'rust',x:657,y:795}
const margin=(a,b)=>pinMargin(...[a,b].map(o=>W.describe(o,reg,{}).shapes[0]))
assert(margin(bath,screen)<-10)
assert.deepEqual(codes(bath,screen),['WALL_PRINT'])
assert(margin(bath,obj('meter','ld-screen-2'))>45)
assert.equal(bath.container,true)
assert(!obj('meter','cooling-head'))
assert.equal(obj('meter','count').action.dialogue,'g-count')
assert.equal(obj('meter','column-1').proto,'rotary-pump')
assert.equal(obj('return','brake-stand').proto,'low-table')
assert.equal(obj('school','kid-cold').action.dialogue,'job-school-kid-cold')
assert.equal(obj('school','kid-cold').proto,'office')
for(const id of ['meter','school','harp','return','lab','gardens','dressings']){
  assert(!page(id).objects.some(o=>['paired-pressure-gauges','clean-desk','workshop-sidelights'].includes(o.proto)),id)
}
for(const id of ['meter','annex','service','stacks','processing-apron','dressings','assignments']){
  const m=page(id),notes=integrityNotes(m,reg)
  assert.deepEqual(notes.filter(n=>n.physical),[],id)
  assert.deepEqual(JSON.parse(JSON.stringify(m)).objects.map(o=>o.id),m.objects.map(o=>o.id))
}
// A valid hex alone does not prove that an old save can leave the bay.
// Compare the spawn component, including the narrow corner behind the table.
const stacks=W.compile(page('stacks'),reg)
const reachable=new Set(stacks.cells)
for(const pin of ['31,11','32,12','31,13','32,13','32,14','32,15']){
  assert(reachable.has(stacks.byHex.get(pin)),'Disconnected cutting room at '+pin)
}
const bad={id:'sample',proto:'crt',x:839,y:329,scale:.91}
const floor={id:'other',proto:'console-back',x:851,y:355}
assert.deepEqual(codes(bad,floor),['NO_BACKING','FRAME_SCALE','DOUBLE_CONSOLE'])
assert.deepEqual(fittingNotes({objects:[{...bad,scale:2},{...floor,proto:'grey-cage'}]},reg),[])
assert.deepEqual(codes({...floor,proto:'clean-desk'}),['DOCK_ROLE'])
assert.deepEqual(codes({...floor,proto:'signal-stack'}),['MISSING_MATE'])
assert.deepEqual(codes({...floor,proto:'vent-stack',onRoof:true}),['ROOF_ROLE'])
assert.deepEqual(codes({...floor,proto:'vent-stack'}),[])
assert.deepEqual(codes({...floor,proto:'paired-pressure-gauges'}),['NO_BACKING'])
const original={id:'annex',objects:[bad],survey:true}
assert.deepEqual(integrityNotes(original,reg),[])
assert.equal(fitStations(original,reg),original)
const monitor=W.describe({x:100,y:100,proto:'sv-s92-13'},reg,{survey:true})
assert.deepEqual([monitor.rect.w/kitX,monitor.rect.h/kitY],placement.crt.slice(2))
for(const [m,key,counter] of [['annex','at-console','console'],['service','at-maint-terminal','maintTerminal']]){
  const o=obj(m,key),e=W.describe(o,reg,page(m))
  assert.equal(o.counter,counter)
  assert.equal(e.solid,false)
  assert.equal(e.rect.w,96)
  assert(Math.abs(e.rect.h-150)<5)
  assert(!integrityNotes(page(m),reg).some(f=>f.id===key))
}
const label=reg.get('paired-pressure-gauges').label
identify(reg)
assert(reg.get('paired-pressure-gauges').tags.includes(label))
assert(reg.get('paired-pressure-gauges').tags.includes('VCWIND01'))
assert(!recommended('clean-desk')&&!recommended('clad-extractor'))
console.log('Verified wet screen, station bindings, controls, normalized frame sizes and positive/negative advisory cases')
