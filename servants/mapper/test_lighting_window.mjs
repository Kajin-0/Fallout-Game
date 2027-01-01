// Exercise the production overlay and its cache boundaries without art or a DOM.
// Pixel equivalence is separately checked against a frozen F5 build.
import assert from 'node:assert/strict'
import test from 'node:test'
import {illuminate} from './lighting.mjs'
import {roomAddress} from './world.mjs'

function canvas(width,height){
  const c={width,height},g={
    canvas:c,draws:[],clears:0,transform:{a:1,b:0,c:0,d:1,e:-64,f:-128},
    getTransform(){return this.transform},
    clearRect(){this.clears++},
    drawImage(...args){this.draws.push(args)},
    createRadialGradient(){return {addColorStop(){}}},
    beginPath(){},clip(){},rect(){},fillRect(){},save(){},restore(){},translate(){},scale(){}
  }
  c.getContext=()=>g
  return c
}

test('F5 reuses only the same mask pixels on the same integer backing grid',t=>{
  const old={document:globalThis.document,Path2D:globalThis.Path2D}
  t.after(()=>{
    for(const [k,v]of Object.entries(old))if(v===undefined)delete globalThis[k];else globalThis[k]=v
  })
  globalThis.document={createElement:()=>canvas(0,0)}
  globalThis.Path2D=class{lineTo(){} closePath(){}}
  let rays=0
  const floor=(x,stop=false)=>{
    const map={width:21840,height:10400,origin:[0,0],survey:{}}
    const lamp={radius:560,color:'soft',strength:.85,outage:'trip'}
    const anchor={x,y:500}
    return {map,entries:[{anchor,o:{lamp},rect:{x,y:420,w:55,h:80}}],
      roofCells:new Map([[roomAddress(map,anchor),'shop']]),
      trace(){rays++;return stop?{opacity:1,t:.5}:null}}
  }
  const g=canvas(2304,1152).getContext('2d'),frame={x:0,y:0,r:2500,b:1300}
  let scene=floor(800)
  function run(minute=1320,amount=1,flags={},bounds=frame){
    illuminate(g,scene,new Map([['shop',amount]]),minute,flags,bounds)
    return g.draws.at(-1)
  }
  const [view,...at]=run()
  const layer=view.getContext('2d')
  const [mask,...extent]=layer.draws[0]
  assert.deepEqual(at,[64,128])
  assert.deepEqual(extent,[-64,-128,21840,10400])
  assert.deepEqual([mask.width,mask.height],[7280,3467])
  assert.equal(rays,64)
  assert.equal(run()[0],view)
  run(1320,1,{}, {...frame,x:100})
  assert.equal(layer.clears,1,'clipping is live, backing pixels did not change')
  g.transform.e=-128
  assert.deepEqual(run().slice(1),[128,128])
  assert.equal(layer.clears,2)
  run(1140);run(1140,.4);run(1140,.4,{trip:true});run(1140,.4)
  assert.equal(layer.clears,6)
  assert.equal(rays,64)
  const count=g.draws.length
  run(600)
  assert.equal(g.draws.length,count)
  // Compiled scene identity is the geometry revision, including on move
  // or reload where both ambient time and power can be identical.
  for(const edit of [floor(800,true),floor(900),floor(800)]){
    scene=edit
    run(1140,.4)
  }
  assert.equal(rays,256)
  assert.equal(layer.clears,9)
  assert.notEqual(layer.draws.at(-1)[0],mask)
  g.canvas.width=2400
  const [wide]=run()
  assert.notEqual(wide,view)
  assert.equal(wide.width,2400)
  g.transform.e=-128.5
  assert.deepEqual(run().slice(1),[0,0,21840,10400])
  g.transform.e=-128
  g.transform.a=.7
  assert.deepEqual(run().slice(1),[0,0,21840,10400])
  g.transform.a=1
  assert.deepEqual(run(1320,1,{},null).slice(1),[0,0,21840,10400])
  g.canvas.width=8192
  assert.deepEqual(run().slice(1),[0,0,21840,10400])
})
