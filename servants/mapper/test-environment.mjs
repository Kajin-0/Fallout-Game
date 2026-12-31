import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {groups,prepare,place,demonstrate} from './environment/library.mjs'
import {adjustGround} from './environment/edit.mjs'
import {layout} from './environment/shapes.mjs'
assert.equal(new Set(groups.map(d=>d.id)).size,groups.length)
for(const d of groups){
  for(const seed of [0,1,24,49,0xffffffff]){
    const plan=layout(d,seed)
    assert.deepEqual(plan,layout(d,seed))
    assert(plan.length>=2&&plan.every(p=>p.art&&Number.isInteger(p.r)&&Number.isInteger(p.q)))
  }
  assert.throws(()=>layout(d,-1))
}
console.log('PASS deterministic axial plans',groups.length)
if(process.argv[2]){
  const read=f=>JSON.parse(fs.readFileSync(join(process.argv[2],f+'.json')))
  const kit=read('catalog')
  kit.pieces.push(...read('survey/pieces'))
  const reg=W.prototypes(kit)
  const level=d=>read('survey/sites/survey-'+d.site).maps.find(m=>m.elevation===d.level)
  const source=level(groups[0]),prepareFirst=m=>prepare(reg,groups[0].id,m)
  assert.throws(()=>prepareFirst({...source,district:'other'}))
  assert.throws(()=>prepareFirst({...source,objects:source.objects.slice(1)}))
  const a=prepareFirst(source),plan=a.generate(0),map=a.bed(0)
  const obj=plan.objects[0],center=W.project(map,...W.unproject(map,a.focus).map(Math.round))
  const cell=W.hexAt(map,{x:obj.x+center.x,y:obj.y+center.y})
  for(const field of ['keep','route']){
    const copy=structuredClone(map)
    assert.throws(()=>place(map,reg,plan,center,{[field]:[[cell.col,cell.row]]}))
    assert.deepEqual(map,copy)
  }
  const first=place(map,reg,plan,center)
  assert.throws(()=>place(map,reg,plan,center))
  const moved=structuredClone(map)
  for(const o of moved.objects){o.x+=252;o.y-=64}
  adjustGround(map,moved,reg)
  assert.deepEqual(moved.objects.map(o=>o.id),map.objects.map(o=>o.id))
  for(const [k] of first.tiles)assert.equal(moved.terrain[k],a.bed(0).terrain[k])
  for(const d of groups){
    const recipe=prepare(reg,d.id,level(d))
    const {root,placed}=demonstrate(reg,recipe,24)
    assert.deepEqual(X.decode(X.encode(root,reg),reg),root)
    assert.equal(placed.objects.length,root.maps[0].objects.filter(o=>o.prefab?.source==='env-'+d.id).length)
    assert(W.compilePlay(root.maps[0],reg).start)
  }
  console.log('PASS verified source, refusal, movement and project round trips')
}
