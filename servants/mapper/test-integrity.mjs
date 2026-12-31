// Run with an installed private kit. No private images or save data in fixtures.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {streetMap} from './frontier/districts/work-street.mjs'
import {courtPlan} from './frontier/districts/buildings.mjs'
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
for(const id of ['meter','annex','service','processing-apron','dressings','assignments']){
  const m=page(id),notes=integrityNotes(m,reg)
  assert.deepEqual(notes.filter(n=>n.physical),[],id)
  assert.deepEqual(JSON.parse(JSON.stringify(m)).objects.map(o=>o.id),m.objects.map(o=>o.id))
}
// Verify the actual working street and the safe import point.
assert(!page('stacks'))
const housing=W.compile(courtPlan(streetMap(page('outer-court'))),reg)
const reachable=new Set(housing.cells)
for(const pin of ['107,174','108,174','130,162','121,155','126,157','129,154']){
  assert(reachable.has(housing.byHex.get(pin)),'Disconnected tenement approach at '+pin)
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

// Exercise the same checks used by CLI validate and the workbench.
import {audit} from './project.mjs'
import {reviewPlacements} from './placement-review.mjs'
const yard=W.newLocation(reg)
const item=(id,proto,more={})=>({id,proto,x:430,y:404,...more})
const review=(...objects)=>reviewPlacements(W.compile({...yard,objects},reg))
const fail=(o,reason)=>assert(review(o).some(m=>m.includes(o.id)&&m.includes(reason)),o.id)
const stake=item('wash-post','shirt-pole')
fail(stake,'STAKE02')
assert(audit({...yard,objects:[stake]},reg).errors.some(m=>m.includes('STAKE02')))
fail(item('wash-tub','basin'),'URINAL1')
fail(item('folder','receipt',{scale:.54,offset:[-50,-47],solid:false}),'ENCL48')
fail(item('water','twins'),'WEED15')
fail(item('notices','yellow-board'),'YIELD2')
fail(item('service-sign','yellow-board'),'YIELD2')
fail(item('support','lean-to'),'WDBEAM09')
fail(item('line','hose'),'AWIRE')
fail(item('gauge','gauge-post'),'PAC4000')
fail(item('seat','hall-bench'),'MEDTBL10')
fail(item('wick','oil-light'),'WLAMP1')
fail(item('till','register',{offset:[0,-72]}),'ACOMP')
fail(item('intake-screen','crt',{offset:[0,-65],solid:false}),'COMP3')
fail(item('loose','sv-s406-404'),'MDESK1')
assert.deepEqual(review({...stake,purpose:'Execution site, impaled body',review:'Verified original scene'}),[])
assert.deepEqual(review(item('warning','yellow-board',{purpose:'Road sign'})),[])
assert.deepEqual(review(item('stores','twins',{purpose:'Barrels'})),[])
const table=item('counter','clean-steel-desk',{solid:true,bundle:'orders'})
const ledger=item('ledger','book',{solid:false,bundle:'orders',offset:[0,-66]})
assert.deepEqual(review(table,ledger),[])
for(const drift of [{depth:1},{cutaway:true},{offset:[120,-66]},{offset:[0,-220]},{bundle:'elsewhere'}])
  assert(review(table,{...ledger,...drift}).some(m=>m.includes('worktop')))
assert(review({...table,proto:'drum'},ledger).length)
assert(review(table,item('second','receipt',{solid:false,bundle:'orders',offset:[0,-65]})).length)
const prior={...yard,objects:[stake]}
assert.deepEqual(reviewPlacements(W.compile(prior,reg),prior),[])
assert(reviewPlacements(W.compile({...yard,objects:[{...stake,x:514}]},reg),prior).length)
console.log('PASS placement diagnostics, register aliases, support, historical and deliberate uses')
const renamed=new Map(reg)
renamed.set('laundry-post',Object.freeze({...reg.get('shirt-pole'),id:'laundry-post',projectArt:'art/scenery/stake02.frm'}))
assert(audit({...yard,objects:[item('new','laundry-post')]},renamed).errors.some(m=>m.includes('STAKE02')))
const backing=item('wall','rust')
const fitted=item('sanitary','basin',{purpose:'Washroom urinal',backing:'wall'})
assert.deepEqual(review(backing,fitted),[])
assert(review(backing,{...fitted,cutaway:true}).length)
assert(review(backing,{...fitted,x:1000}).length)
