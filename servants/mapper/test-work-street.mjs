// Run with the installed historical kit. Compile both editions independently.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import {edition} from './survey/edition.mjs'
import {fitCourtyard} from './frontier/districts/courtyard.mjs'
import {streetMap,bindStreet,start,publicReturn,door} from './frontier/districts/work-street.mjs'

const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'),reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const root=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
const original=root.maps.find(m=>m.id==='outer-court')
const snapshot=JSON.stringify(original)
for(const off of [{...original,elevation:1},{...original,id:'other'},{...original,survey:{}}])
  assert.equal(streetMap(off),off)
const map=streetMap(original)
assert.equal(JSON.stringify(original),snapshot)
assert.equal(map.exits,original.exits)
assert.equal(new Set(map.objects.map(o=>o.id)).size,map.objects.length)
const pt=([col,row])=>W.hex(map,col,row)
const keeper=pt([118,167])
for(const open of [false,true]){
  const scene=W.compile({...map,objects:map.objects.map(o=>o.id===door?{...o,door:{open}}:o)},reg)
  const cell=q=>scene.at(pt(q))
  const m={scene,trace:scene.trace,actors:()=>[keeper],fixtureImage(){},roomAt:()=>1}
  const z={id:'outerCourtyard',zoneProps:{['part-'+door]:{subject:door,goal:scene.ids.get(door).o}}}
  fitCourtyard(z,m)
  bindStreet(z,m)
  const props=z.zoneProps
  assert.equal(Object.values(props).filter(t=>t.subject==='chain').length,1)
  assert.equal(Object.values(props).filter(t=>t.subject===door).length,1)
  assert.equal(new Set(Object.values(props).filter(t=>t.courtyard).map(t=>t.courtyard)).size,18)
  const loop=[start,[124,151],[124,172],[124,145],[120,163],[117,167],start].map(cell)
  const occupied=W.occupancy(scene,m.actors())
  const walk=(a,b)=>W.route(a,b,{occupied})
  const route=walk(loop[4],loop[5])
  const legs=loop.slice(1).map((b,i)=>walk(loop[i],b).length)
  if(!open){
    assert.deepEqual(legs,[5,21,27,18,7,15])
    assert.equal(route.findIndex(p=>!scene.trace(p,keeper,'sight')),2)
  }
  const pair=c=>[c.x,c.y]
  const lower=cell([130,162])
  Object.assign(z,{workStart:pair(loop[0]),workReturn:pair(loop[5]),workLadder:pair(lower)})
  for(const p of [loop[0],loop[5],lower]){
    const safe=publicReturn(z,scene,p,c=>c!==p&&!occupied.has(c))
    assert.ok(p.near.includes(safe))
    if(p===loop[5])assert.ok(safe.y>=p.y)
  }
  globalThis.player={...loop[5],cell:loop[5]}
  assert.equal(m.insideOffice(),false,'public eave')
  for(const [id,p] of Object.entries(props).filter(([,p])=>p.street&&!p.look)){
    const approach=m.approach(p,loop[0])
    assert.ok(approach&&m.closeTo(p,{cell:approach}),id)
    assert.ok(!m.closeTo(p,{cell:loop[0]}),id)
    assert.ok(walk(approach,loop[0]),id)
  }
  assert.ok(!m.closeTo(props.cache,{cell:cell([124,176])}))
  assert.ok(m.closeTo(props.cache,{cell:loop[2]}))
  assert.equal(loop[2].near.length,5)
  assert.ok(loop[5].near.filter(p=>!occupied.has(p)).length>=2)
  console.log('PASS d09',open?'open':'closed',legs,'18 stores, service faces and public returns')
}
