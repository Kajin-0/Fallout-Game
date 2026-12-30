// Node only. Synthetic prototypes exercise the contract without the private kit.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'

const sample = (id,layer,extra={}) => ({id, layer, width:96, pixels:[192,400],
  foot:[], pivot:[.5,1], tags:[], ...extra})
const reg = W.prototypes({id:'turnout',version:1,pieces:[
  sample('loam','terrain'), sample('pad','terrain'),
  sample('fence','walls',{axis:'u',span:2,tags:['fence']}),
  sample('door','walls',{axis:'u',span:2,opening:[.25,.75]}),
  sample('stone','props',{foot:[24,16]}), sample('rib','roof')
]})
let groups=0
function test(label, fn) {
  fn()
  console.log('PASS',label)
  groups++
}

const map = W.blank(reg)
let maxError=0, cases=0
test('projection, inverse, zoom about cursor and negative tiles', () => {
  for (const u of [-8,-1,0,1.25,17.8]) for (const v of [-4.45,-1,0,.875,9]) {
    for (const z of [-12,0,194]) for (const zoom of [.15,.6,1,2,4]) {
      const p = W.project(map,u,v,z)
      const cam = {x:-128.5,y:241.017,zoom}
      const mouse = W.screen(cam,p)
      const back = W.ground(W.zoomAt(cam,mouse,zoom*1.5),mouse)
      const uv = W.unproject(map,back,z)
      const err=Math.max(Math.abs(u-uv[0]),Math.abs(v-uv[1]),Math.abs(p.x-back.x),Math.abs(p.y-back.y))
      maxError=Math.max(maxError,err)
      assert.ok(err<1e-9)
      assert.deepEqual(W.tileAt(map,back,z),[Math.floor(u),Math.floor(v)])
      cases++
    }
  }
  assert.deepEqual(W.tileAt(map,W.project(map,-.00001,1)),[-1,1])
})

let hexes=0
test('six directions and inverse hex on both row parities', () => {
  for (let i=-18;i<26;i++) for (let r=-18;r<34;r++) {
    const c=W.hex(map,i,r)
    assert.deepEqual(W.hexAt(map,c),c)
    const ns=W.neighbors(map,c)
    assert.equal(new Set(ns.map(n=>n.x+','+n.y)).size,6)
    for (const n of ns) assert.ok(W.neighbors(map,n).some(m=>m.col===i && m.row===r))
    hexes++
  }
})

const wall={id:'west',proto:'fence',x:410,y:414}
const door={id:'opening',proto:'door',x:602,y:366}
const stone={id:'box',proto:'stone',x:915,y:352,annotations:{paint:'blue'}}
map.objects.push(wall,door,stone)
map.extra = {revision:[1,null,2]}
test('local play converts loose art once and preserves its foot, joints and editor document', () => {
  const source=JSON.stringify(map)
  const edit=W.compile(map,reg),live=W.compilePlay(map,reg)
  const a=edit.ids.get('box'),b=live.ids.get('box')
  assert.equal(b.rect.w,a.rect.w*84/64)
  assert(Math.abs(b.rect.h-a.rect.h*32/24)<1e-8)
  for(const k of ['anchor','pivot','shapes','foot'])assert.deepEqual(b[k],a[k])
  for(const id of ['west','opening'])assert.deepEqual(live.ids.get(id).rect,edit.ids.get(id).rect)
  assert.deepEqual(W.compilePlay(live.map,reg).ids.get('box').rect,b.rect)
  for(const mount of [{offset:[2,6]},{scale:.9},{pivot:[.1,.7]}]){
    const o={...stone,...mount}
    assert.deepEqual(W.describe(o,reg,live.map).rect,W.describe(o,reg,map).rect)
  }
  assert.equal(JSON.stringify(map),source)
  assert.deepEqual(W.compile(map,reg).ids.get('box').rect,a.rect)
})

