import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fittingNotes} from './fitting-check.mjs'
import * as W from './world.mjs'
import * as B from './construction.mjs'
import {shelf,recover,selectSource} from './recovered.mjs'
import {index} from './source-index.mjs'
import {kitX,kitY} from './survey/grid.mjs'

const read=file=>JSON.parse(readFileSync(join(process.argv[2],file+'.json')))
const kit=read('catalog')
kit.pieces.push(...read('survey/pieces'))
const reg=W.prototypes(kit)
let reads=0,parts=0,tiles=0,doors=0
const library=shelf(reg,site=>{reads++;return read('survey/sites/survey-'+site)},index)
const list=library.items
assert.equal(new Set(list.map(s=>s.id)).size,list.length)
await Promise.all([library.resolve(list[0]),library.resolve(list[0])])
assert.equal(reads,1)
const signatures=new Set()
for(const s of [...list].sort((a,b)=>a.site.localeCompare(b.site))){
  const d=await library.resolve(s)
  const floor=await library.floor(s),src=selectSource(s,floor)
  const ids=new Set(src.map(o=>o.id))
  assert.equal(ids.size,s.count,s.id)
  assert(d.objects.length>=2&&d.objects.length<=500)
  const layout=JSON.stringify(d.objects.map(o=>[o.proto,o.x-d.objects[0].x,o.y-d.objects[0].y,o.offset]))
  assert(!signatures.has(layout),s.id)
  signatures.add(layout)
  assert(!recover(s,{...floor,objects:src.slice(1)},reg))
  assert(!recover(s,{...floor,elevation:floor.elevation+1},reg))
  const partial=new Map(reg)
  partial.delete(src.at(-1).proto)
  assert(!recover(s,floor,partial))
  const m=W.blank(reg,4096,2048)
  m.spatial=1;m.spawn=[2,6]
  const a=B.assemblyParts(m,reg,d)
  const center=k=>(Math.min(...a.map(o=>o[k]))+Math.max(...a.map(o=>o[k])))/2
  for(const x of [980,3100])B.instance(m,reg,d,{x:x-center('x'),y:1040-center('y')})
  assert.equal(new Set(m.objects.map(o=>o.id)).size,s.count*2)
  const clone=W.decode(W.encode(m,reg),reg)
  assert.deepEqual(clone,m)
  const intact=fittingNotes(m,reg,[d]).filter(n=>n.physical)
  assert.equal(intact.length,0,s.id)
  const broken={...m,objects:m.objects.slice(1)}
  assert(fittingNotes(broken,reg,[d]).some(n=>n.physical&&n.text.includes('incomplete')),s.id)
  const scene=W.compile(m,reg)
  assert(scene.start)
  assert.equal(scene.roofCells.size,2*d.floor.length,s.id)
  for(const [i,o] of m.objects.slice(0,s.count).entries()){
    const e=scene.ids.get(o.id),p=W.describe(src[i],reg,floor)
    assert(!(o.action||o.counter||o.container||o.script||o.exit||ids.has(o.id)))
    assert.equal(e.solid,p.solid)
    assert.equal(e.sight,p.sight)
    assert.equal(o.proto,src[i].proto)
    assert(Math.abs((o.x-m.objects[0].x)*kitX-(src[i].x-src[0].x))<.001)
    assert(Math.abs((o.y-m.objects[0].y)*kitY-(src[i].y-src[0].y))<.001)
    if(o.door){
      assert.deepEqual(o.door.open,!!src[i].door.open)
      assert(W.approach(scene,o),s.id)
      const opened=W.changeDoor(scene,o.id,!o.door.open)
      assert.notEqual(opened.ids.get(o.id).solid,e.solid)
      assert.equal(opened.ids.get(m.objects[i+s.count].id).solid,e.solid)
      if(d.perimeter)assert(opened.islands.length<scene.islands.length,s.id)
      doors++
    }
  }
  clone.objects[0].x+=16
  assert.equal(W.decode(W.encode(clone,reg),reg).objects[0].x,m.objects[0].x+16)
  assert.notEqual(m.objects[0].bundle,m.objects[s.count].bundle)
  parts+=s.count;tiles+=d.floor.length
  console.log('verified',s.id,s.count,d.floor.length)
}
console.log({templates:list.length,parts,tiles,doors,reads})
