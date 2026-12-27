import assert from 'node:assert/strict'
import {draftLog,brush,paint,nearest,segment} from './chart-tools.mjs'
import {geography,terrain} from './frontier/roads.mjs'
import {chart,checkCountry,xy,tile,center} from './frontier/country.mjs'
import {course} from './frontier/bearing.mjs'
import {signature} from './frontier/explore.mjs'

const prior=geography()
for(const k of ['city','gecko','modoc','redding'])prior.sites[k].map=k
const before=JSON.stringify(prior),ops=draftLog(prior),city=xy(prior.sites.city)
const get=()=>chart(ops.routes),validate=()=>checkCountry(ops.routes,terrain)
const c=[729,372],d=[780,394]
const path=r=>course(r,city,c,500)
const original=path(prior)
const shade=brush(c,d,2)
const cost=()=>path(ops.routes)?.minutes
assert.deepEqual(brush(d,c,2),shade)
for(const p of [[17,17],[903,583]])assert.equal(brush(p,p,4).size,25)
ops.change(r=>paint(r,shade,'farm'));validate()
assert.equal(get().at(c).id,'farm')
assert.notEqual(cost(),original.minutes)
assert.notEqual(signature(ops.routes),signature(prior))
assert.equal(JSON.stringify(prior),before)
const paid=cost()
ops.change(r=>paint(r,new Set([tile(city)]),'water'))
assert.throws(validate,/Blocked/)
assert(!cost())
ops.step(false);validate()
assert.equal(cost(),paid)
const mask=JSON.parse(JSON.stringify(ops.routes))
assert.equal(signature(mask),signature(ops.routes))
assert.deepEqual(path(mask),path(ops.routes))
ops.change(r=>paint(r,shade,''))
assert.deepEqual(ops.routes,prior)
assert.equal(cost(),original.minutes)
ops.step(false);ops.step(false);ops.step(true)
assert.equal(cost(),paid)
console.log('PASS reversible terrain, source isolation and project identity, blocked gate, changed daylight price',
  {cells:shade.size,before:original.minutes,after:paid})

const ring=brush(c,c,2)
ring.delete(tile(c))
ops.change(r=>{
  r.sites.beach={title:'Cove',x:c[0],y:c[1],map:'shore',find:true,radius:10,hidden:true}
  paint(r,ring,'scarp')
})
assert.throws(validate,/Isolated/)
ops.step(false)
for(const [k,v] of [[0,'farm'],['000514','farm'],[3521,'blacktop'],[-5,'water']]){
  ops.change(r=>{r.country.tiles[k]=v})
  assert.throws(validate,/stroke/)
  ops.step(false)
}
const quad=[[1,2],[10,2],[10,9],[3,9]]
assert.equal(nearest(quad,[3,1],4),0)
assert.equal(segment(quad,[2,6]),3)
const legacy=structuredClone(prior)
delete legacy.country
assert.deepEqual(draftLog(legacy).routes,prior)
assert.equal(legacy.country,undefined)
assert.deepEqual(center(tile(c)),[732,372])
console.log('PASS isolated landing, four invalid paint patches, nearest edges, legacy draft upgrade')
