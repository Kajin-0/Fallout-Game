// No browser or private textures required.
import assert from 'node:assert/strict'
import {extendSoil} from './survey/soil-print.mjs'
const width=13,height=7,raw=new Uint8ClampedArray(width*height*4),paint=raw.slice()
for(let i=0;i<raw.length;i+=4){
  const x=i/4%width,y=Math.floor(i/4/width)
  raw.set([101,43,12,x===10||y===0?0:255],i)
  if(x>1&&x<10)paint.set([20+x,75,22,x===2?210:255],i)
}
const result=raw.slice()
extendSoil(result,paint,width,height)
for(let i=0;i<raw.length;i+=4){
  const x=i/4%width
  assert.equal(result[i+3],raw[i+3])
  if(!raw[i+3]||x>=3)assert.deepEqual(result.slice(i,i+4),raw.slice(i,i+4))
  else assert.deepEqual([...result.slice(i,i+4)],[24-x,75,22,255])
}
const empty=raw.slice()
extendSoil(empty,new Uint8ClampedArray(empty.length),width,height)
assert.deepEqual(empty,raw)
console.log('PASS ink silhouette, transparent cuts, isolated tips, opaque interior and missing paint')
