// Cross-check the playtest's interpolated footpath against every actual
// movement polygon, separately from the planned graph and video frames.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {load,setup,digest} from './field.mjs'
import * as W from '../../../mapper/world.mjs'

const [kit,old,dir]=process.argv.slice(2)
const {reg}=await setup(kit,old)
for(const m of load(join(dir,'manifest.json'))){
  const log=load(join(dir,'checks',m.name+'.json'))
  const root=load(join(dir,'projects',m.name+'-after.json'))
  assert.equal(digest(root),m.hashes[1])
  const scene=W.compilePlay(root.maps[0],reg)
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
