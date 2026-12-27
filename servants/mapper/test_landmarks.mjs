import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {wicket,forebay} from './frontier/landmarks.mjs'

const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
for(const [build,group] of [[wicket,'office'],[forebay,'brake']]){
  const root=build(reg),save=X.encode(root,reg)
  assert.equal(save,X.encode(build(reg),reg))
  const clean=X.decode(save,reg)
  const {errors,warnings}=X.audit(clean,reg)
  assert.deepEqual(errors,[])
  assert.deepEqual(warnings,[])
  assert(!clean.routes&&!clean.districtPilot)
  assert.equal(clean.maps.length,1)
  const m=clean.maps[0],scene=W.compile(m,reg)
  const pieces=new Set([...m.objects.map(o=>o.proto),...Object.values(m.terrain)])
  for(const id of pieces)assert(['A','B'].includes(reg.get(id).grade))
  assert(!scene.islands.length&&!m.actors.length&&!m.exits.length)
  const cells=scene.cells.filter(c=>scene.roofCells.get(W.address(m,c))===group)
  assert(cells.length>=6&&W.route(scene.start,cells[0])?.length)
  if(group==='office'){
    const inside=scene.cells.find(c=>W.unproject(m,c)[1]<1&&c.x>=640&&c.x<1280)
    assert(W.route(scene.start,inside)?.length)
    m.objects.find(o=>o.id==='check-1').door.open=false
    const shut=W.compile(m,reg)
    assert(!W.route(shut.start,shut.at(inside))?.length)
    assert(shut.cells.some(c=>shut.roofCells.get(W.address(m,c))===group))
  }else{
    for(const [x,y] of [[1755,480],[1377,576]])assert(!scene.at({x,y}))
    const crossing=scene.cells.filter(c=>{
      const [,v]=W.unproject(m,c)
      return v>10&&v<11
    }).sort((a,b)=>a.x-b.x)
    assert(W.route(crossing[0],crossing.at(-1))?.length)
  }
  console.log('PASS',m.id,pieces.size,'prototypes',scene.cells.length,'connected hexes',cells.length,'interior')
}
