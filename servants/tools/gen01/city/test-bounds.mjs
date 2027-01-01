// Synthetic checks without a private kit.
import assert from 'node:assert/strict'
import {defaults,effective,stops,validateFitting,workSide} from '../../../mapper/survey/furniture.mjs'
import {lattice} from '../../../mapper/survey/grid.mjs'
import {reconcile,face} from '../../../mapper/environment/faces.mjs'
import {frontage} from '../../../mapper/road-grids.mjs'
import * as W from '../../../mapper/world.mjs'

const m={hexY:0,origin:[327,3589],survey:{pins:[[11,10]]},terrain:{},streetBounds:[28,33,69,74]}
const o={proto:'desk',solid:true,x:75+840,y:320,fitting:defaults('desk',[[84,0],[42,32]],[42,32])}
const p={survey:true,layer:'props'}
const mask=()=>lattice(m,[{o,p,solid:true,flags:{move:true}}]).blocked
validateFitting(o,p,m)
assert.deepEqual(stops(o),[[11,10],[10,11]])
assert.equal(mask().size,3,'Shared stop must not stack')
o.x+=42
o.y+=32
assert.deepEqual(stops(o),[[11,11],[11,12]])
assert(mask().has('11,10'),'Wall contact travels with floor')
assert(!mask().has('10,10'),'Old pin did not clear')
o.fitting.override={faces:[[-84,0]],stops:[...o.fitting.base.stops,[0,64]]}
validateFitting(o,p,m)
assert(workSide(o,{x:o.x-84,y:o.y})&&!workSide(o,{x:o.x+84,y:o.y}))
assert.equal(stops(o).length,3)
delete o.fitting.override
assert.deepEqual(effective(o),o.fitting.base)
for(const bad of [{orientation:2},{override:{faces:[[0,0]]}},{override:{stops:[]}},{override:{bearing:[0,64]}}])
  assert.throws(()=>validateFitting({...o,fitting:{...o.fitting,...bad}},p,m),/Furnishing/)
for(const side of ['N','S'])for(const turn of [0,9]){
  const a=frontage(m,side,{span:23,offset:3,turn,inset:6})
  assert.equal(new Set(a.grid.map(String)).size,23)
  assert(!a.grid.some(h=>String(h)===String(a.landing)))
  const cells=a.grid.map(h=>W.hex(m,...h))
  for(let i=1;i<cells.length;i++)assert.equal(W.hexDistance(cells[i-1],cells[i]),1)
}
const reg=new Map(['edg2002','edg5003','edg4000','edg6010','edg6009'].map(k=>
  [k,{layer:'terrain',survey:true,tags:['survey','tiles',k]}]))
const field={terrain:{'1,1':'edg2002','1,2':'edg5003'}}
assert.equal(reconcile(field,reg,()=>false),0)
assert.equal(reconcile(field,reg,k=>k==='1,1'),1)
assert.equal(field.terrain['1,2'],'edg5003')
assert(face(field.terrain['1,1'],1)*face(field.terrain['1,2'],3)>=0)
assert.equal(reconcile(field,reg,()=>true),0)
console.log('Local movement, wall sharing, odd rows, faces, reset, fronts and fixed seams passed')
