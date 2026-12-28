import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {compose} from './frontier/world.mjs'
import {settlements} from './frontier/districts/settlements.mjs'
import {boundaries} from './frontier/margins.mjs'
import {outdoors,sector} from './frontier/camps.mjs'
import {chart,tile,center,cols} from './frontier/country.mjs'
import {patch} from './frontier/explore.mjs'

const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
const root=settlements(compose(X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg),reg),reg)
const table=chart(root.routes),edges=boundaries(root.routes),counts={}
const before=JSON.stringify(root.routes)
outdoors(root,reg)
let looks=0,tiles=0
for(const [id,e] of edges){
  const {kind,at,dx,dy,land}=e
  assert.equal(patch(root.routes,at),id)
  const neighbour=center(tile(at)+dx+dy*cols)
  assert.equal(table.at(neighbour).id,land)
  const m=X.page(root,id),plain=sector(reg,id,table.spec.seed,table.at(at).id)
  assert.equal(kind,[m.surface,land].sort().join(':'))
  const changed=Object.keys(m.terrain).filter(k=>m.terrain[k]!==plain.terrain[k])
  assert(changed.length>20,id)
  tiles+=changed.length
  for(const key of changed){
    const [u,v]=key.split(',').map(Number)
    const p=W.project(m,u+.5,v+.5)
    assert((p.x/m.width-.5)*dx+(p.y/m.height-.5)*dy>0)
  }
  const sc=W.compile(m,reg),prior=W.compile(plain,reg)
  assert.deepEqual(sc.cells.map(c=>[c.col,c.row]),prior.cells.map(c=>[c.col,c.row]),id)
  assert.equal(sc.islands.length,0,id)
  for(const key of ['shot','sight','move','sound'])
    assert.equal(sc.layers[key].length,prior.layers[key].length,id)
  assert.deepEqual(m.objects.filter(o=>o.id!=='rim'),plain.objects)
  if(m.objects.some(o=>o.id==='rim'&&o.examine))looks++
  assert(W.route(sc.start,sc.at(W.hex(m,...m.trailEnds[1])))?.length>4,id)
  counts[kind]=(counts[kind]||0)+1
}
assert.equal(Object.keys(counts).length,8)
assert(looks>edges.size*.97)
assert.equal(JSON.stringify(root.routes),before)
console.log('PASS regional pairs, directional tile changes, local look, old lanes and cover',{counts,tiles,looks})
