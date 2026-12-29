// Exercise speculative travel under a deliberately small allowance. Decoding
// twice is observable even when the second request would be a browser hit.
import assert from 'node:assert/strict'
import {residency} from './resources.mjs'

const reg=new Map([...Array(18)].map((_,i)=>['p'+i,{id:'p'+i,pixels:[12,i===16?120:20],layer:'props'}]))
const calls=[]
let cancel=false
const cache=residency(reg,async p=>{
  calls.push(p.id)
  if(p.id==='p10')cancel=true
  await Promise.resolve()
  return {bytes:p.pixels[0]*p.pixels[1]*9}
},{budget:16000,limit:7,lanes:2})
const current=['p1','p2','p3']
await cache.prepare(current)
cache.retain(current)
await cache.prepare(['p5','p4','p6','p7'])
const dest=['p5','p8','p9','p16','p3']
await cache.warm(dest,()=>true)
assert(cache.ready(current))
assert(cache.ready(['p5','p8','p9']))
assert(!cache.ready(['p16']))
assert.equal(calls.filter(id=>id==='p5').length,1)
assert.equal(cache.stats().evictions,2)
console.log('PASS Shared pieces kept, oversized pieces deferred, cold pieces evicted')
await cache.warm(['p10','p11','p12','p13'],()=>!cancel)
cache.prune()
assert(!calls.includes('p12'))
assert(cache.ready(current))
assert(cache.stats().retained<=cache.stats().limit&&cache.stats().retainedBytes<=cache.stats().budget)
console.log('PASS Cancelling a walk stops speculative work before the next pair')
const actual=['p14','p15','p13','p2']
const warm=cache.warm(actual,()=>true)
await Promise.all([warm,cache.prepare(actual)])
cache.retain(actual)
assert(cache.ready(actual))
assert(actual.every(id=>calls.filter(a=>a===id).length===1))
assert.equal(cache.stats().pending,0)
console.log('PASS Arrival racing a warm request shares its decode')

// A slow decode must not hold up the free lane. Resolve a real promise
// by hand so this checks scheduling without depending on a timer.
let finish
const pending=new Promise(ok=>{finish=ok})
const started=[]
let active=0,peak=0
const waves=residency(reg,async p=>{
  started.push(p.id)
  peak=Math.max(peak,++active)
  if(p.id==='p0')await pending
  active--
  return {bytes:p.pixels[0]*p.pixels[1]*9}
},{budget:20000,limit:7,lanes:2})
const clear=['p0','p1','p2','p3','p4']
const loading=waves.warm(clear,()=>true)
await new Promise(setImmediate)
assert.deepEqual(started,clear)
assert.equal(peak,2)
assert.equal(waves.stats().pending,1)
finish()
await loading
assert(waves.ready(clear))
console.log('PASS Free lane advances around a stalled decode within the concurrency limit')

import {workingSet} from './resources.mjs'
const surfaces=workingSet(1000)
surfaces.write('aid',{},300)
surfaces.write('depot',{},680)
const saved=surfaces.read('aid')
surfaces.write('well',{},410)
assert.equal(surfaces.read('depot'),undefined)
assert.equal(surfaces.read('aid'),saved)
surfaces.write('aid',{},500)
surfaces.write('region',{},1001)
assert.deepEqual(surfaces.stats(),{count:2,bytes:910,limit:1000,hits:2,misses:1,evictions:1})
console.log('PASS Working set honors recency, byte limits, replacement and oversized surfaces')

// The count allowance must not dislodge visible pins, bypass byte limits
// or remain raised when the walk is cancelled or a new region takes over.
{
  const names=[...reg.keys()].slice(0,10)
  const active=names.slice(0,3),other=names.slice(3)
  const a=residency(reg,async p=>({bytes:p.pixels[0]*p.pixels[1]*4}),{limit:7,budget:22500})
  await a.prepare(active)
  a.retain(active)
  a.reserveSurvey(10)
  await a.warm(other,()=>true)
  assert(a.ready(active)&&a.stats().retained>7&&!a.ready(other))
  assert(a.stats().retainedBytes<=22500)
  a.reserveSurvey()
  assert(a.ready(active)&&a.stats().retained<=7)
  a.reserveSurvey(10)
  await a.warm(other,()=>true)
  await a.prepare(other)
  a.retain(other)
  assert(a.ready(other)&&a.stats().limit===7&&a.stats().retained===7)
}
