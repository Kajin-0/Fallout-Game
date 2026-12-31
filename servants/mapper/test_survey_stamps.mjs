// Deterministic paint-contract test. Installed pixel comparison is in
// qa_dialogue_surface.cjs, separate from the live benchmark.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {drawPiece} from './render.mjs'

test('survey stamps preserve fractional registration and exclude changing layers',()=>{
  const samples=[],blits=[]
  const g={save(){},restore(){},imageSmoothingQuality:'medium',drawImage(...args){blits.push(args)}}
  const a={image:{}},art=new Map([['bank',a]])
  const piece={rect:{x:-10.25,y:25.5,w:61.5,h:90.25},p:{id:'bank',survey:true},o:{}}
  const paint=(mask=null,cache=true)=>drawPiece(g,piece,art,0,1,0,mask,false,null,cache)
  const prior=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(...args){samples.push(args)}})})}
  try{
    paint()
    const tile=blits[0][0]
    assert.deepEqual(samples,[[a.image,.75,.5,61.5,90.25]])
    assert.deepEqual([tile.width,tile.height],[63,91])
    assert.deepEqual(blits[0].slice(1),[-11,25])
    piece.rect.x+=84
    paint()
    assert.equal(blits.at(-1)[0],tile)
    assert.equal(samples.length,1)
    piece.rect.x+=.5
    paint()
    assert.notEqual(blits.at(-1)[0],tile)
    a.image={}
    paint()
    g.imageSmoothingQuality='high'
    paint()
    piece.rect.w+=2
    paint()
    assert.equal(samples.length,5)
    const masked={}
    a.visibility=()=>masked
    paint({actor:{}})
    assert.equal(blits.at(-1)[0],masked)
    piece.o.door=true
    paint()
    assert.equal(blits.at(-1)[0],a.image)
    piece.o.door=false
    piece.p.loop={rate:3}
    paint()
    assert.equal(blits.at(-1)[0],a.image)
    delete piece.p.loop
    paint(null,false)
    assert.equal(blits.at(-1)[0],a.image)
    assert.equal(samples.length,5)
  }finally{
    if(prior)globalThis.document=prior
    else delete globalThis.document
  }
})
