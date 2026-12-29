import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import * as B from './construction.mjs'
import * as D from './drafting.mjs'
import {examples,recover,studies} from './recovered.mjs'
import {kitX,kitY} from './survey/grid.mjs'

const json=n=>JSON.parse(readFileSync(join(process.argv[2],n+'.json')))
const load=n=>json('survey/sites/survey-'+n)
const kit=json('catalog')
kit.pieces.push(...json('survey/pieces'))
const reg=W.prototypes(kit)
const {sets,missing}=await examples(reg,load)
assert.deepEqual(missing,[])
assert.equal(sets.length,studies.length)
assert.equal((await examples(reg,()=>null)).sets.length,0)
for(const d of sets){
  const {study}=d,m=load(study.site).maps[study.level]
  const partial=new Map(reg)
  partial.delete(d.objects[0].proto)
  assert(!recover(study,m,partial))
  const map=W.blank(reg,3000,1600)
  map.spatial=1
  map.spawn=[2,6]
  const before=structuredClone(map.terrain)
  const a=B.instance(map,reg,d,{x:675,y:533}),b=B.instance(map,reg,d,{x:1880,y:689})
  assert.equal(new Set(map.objects.map(o=>o.id)).size,2*study.count)
  assert.notEqual(a.instance,b.instance)
  const restored=W.decode(W.encode(map,reg),reg)
  assert.deepEqual(restored,map)
  const scene=W.compile(restored,reg)
  assert(scene.start)
  assert(scene.denied.length)
  for(const [i,o] of a.objects.entries()){
    assert(!(o.action||o.container||o.counter||o.detail||o.script))
    const e=scene.ids.get(o.id),orig=W.describe(d.objects[i],reg,m)
    assert.equal(e.solid,orig.solid)
    assert.equal(e.sight,orig.sight)
    assert(Math.abs(e.rect.w*kitX-orig.rect.w)<.001)
    assert(Math.abs(e.rect.h*kitY-orig.rect.h)<.001)
    assert(Math.abs((o.x-a.objects[0].x)*kitX-(d.objects[i].x-d.objects[0].x))<.001)
    assert(Math.abs((o.y-a.objects[0].y)*kitY-(d.objects[i].y-d.objects[0].y))<.001)
  }
  const entries=a.objects.map(o=>scene.ids.get(o.id)),anchor=entries[0]
  const moved=D.move(scene,entries,anchor,{x:anchor.o.x+96,y:anchor.o.y-24},true,1)
  assert(moved.every((o,i)=>o.x===a.objects[i].x+96&&o.y===a.objects[i].y-24))
  if(study.roof){
    assert.equal(new Set(scene.roofCells.values()).size,2)
    assert.equal(scene.roofCells.size,30)
    assert(a.objects.every(o=>!o.foundation||o.foundation.under===before[W.address(map,o)]))
    const door=a.objects.find(o=>o.door)
    assert(scene.ids.get(door.id).solid)
    assert(W.approach(scene,door))
    const opened=W.changeDoor(scene,door.id,true)
    assert(!opened.ids.get(door.id).solid)
    assert(opened.islands.length+5<scene.islands.length,"Opening the door must admit the player")
    assert(scene.ids.get(b.objects.find(o=>o.door).id).solid)
  }
  console.log(study.name,study.count,'parts',scene.denied.length,'blocked cells')
}

const {fittingNotes}=await import('./fitting-check.mjs')
const line=sets.find(d=>d.id==='study-line'),yard=W.blank(reg,3000,1600)
const pipe=B.instance(yard,reg,line,{x:950,y:510}).objects
assert.deepEqual(fittingNotes(yard,reg,sets),[])
pipe[5].x+=20
assert.equal(fittingNotes(yard,reg,sets)[0].id,pipe[5].id)
pipe[5].x-=20
pipe[5].proto=pipe.find(o=>o.proto!==pipe[5].proto).proto
assert.match(fittingNotes(yard,reg,sets)[0].text,/facing/)
yard.objects.pop()
assert.match(fittingNotes(yard,reg)[0].text,/incomplete/)
const legacy={objects:['shirt-pole','empty-box','half-washstand','feed-pipe','book','collector'].map((proto,i)=>({id:'p'+i,proto,x:300*i,y:300,offset:[0,-25]}))}
const snapshot=structuredClone(legacy)
assert.equal(fittingNotes(legacy,reg).length,6)
assert.deepEqual(legacy,snapshot)
legacy.objects.push({proto:'stonework',x:600,y:302},{proto:'office-correspondence-desk',x:1200,y:302})
assert.equal(fittingNotes(legacy,reg).length,4)
assert.deepEqual(fittingNotes(load('vctydwtn').maps[0],reg,sets),[])
assert.match(fittingNotes(legacy,reg).find(n=>n.id==='p5').text,/clipped/)
