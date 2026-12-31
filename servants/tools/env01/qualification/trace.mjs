// Cross-check the playtest's interpolated footpath against every actual
// movement polygon, separately from the planned graph and video frames.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {load,setup,digest,after,save} from './field.mjs'
import * as W from '../../../mapper/world.mjs'

const [kit,old,dir]=process.argv.slice(2)
const set=await setup(kit,old),{reg}=set
for(const m of load(join(dir,'manifest.json'))){
  const log=load(join(dir,'checks',m.name+'.json'))
  const root=load(join(dir,'projects',m.name+'-after.json'))
  assert.equal(digest(root),m.hashes[1])
  const map=root.maps[0],scene=W.compilePlay(map,reg)
  // A second, stronger check. Reapply the same recipe to this reopened
  // result, including the exact same field selection when one was used.
  const point=m.stats[1].field?.recipe.points[0]
  const next=after(set,{m:map,profile:map.landscape.profile,cells:point?[String(point)]:[]})
  const doc=save(next.map,reg)
  assert.equal(digest(doc),m.hashes[1],m.name+' changed on reapplication')
  console.log(m.name,'reapplied byte-identical project')

  const intersections=[]
  let previous=scene.start,moving=0
  for(const [frame,x,y] of log.frames){
    if(previous.x===x&&previous.y===y)continue
    moving++
    const id=W.blocker(scene.layers.move,previous,{x,y})
    if(id)intersections.push({frame,id})
    previous={x,y}
  }
  assert.deepEqual([previous.x,previous.y],m.spots.at(-1))
  console.log(m.name,moving,'moving segments',intersections.length,'intersections',intersections.slice(0,3))
  if(intersections.length)process.exitCode=1
}
