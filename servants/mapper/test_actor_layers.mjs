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

test('a pinned walk reuses its readback for world tiles and frees it on eviction',async t=>{
  const {joinedPage,paintJoined,releaseJoined}=await import('./actor_layers.mjs')
  const ground=(_,paint)=>paint()
  ground.world=()=>true
  const draws=[],surfaces=[]
  const context={
    drawImage:source=>draws.push(source),
    getImageData:()=>({data:new Uint8ClampedArray(4)}),
    createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),
    putImageData(){},beginPath(){},rect(){},clip(){},
  }
  globalThis.actorGround2274=ground
  globalThis.document={createElement:()=>{
    const canvas={getContext:()=>context}
    surfaces.push(canvas)
    return canvas
  }}
  t.after(()=>{delete globalThis.document;delete globalThis.actorGround2274})
  for(const pin of [false,true]){
    const image={naturalWidth:1,naturalHeight:1}
    joinedPage(image,pin)
    const surface=surfaces.at(-1)
    assert.equal(surface.width,pin?1:0)
    paintJoined(context,image,0,0,1,1,0,0,1,1)
    assert.equal(draws.at(-3),pin?surface:image)
    releaseJoined(image)
    assert.equal(surface.width,0)
    assert.equal(surfaces.at(-1).width,0)
  }
})