test('solid edges, opening in both directions, sight and independent terrain', () => {
  const g=W.compile(map,reg)
  assert.ok(g.start && g.islands.length===0)
  for (const s of [1,-1]) {
    const a={x:510,y:389-40*s}, b={x:510,y:389+40*s}
    assert.equal(W.blocker(g.solids,a,b),'west')
    assert.equal(W.blocker(g.sight,a,b),null)
    assert.equal(W.blocker(g.solids,{x:698,y:342-40*s},{x:698,y:342+40*s}),null)
    assert.equal(W.blocker(g.solids,{x:610,y:364-40*s},{x:610,y:364+40*s}),'opening')
  }
  assert.equal(W.blocker(g.solids,{x:915+24,y:352}),'box')
  assert.equal(W.blocker(g.solids,{x:410,y:414}),'west')
  assert.equal(W.blocker(g.solids,{x:500,y:414}),null)
  const before=JSON.stringify(g.entries)
  map.terrain['0,0']='pad'
  assert.equal(JSON.stringify(W.compile(map,reg).entries),before)
  for (const c of g.cells) for (const n of c.near) {
    assert.ok(n.near.includes(c))
    assert.equal(W.blocker(g.solids,c,n),null)
  }
})

test('stable IDs, mutable overrides, immutable art and unknown JSON preserved', () => {
  const saved=W.encode(map,reg)
  const next=W.decode(saved,reg)
  assert.equal(W.encode(next,reg),saved)
  assert.deepEqual(next,map)
  next.objects[2].solid=false
  assert.equal(W.blocker(W.compile(next,reg).solids,stone),null)
  assert.equal(W.blocker(W.compile(map,reg).solids,stone),'box')
  assert.deepEqual(next.objects[2].annotations,{paint:'blue'})
  assert.equal(next.objects[2].id,stone.id)
  const variant = new Map(reg)
  variant.set('stone',{...reg.get('stone'),pixels:[768,1600]})
  assert.deepEqual(W.describe(stone,reg).rect,W.describe(stone,variant).rect)
  const p=W.hex(map,...map.spawn)
  next.objects.push(W.instance(next,'stone',p))
  assert.equal(W.compile(next,reg).cells.length,0)
})

test('reject unsupported data before replacing a live document', () => {
  for (const patch of [{version:2},{kit:{id:'unknown'}},{width:1e7},{spawn:[-1,5]},
    {objects:[wall,wall]},{terrain:{'0,1':'door'}},{terrain:{'0,foo':'loam'}},
    {objects:[{...wall,x:null}]},{objects:[{...wall,proto:'missing'}]},
    {objects:[{...wall,offset:[5,1e6]}]},{objects:[{...stone,solid:'yes'}]}]) {
    assert.throws(()=>W.decode(JSON.stringify({...map,...patch}),reg))
  }
  assert.throws(()=>W.decode('broken',reg))
})

console.log(JSON.stringify({groups,cases,maxError,hexes}))
if (process.argv[2]) {
  const kit=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
  for (const file of process.argv.slice(3)) {
    const doc=W.decode(readFileSync(file,'utf8'),kit)
    assert.deepEqual(W.decode(W.encode(doc,kit),kit),doc)
    const start=performance.now()
    const g=W.compile(doc,kit)
    assert.ok(g.start && g.cells.length>1,'Blocked spawn')
    let edges=0
    for (const c of g.cells) for (const n of c.near) {
      assert.ok(n.near.includes(c))
      assert.equal(W.blocker(g.solids,c,n),null)
      edges++
    }
    console.log(JSON.stringify({map:doc.id,ground:Object.keys(doc.terrain).length,objects:doc.objects.length,
      distinct:new Set([...Object.values(doc.terrain),...doc.objects.map(o=>o.proto)]).size,
      cells:g.cells.length,denied:g.denied.length,islands:g.islands.length,edges,checkedMs:performance.now()-start}))
  }
}
