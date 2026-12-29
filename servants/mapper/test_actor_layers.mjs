import test from 'node:test'
import assert from 'node:assert/strict'
import {groundPlane} from './actor_layers.mjs'

test('registered shadow and its filtered edge do not become body ink',()=>{
  const strip=new Uint8ClampedArray([
    0,0,0,0, 23,15,9,113, 22,14,8,116, 19,13,5,50, 0,0,0,55, 23,15,9,104
  ])
  assert.deepEqual([...groundPlane(strip,6,1)],[0,113,116,50,55,104])
})
test('opaque black gear, matte-colored boots, mixed edges and light survive',()=>{
  const strip=new Uint8ClampedArray([
    0,0,0,255, 23,15,9,255, 23,15,9,180, 0,0,0,113, 172,112,61,76, 255,183,65,90
  ])
  assert.deepEqual([...groundPlane(strip,6,1)],[0,0,0,0,0,0])
})
