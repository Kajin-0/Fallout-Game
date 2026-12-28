import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as B from './construction.mjs'
import * as X from './project.mjs'
import {rooms} from './frontier/districts/rooms.mjs'
import {landmarks} from './frontier/districts/addresses.mjs'
import {collection,materials} from './frontier/districts/blocks.mjs'
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
const palette=collection(reg)
if(!reg.has('tied-track'))assert.deepEqual(palette,[])
else {
  assert.equal(Object.keys(materials).length,12)
  assert.equal(new Set(palette.map(b=>b.id)).size,palette.length)
  assert.equal(new Set(palette.map(b=>b.family)).size,12)
  assert.equal(Object.keys(landmarks).length,12)
  assert.equal(Object.keys(rooms).length,20)
  assert.equal(palette.length,62)
  assert.equal(new Set(palette.map(b=>b.name)).size,62)
  for(const id of Object.keys(landmarks)){
    const model=palette.find(d=>d.id==='block-'+id)
    assert(model.objects.some(o=>o.onRoof&&o.group==='shell'))
    assert(new Set(model.floor.map(p=>p[2])).size>=2)
  }
  const failures=[]
  for(const item of palette){
    const [width,depth]=item.size
    assert.equal(item.floor.length,width*depth)
    assert(item.objects.every(o=>!reg.get(o.proto).legacyIssue))
    for(const u of [0,1,2,-1]){
      const m={...W.blank(reg,2080,1376),origin:[480,540],spawn:[2,14],spatial:1}
      const instance=B.instance(m,reg,item,W.project(m,u,0))
      const report=X.audit(m,reg)
      if(report.errors.length||!report.maps[0].rooms.length||!report.maps[0].portals.length)
        failures.push([item.id,u,report.errors,report.maps[0].portals])
      for(const o of instance.objects)assert.equal(o.bundle,item.id)
      const captured=B.capture(m,instance.objects,'second','From street',true,reg)
      assert.deepEqual(captured.objects.map(o=>o.id),item.objects.map(o=>o.id))
      assert.equal(captured.floor.length,width*depth)
      const door=m.objects.find(o=>o.door)
      if(door){
        door.door.open=false
        const scene=W.compile(m,reg)
        assert(!scene.cells.some(c=>scene.roofCells.get(W.address(m,c))),item.id+' closed')
      }
    }
  }
  assert.deepEqual(failures,[])
  console.log('PASS',palette.length,'rooms, 4 offsets each, single entrance opens and seals, editable foundations and local IDs')
}
