import assert from 'node:assert/strict'
import {test} from 'node:test'
import {specification} from '../../mapper/location-spec.mjs'
import {streams,context} from '../loc02/inputs.mjs'
import {nativeMap} from '../../mapper/loc02/ground.mjs'
import {shoulder,SpaceConflict} from '../loc02/people/quarters.mjs'
import {reserveStock} from './reserve.mjs'
import {supports,parcel} from '../loc02/architecture/parcel.mjs'

const request={version:2,recipe:'study/custom',seed:1}
test('vacant beds and a required enclosure use the closed custom request',()=>{
  const old=specification(request)
  assert(!Object.hasOwn(old,'bunks')&&!Object.hasOwn(old,'stockPen'))
  const a=specification({...request,bunks:14,stockPen:true})
  assert.deepEqual(specification(a),a)
  assert.equal(a.bunks,14)
  assert.equal(a.stockPen,true)
  for(const bunks of [-1,15,3.5,'2',null])assert.throws(()=>specification({...request,bunks}))
  assert.throws(()=>specification({...request,stockPen:'yes'}))
  assert.throws(()=>specification({...request,recipe:'study/ashford',bunks:4}))
})

function field(){
  const bounds=[30,31,57,55],nodes=new Map()
  for(let u=30;u<=57;u++)for(let v=31;v<=55;v++){
    const k=[u,v].join()
    nodes.set(k,{u,v,k,edge:Math.min(u-30,57-u,v-31,55-v),slope:0,rock:0,drainage:0})
  }
  return {m:nativeMap('practice','Practice',bounds),bounds,nodes,rng:streams(19),lines:[],edges:{},
    w:{id:'practice',center:[43,43]},plots:[{id:'receiver',yard:[38,42]}]}
}
test('only complete stock footprints survive a prospective path',()=>{
  const f=field(),stock=reserveStock(f,['receiver'])
  const left=new Set([...f.nodes.values()].filter(g=>g.u<=44))
  const right=new Set([...f.nodes.values()].filter(g=>g.u>44))
  assert(stock.admits(left)&&stock.admits(right))
  for(const g of left)g.keep=true
  assert(!stock.admits(right))
  assert.equal(stock.evidence.declined,1)
  assert(![...right].some(g=>g.keep))
  assert.equal(f.m.objects.length,0)
})
test('an enclosed site cannot borrow a mandatory apron, bed or road',()=>{
  const f=field()
  for(const g of f.nodes.values())g.keep=true
  const before=structuredClone(f.nodes)
  assert.throws(()=>reserveStock(f,['receiver']),e=>e instanceof SpaceConflict&&e.detail.options[0]===0)
  const form={id:'vacancies',width:7,height:7,opening:[2,6]}
  assert.throws(()=>shoulder(f,form,[36,39]),e=>e instanceof SpaceConflict&&e.detail.choices===0)
  assert.equal(shoulder(f,form,[36,39],true),null)
  assert.deepEqual(f.nodes,before)
  assert.deepEqual(f.lines,[])
  assert.equal(f.m.objects.length,0)
})
test('a plot serving two owners cannot reserve one enclosure twice',()=>{
  const f=field()
  f.plots.push({id:'other',yard:[50,45]})
  for(const g of f.nodes.values())g.keep=g.u<35||g.u>42||g.v<35||g.v>42
  assert(reserveStock(f,['receiver']))
  assert.throws(()=>reserveStock(f,['receiver','other']),SpaceConflict)
})
const {KIT,P10_MANIFEST}=process.env
test('both orientations of the working front have a private bed and a working face',
  {skip:!KIT||!P10_MANIFEST},()=>{
    const lib=supports(context(KIT,P10_MANIFEST))
    for(const role of ['clerk','cook','repair'])for(const form of ['wide','deep']){
      const {unit}=parcel(lib,role+'-quarters',127,{form})
      assert.equal(unit.visits.length,2)
      assert.equal(unit.links.filter(t=>t.access==='private').length,1)
      assert.equal(unit.d.bays[1].role,'bedroom')
    }
  })
