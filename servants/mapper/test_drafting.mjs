// Synthetic geometry, no asset dependencies.
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import * as D from './drafting.mjs'
const sample=(id,layer,options={})=>({id,layer,width:96,pixels:[96,96],
  foot:[],pivot:[.5,1],tags:[],...options})
const reg=W.prototypes({id:W.KIT,version:W.VERSION,pieces:[
  sample('loam','terrain'),sample('rust','terrain'),sample('post','walls',{axis:'u',span:1.5}),
  sample('wire','walls',{axis:'v',span:1,tags:['fence']}),
  sample('lamp','props',{foot:[10,12]}),sample('tin','roof',{width:160,pivot:[.5,.5]})
]})
const doc=W.blank(reg)
const origin=W.project(doc,0,0)
let passed=0
function test(name,fn) {fn();console.log('PASS',name);passed++}
test('A drag across two fractional spans stamps contiguous joints in either direction',()=>{
  for (const sign of [-1,1]) {
    const run=D.wallRun(W.compile(doc,reg),reg.get('post'),origin,W.project(doc,sign*3,0),false,.5)
    assert.deepEqual(run,[origin,W.project(doc,sign*1.5,0),W.project(doc,sign*3,0)])
    if (sign===1) D.stamps(doc,reg,reg.get('post'),run,{group:'test',cutaway:true})
  }
  const scene=W.compile(doc,reg)
  const target=W.project(doc,4.5,0)
  for (const z of [.3,1,3]) {
    const snap=D.place(scene,reg.get('wire'),{x:target.x-1,y:target.y+1},false,z)
    assert.deepEqual(snap,target)
  }
  for (const e of scene.entries) assert.equal(W.blocker(scene.solids,e.anchor),e.o.id)
})
test('Fast and reversed brushes have no holes, roofs replace in place',()=>{
  const p=W.project(doc,.33,.5), end=W.project(doc,6.2,.5)
  const stroke=D.sweep(doc,p,end,1)
  assert.equal(stroke.size,7)
  assert.deepEqual([...stroke.keys()],[...D.sweep(doc,end,p,1).keys()].reverse())
  assert.equal(D.sweep(doc,p,p,3).size,9)
  const roof=D.sweep(doc,{...p,y:p.y-W.ROOF},{...end,y:end.y-W.ROOF},1,W.ROOF)
  assert.deepEqual(stroke,roof)
  const place=()=>D.stamps(doc,reg,reg.get('tin'),[...roof.values()],{group:'test'})
  assert.deepEqual(place(),place())
  assert.equal(W.compile(doc,reg).roofs.length,7)
  assert(!D.roofOverlap(doc,reg))
})
test('Mixed moves retain the roof grid, copies remap room, link and instance IDs',()=>{
  const scene=W.compile(doc,reg)
  const shifted=D.move(scene,scene.entries,scene.entries[0],{x:525,y:381},true,1)
  for (const [i,v] of shifted.entries()) assert.deepEqual([v.x-scene.entries[i].o.x,v.y-scene.entries[i].o.y],W.U)
  const source=doc.objects.map(o=>({...o,bundle:'set-7'}))
  const adjacent=structuredClone(doc)
  const copied=D.duplicate(adjacent,reg,source)
  assert.equal(copied.length,source.length)
  assert(!D.roofOverlap(adjacent,reg))
  const ids=D.duplicate(doc,reg,source,W.project(doc,0,4))
  const batch=doc.objects.filter(o=>ids.includes(o.id))
  assert.equal(batch.length,source.length)
  assert.equal(new Set(batch.map(o=>o.group)).size,1)
  assert.notEqual(batch[0].group,source[0].group)
  assert.equal(new Set(batch.map(o=>o.bundle)).size,1)
  assert.notEqual(batch[0].bundle,source[0].bundle)
  assert(!D.roofOverlap(doc,reg))
  assert.deepEqual(W.decode(W.encode(doc,reg),reg),doc)
})
test('Changing a pivot keeps the image fixed and moves the hit area',()=>{
  const o={id:'lamp-1',proto:'lamp',x:985,y:681,offset:[5,-8],foot:[20,8],slope:.25}
  const first=W.describe(o,reg)
  const updated=D.recenter(first,{x:1001,y:633})
  const second=W.describe(updated,reg)
  assert.deepEqual(first.rect,second.rect)
  assert.equal(second.slope,.25)
  assert(W.contains(second.shapes[0],{x:1017,y:637}))
  assert(!W.contains(second.shapes[0],o))
  assert.throws(()=>D.recenter(first,{x:0,y:0}))
  doc.objects.push(updated)
  for (const extra of [{pivot:[-1,0]},{foot:[260,0]},{slope:2},{bundle:'a/' }]) {
    assert.throws(()=>W.validate({...doc,objects:[{...updated,...extra}]},reg))
  }
})
test('Locks block mixed batch mutations and leave independent layers editable',()=>{
  const next=structuredClone(doc)
  next.objects.at(-1).x++
  next.terrain['0,0']='rust'
  assert(D.lockedChange(doc,next,reg,new Set(['props'])))
  assert(D.lockedChange(doc,next,reg,new Set(['terrain'])))
  assert(!D.lockedChange(doc,next,reg,new Set(['walls','roof'])))
})
test('Cell paths use compiled movement and sight stays independent of movement',()=>{
  const map=W.blank(reg)
  map.spawn=[7,9]
  const a=W.hex(map,7,9), b=W.hex(map,8,9)
  map.objects.push({id:'edge',proto:'wire',x:a.x+10,y:a.y-24})
  const scene=W.compile(map,reg)
  let result=D.trace(scene,D.survey(scene).back,b)
  assert(result.route.length>2 && !result.obstacle)
  for (let i=1;i<result.route.length;i++) assert(result.route[i].near.includes(result.route[i-1]))
  map.objects[0].sight=true
  const blocked=W.compile(map,reg)
  result=D.trace(blocked,D.survey(blocked).back,b)
  assert.equal(result.obstacle,'edge')
  map.objects.push({id:'box',proto:'lamp',x:0,y:0,container:true})
  assert(D.survey(W.compile(map,reg)).warnings.some(w=>w.includes('box')))
})
test('Only raised items over a linked surface share its depth',()=>{
  const map=W.blank(reg)
  map.objects=[
    {id:'base',proto:'lamp',x:560,y:424,bundle:'set-1'},
    {id:'meter',proto:'lamp',x:560,y:420,bundle:'set-1',offset:[0,-28],solid:false},
    {id:'far',proto:'lamp',x:825,y:440,bundle:'set-1',offset:[0,-28],solid:false}
  ]
  const s=W.compile(map,reg)
  assert.equal(s.ids.get('meter').support,s.ids.get('base'))
  assert(!s.ids.get('far').support)
  assert.deepEqual(s.groundObjects.map(e=>e.o.id),['base','meter','far'])
})
console.log('PASS',passed,'drafting checks')
