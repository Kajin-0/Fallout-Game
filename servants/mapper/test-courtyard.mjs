// node test-courtyard.mjs [installed kit directory]
// No map edits, private kit extracts or browser saves required for transfer checks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import {edition} from './survey/edition.mjs'
import {fitCourtyard,transfer,validCourtyard} from './frontier/districts/courtyard.mjs'

const key='outer-court/0/survey-56056'
const pack={items:{soda:{},key:{kind:'Access'},note:{kind:'Papers'},pistol:{},wrench:{}},
  weight:s=>s.bag.soda||0,limit:()=>5,loose:(s,k)=>s.bag[k]-(s.hands.includes(k)?1:0)}
const s={caps:15,bag:{soda:5,key:1,note:1,pistol:1,wrench:1},story:{},hands:['soda'],rounds:1}
const stock={caps:0,bag:{}}
const move=(key,n,deposit=true)=>transfer(s,stock,{kind:key==='caps'?'caps':'bag',key,n},deposit,pack)
const initial=structuredClone(s)
for(const k of ['key','note','wrench','pistol','unknown'])assert.ok(move(k,1))
for(const n of [0,-1,.5,5])assert.ok(move('soda',n))
assert.deepEqual(s,initial)
assert.equal(move('soda',4),undefined)
assert.equal(move('caps',3),undefined)
assert.equal(move('soda',1,false),undefined)
assert.deepEqual(stock,{caps:3,bag:{soda:3}})
s.bag.soda+=2
const copy=structuredClone([s,stock])
assert.match(move('soda',2,false),/heavy/)
assert.match(transfer(s,stock,null,false,pack),/heavy/)
assert.deepEqual([s,stock],copy)
s.bag.soda-=2
assert.equal(transfer(s,stock,null,false,pack),undefined)
assert.deepEqual(s,initial)
assert.deepEqual(stock,{caps:0,bag:{}})
assert.ok(move('caps',1,false))
assert.ok(validCourtyard(undefined,pack.items))
assert.ok(validCourtyard(JSON.parse(JSON.stringify({[key]:stock})),pack.items))
for(const bad of [null,[],{other:stock},{[key]:{caps:-1,bag:{}}},{[key]:{caps:0,bag:{unknown:1}}}])
  assert.ok(!validCourtyard(bad,pack.items))
console.log('PASS split, protected items, weight, atomic Take All, conservation and save shape')

if(process.argv[2]){
  const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
  const kit=read('catalog'),reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
  const root=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
  const map=root.maps.find(m=>m.id==='outer-court')
  assert.equal(map.objects.filter(o=>o.detail).length,19)
  assert.equal(map.objects.filter(o=>o.door).length,13)
  assert.deepEqual(map.objects.flatMap(o=>o.counter?[o.counter]:[]).sort(),
    ['bramBarrels','canvasStall','courtyardAutoDoc','courtyardBountyBoard','fenceDrums','packBrahmin',
      'packRail','ridgeTrailProp','spittoonDoor','stampPress'])
  const scene=W.compile({...map,objects:map.objects.map(o=>o.door?{...o,door:{open:true}}:o)},reg)
  const bind=(where=scene.map,zone='outerCourtyard')=>{
    const m={scene:{...scene,map:where},trace:scene.trace,actors:()=>map.actors}
    const z={id:zone,zoneProps:{}}
    fitCourtyard(z,m)
    return [m,z.zoneProps]
  }
  for(const [where,id] of [[{...map,elevation:1}],[{...map,id:'elsewhere'}],[{...map,survey:{}}],[map,'other']])
    assert.deepEqual(bind(where,id)[1],{})
  const [m,props]=bind()
  const ids=[56056,56672,57640,59516,62236,65716,74956,79552,121472,126316,145400,145928,182032,182392,184124,196740]
  const expected=ids.map(id=>'outer-court/0/survey-'+id).concat('outer-court/0/petition','outer-court/0/survey-57112')
  assert.deepEqual(Object.values(props).map(t=>t.courtyard).sort(),expected.sort())
  assert.equal(props['part-field-plant'].courtyard,'outer-court/0/survey-182032')
  assert.equal(props['part-barracks-cot-a'].courtyard,'outer-court/0/survey-74956')
  let accepted=0
  for(const t of Object.values(props)){
    const near=scene.cells.filter(c=>Math.abs(c.x-t.goal.x)<140&&Math.abs(c.y-t.goal.y)<115)
    const valid=near.filter(cell=>m.closeTo(t,{cell}))
    assert.ok(valid.length&&valid.length<near.length,t.subject)
    assert.ok(valid.includes(m.approach(t,scene.cells[0])),t.subject)
    accepted+=valid.length
  }
  const t=props['part-survey-56056'],entry=scene.ids.get(t.subject),original=entry.o
  const cell=m.approach(t,scene.cells[0])
  for(const change of [{locked:true},{lock:{}},{jammed:true},{trap:{}},{owner:'keeper'},
                       {counter:'stampPress'},{contents:{}},{proto:'other'}]){
    entry.o={...original,...change}
    assert.ok(!bind()[1]['part-survey-56056'])
    assert.ok(!m.closeTo(t,{cell}))
    assert.equal(m.approach(t,cell),undefined)
  }
  entry.o=original
  console.log('PASS',expected.length,'unique stores,',accepted,'working sides with ordinary doors open, original bindings and denial cases')
}
