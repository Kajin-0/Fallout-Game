import {test} from 'node:test'
import assert from 'node:assert/strict'
import {context} from '../inputs.mjs'
import {specification} from '../../../mapper/location-spec.mjs'
import {purposes,uses} from '../../../mapper/loc02/programs.mjs'
import * as X from '../../../mapper/project.mjs'
import * as W from '../../../mapper/world.mjs'
import {fieldEdges} from '../../../mapper/borders.mjs'
import {generateLocation} from '../../locations.mjs'
import {parcel,supports} from './parcel.mjs'
import {lineOfWork} from './cellar.mjs'
import {contract,wholeFloor} from './contracts.mjs'
import {design,formFor} from './program.mjs'
import {mask,graph,proposals} from './census.mjs'
import {shell} from '../../gen02/modular/courses.mjs'
import {block,datum} from './parcel.mjs'
import {checkBuildings} from './neighborhood.mjs'

const sample={version:2,recipe:'parcel/build',purpose:'clinic',seed:281300}
test('closed parcel inputs and versioned contact reservations',()=>{
  const d=design('clinic','fork',sample.seed)
  const t=contract(d)
  assert.equal(t.ports.length,4)
  assert.equal(t.work.length,3)
  assert.equal(t.floors,d.area)
  assert(!t.vertical.length)
  assert.throws(()=>contract(d,[{room:'drugs',cells:[[100,100]]}]),/Shaft/)
  for(const change of [g=>g.x++,g=>g.from='drugs',g=>g.axis='V']){
    const m=structuredClone(d)
    change(m.gates[0])
    if(m.gates[0].x!==d.gates[0].x)m.gates[0].x+=m.width
    assert.throws(()=>contract(m))
  }
  for(const delta of [{form:'fake'},{purpose:'street'},{story:true},{rotation:-90},{purpose:[]},{stage:'architecture'}])
    assert.throws(()=>specification({...sample,...delta}))
  assert.throws(()=>design('home','court',10))
  assert.throws(()=>formFor('clinic',-1))
  assert.equal(new Set([...proposals()].map(s=>s.seed)).size,320)
  assert.equal(purposes.length,16)
})
test('normalization ignores orientation and internal naming but retains a new branch',()=>{
  const a=[[3,3],[3,4],[4,3],[3,5]]
  for(const [x,y]of [[1,1],[-1,1],[1,-1],[-1,-1]])
    assert.equal(mask(a),mask(a.map(([i,j])=>[19+x*j,7+y*i])))
  const sets=(...items)=>items.map(x=>new Set(x))
  const b=graph(0,sets([1],[0,2,3],[1],[1]))
  assert.equal(b,graph(2,sets([3],[3],[3],[0,1,2])))
  assert.notEqual(b,graph(0,sets([1],[0,2],[1,3],[2])))
})
const {KIT,P10_MANIFEST}=process.env
const local={skip:!(KIT&&P10_MANIFEST)}
const ctx=local.skip?null:context(KIT,P10_MANIFEST)
test('native courses, heavy bench recovery and authority on both sides',local,()=>{
  const lib=supports(ctx)
  for(const [purpose,seed]of [['workshop',280908],['workshop',280912],['mine-head',281203],['clinic',281300]]){
    const {unit,root,check}=parcel(lib,purpose,seed)
    assert.equal(check.restricted,1)
    assert.equal(unit.locks.length,2)
    const m=root.maps[0]
    assert.deepEqual(wholeFloor(m,ctx.reg,[unit]),check)
    const d=structuredClone(unit.d)
    d.gates[0].x++
    assert.throws(()=>shell(lib,block(lib,d),d,datum),/Unsupported course/)
    const bad=structuredClone(m)
    bad.objects.find(o=>o.id===unit.locks[0]).door.locked=false
    assert.throws(()=>wholeFloor(bad,ctx.reg,[unit]),/Unrestricted/)
    const damaged=structuredClone(m)
    damaged.objects=damaged.objects.filter(o=>o.id!=='unit-cap-0-0')
    assert.throws(()=>wholeFloor(damaged,ctx.reg,[unit]),/Roof/)
  }
})
test('hotel linen has an independent delivery route even around a court',local,()=>{
  const lib=supports(ctx)
  const seen=new Set()
  for(let n=280700;n<280704;n++){
    const {unit,check}=parcel(lib,'hotel',n)
    const {form,height,gates}=unit.d
    seen.add(form)
    const staff=gates.filter(g=>g.access==='delivery')
    assert.equal(staff.length,1)
    assert.equal(staff[0].to,'linen')
    assert.equal(staff[0].y,form==='court'?height:0)
    assert.equal(unit.locks.length,2)
    assert.equal(check.restricted,1)
  }
  assert.equal(seen.size,4)
})
test('whole town with a common shaft, two street directions and sealed stock access',local,()=>{
  const r=generateLocation({version:2,recipe:'town/mine',stage:'architecture',seed:271101},ctx)
  assert.equal(r.report.errors.length,0)
  const root=X.decode(r.text,ctx.reg)
  const hall=root.maps[0],cellar=root.maps.at(-1)
  assert.equal(root.maps.length,5)
  assert.equal(fieldEdges(root,hall).length,2)
  assert.equal(fieldEdges(root,cellar).length,0)
  for(const m of [hall,cellar]){
    const e=m.exits.find(a=>a.vertical)
    const a=m.objects.find(o=>o.id===e.vertical.fixture)
    const visible=lineOfWork(m,ctx.reg,a)
    assert(e.vertical.stack===1&&m.objects.filter(o=>o.fitting).every(visible))
    assert(!visible({...a}))
  }
  for(const d of r.manifest.districts){
    assert.deepEqual(checkBuildings(X.page(root,d.map),ctx.reg,d),d.proof)
    for(const u of d.units)assert(uses[u.d.program])
  }
  const change=mutate=>{
    const copy=structuredClone(root)
    const [m]=copy.maps,c=copy.maps.at(-1)
    const shaft=m.exits.find(e=>e.vertical)
    mutate(m,c,shaft,m.exits.find(e=>e.cells))
    assert.throws(()=>X.encode(copy,ctx.reg))
    assert.equal(JSON.stringify(root,null,2)+'\n',r.text)
  }
  change((m,c,e)=>{delete e.vertical})
  change((m,c,e,g)=>{e.frontage=g.frontage})
  change((m,c,e,g)=>{e.cells=g.cells})
  change((m,c,e,g)=>{e.cell=g.cells[1]})
  change((m,c,e)=>{e.vertical.stack=0})
  change((m,c,e)=>{m.objects.find(o=>o.id===e.vertical.fixture).x+=84})
  change((m,c,e)=>{e.vertical.party=e.arrival})
  change((m,c,e,g)=>{g.cells.pop()})
  change((m,c,e)=>{c.exits.length=0})
  assert.equal(W.compilePlay(hall,ctx.reg).roofs.length,r.manifest.districts[0].units.reduce((n,u)=>n+u.d.area,0))
})
