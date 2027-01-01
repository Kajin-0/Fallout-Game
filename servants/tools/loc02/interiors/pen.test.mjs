import {test} from 'node:test'
import assert from 'node:assert/strict'
import {context} from '../inputs.mjs'
import {course,fencing,installFence,provePen} from './pen.mjs'
import * as W from '../../../mapper/world.mjs'
import {nativeMap,pin} from '../../../mapper/loc02/ground.mjs'

test('certified register shortens complete pairs only',()=>{
  const p=[...course(12,7,3)]
  assert.equal(p.length,76)
  assert.equal(p.filter(a=>!a[2]).length,2)
  for(const args of [[5,5,0],[4,1,3],[4.5,3,2],[4,4,3]])assert.throws(()=>[...course(...args)])
})
test('gate cannot be bypassed or occupied in either direction',{skip:!process.env.KIT},()=>{
  const ctx=context(process.env.KIT),{reg}=ctx,parts=fencing(reg,ctx.batch())
  for(const [w,h]of [[4,3],[5,4],[6,5]])for(let k=1;k<w-1;k++){
    const m=nativeMap('lot','Lot',[38,37,57,57])
    delete m.roadGrids
    delete m.streetBounds
    for(let i=38;i<58;i++)for(let j=37;j<58;j++)m.terrain[[i,j]]='sv-f192'
    m.spawn=pin(m,[39,40])
    const y=installFence(m,parts,[44,43],w,h,k,'receiver-gate',k===2?'duty':null)
    const scene=W.compilePlay(m,reg)
    assert.equal(provePen(scene,y).trips.length,6)
    for(const p of [0,1]){
      const bad=structuredClone(m)
      bad.survey.pins.splice(p,1)
      assert.throws(()=>provePen(W.compilePlay(bad,reg),y),/bypass/)
    }
    const bad=structuredClone(m)
    bad.objects=bad.objects.filter(o=>o.proto!==parts.get('FEN5000'))
    assert.throws(()=>provePen(W.compilePlay(bad,reg),y),/bypass/)
  }
})
