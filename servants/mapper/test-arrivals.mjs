// Run with node. Hold one decode across a reversal and a replacement visit.
import assert from 'node:assert/strict'
import {neighborhood} from './banks.mjs'

globalThis.location=new URL('http://localhost/')
const next=[]
let opens=0,closes=0
globalThis.fetch=async()=>({ok:true,blob:async()=>({})})
globalThis.createImageBitmap=(_,x,y,width,height)=>new Promise(done=>{
  ++opens
  next.push(()=>done({width,height,close(){++closes}}))
})
const queue=()=>new Promise(resolve=>setImmediate(resolve))
const im=n=>({src:new URL(n,location).href,naturalWidth:16,naturalHeight:16})
const pages=neighborhood({limit:1024})
const a=im('a'),b=im('b')
let valid=true
const old=pages.warm([[a],[a]],()=>valid)
await queue()
valid=false
const arrival=pages.warm([[a]])
next.shift()()
await queue()
assert.equal(closes,1)
assert.equal(pages.stats().total,0)
next.shift()()
await Promise.all([old,arrival])
const repeat=pages.warm([[a],[b],[b]])
await queue()
assert.equal(opens,3)
next.shift()()
await repeat
const stats=pages.stats()
assert.equal(stats.pending,0)
assert.equal(stats.loads,2)
assert.equal(stats.failed,0)
assert.equal(stats.evicted,1)
assert.equal(stats.peak,1024)
assert.equal(closes,2)
console.log('Discarded late pixels, shared live request, bounded eviction')
