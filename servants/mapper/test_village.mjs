import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as X from './project.mjs'
import * as W from './world.mjs'
import {village} from './village.mjs'
import {apply} from './cli.mjs'
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
const baseline=village(reg)
const bytes=X.encode(baseline,reg)
assert.equal(bytes,X.encode(village(reg,227404),reg))
assert.throws(()=>village(reg,-1))
assert.throws(()=>village(reg,1.3))
let example
const variants=new Set()
for(const seed of [227404,0,1,27,90,346,1275,227405,4294967295]){
  const r=village(reg,seed)
  const report=X.audit(r,reg)
  assert.deepEqual(report.errors,[])
  const parts=r.plan.buildings.map(({use})=>use)
  for(const [k,n] of Object.entries({home:7,farm:5,commercial:3}))assert.equal(parts.filter(t=>t===k).length,n)
  assert.equal(r.plan.grid,false)
  assert.equal(r.maps.flatMap(m=>m.actors).length,32)
  assert.equal(r.maps.flatMap(m=>m.actors).filter(a=>a.shop).length,3)
  assert.equal(r.maps.flatMap(m=>m.objects).filter(o=>o.proto==='well').length,1)
  const survey=[]
  for(const m of r.maps){
    const s=W.compile(m,reg),occupied=W.occupancy(s,m.actors)
    assert.equal(s.islands.length,0,seed+' / '+m.id+' has isolated floor hexes')
    const {cost}=W.paths(s.start,{occupied})
    const rooms=new Set([...cost.keys()].map(c=>s.roofCells.get(W.address(m,c))).filter(Boolean))
    const missing=[...new Set(s.roofCells.values())].filter(g=>!rooms.has(g))
    assert.deepEqual(missing,[],seed+' / '+m.id+' blocked door '+missing)
    for(const a of m.actors){
      const c=s.at(a)
      assert(c.near.some(v=>cost.has(v)),seed+' no approach '+a.id)
    }
    for(const exit of m.exits)assert(cost.has(s.at(W.hex(m,...exit.cell))))
    for(const o of m.objects){
      if(o.lamp)assert(o.lamp.backup,'Grid power on '+o.id)
      if(o.container||o.action)assert(W.approach(s,o,s.start,occupied),seed+' no reach '+m.id+'/'+o.id)
    }
    const coverage=s.roofCells.size*6144/(m.width*m.height)
    assert(coverage<.15)
    survey.push({map:m.id,rooms:rooms.size,standing:m.actors.length,open:cost.size,coverage})
  }
  variants.add(r.maps.flatMap(m=>m.objects.map(o=>o.proto)).join(','))
  if(seed===227404)example=survey
}
assert(variants.size>=8)
console.log('PASS deterministic agricultural plan, occupied entrances, actors and no grid',JSON.stringify({variants:variants.size,example}))
const edited=apply(baseline,reg,[{op:'road',kind:'yard',points:[[7,13],[14,13]]},
  {op:'update',id:'well',fields:{label:'Dry season'}},{op:'replace',from:'tread',to:'beige-rut',map:'allotment'}])
assert.equal(X.page(edited).objects.find(o=>o.id==='well').label,'Dry season')
assert.equal(X.page(edited).terrain['9,13'],'cement')
assert(!Object.values(X.page(edited,'allotment').terrain).includes('tread'))
assert.deepEqual(X.audit(edited,reg).errors,[])
assert.equal(X.encode(baseline,reg),bytes)
assert.equal(X.encode(X.decode(X.encode(edited,reg),reg),reg),X.encode(edited,reg))
console.log('PASS CLI road adjustment, scoped material swap, hand edit and exact round trip')
