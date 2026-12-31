// Run against the installed private kit. Exercise the same stock edition
// as the campaign, with ordinary hinges open for the connectivity check.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../world.mjs'
import {unlocked} from '../project.mjs'
import {edition} from './edition.mjs'
import {checkTown,streets} from '../frontier/districts/passages.mjs'

globalThis.window=globalThis
await import('../../data/npcs.js')
await import('../../data/zones.js')
const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'), stock=read('charter-'+kit.charterHash), patch=read('survey/bound')
const reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const original=JSON.stringify(patch.pages)
const root=edition(stock,reg,patch)
assert.equal(JSON.stringify(patch.pages),original)
assert.equal(edition(stock,reg,patch,root),root)
assert(!stock.maps.some(m=>m.id==='stacks'||m.district==='stacksTenements'))
assert(!Object.hasOwn(SERVANTS_ZONES,'stacksTenements'))
assert.equal(SERVANTS_TENANTS.zoneActors.length,14)
const maps=checkTown(root.maps.filter(m=>Object.hasOwn(streets,m.district)))
const bindings=m=>m.objects.flatMap(o=>o.counter||o.detail?[o.counter||o.detail]:[]).sort()
const structure=m=>m.objects.filter(o=>o.door||['roof','walls'].includes(reg.get(o.proto).layer))
const expected={correctionsArmory:'sv-i58-132',fenceDrums:'sv-s12-1',vault8MedLocker:'sv-i58-132',
  intake:'sv-s90-11',bed:'sv-s286-34',files:'files'}
for(const [id,m] of maps){
  const src=patch.pages.find(a=>a.id===m.id)||stock.maps.find(a=>a.id===m.id)
  assert.deepEqual(m.exits,src.exits)
  assert.deepEqual(bindings(m),bindings(src))
  if(m.survey){
    assert.deepEqual(m.terrain,src.terrain)
    assert.deepEqual(structure(m),structure(src))
  }
  if(['processingAnnex','vcMaintenance','maintenanceTunnels','vcSpittoon','vcCouncilChamber'].includes(id))
    for(let u=0;u<11;u++)for(let v=0;v<9;v++)assert(m.terrain[u+','+v],id+' incomplete deck')
  const s=W.compile(unlocked(structuredClone(m)),reg)
  const busy=W.occupancy(s,m.actors),path=W.paths(s.start,{occupied:busy})
  const issues=[]
  for(const a of m.actors)if(!W.approach(s,a,s.start,busy,path))issues.push(a.script)
  for(const e of m.exits)if(!path.prev.has(s.at(W.hex(m,...e.cell))))issues.push('exit '+e.to)
  for(const o of m.objects)if(o.counter){
    if(expected[o.counter])assert.equal(o.proto,expected[o.counter])
    // The old intake uses the fixed face of its blast gate and its
    // separate script anchor, not the bottom of the sprite.
    const hand=id==='processingGate'&&SERVANTS_ZONES[id].targets[o.counter]?.anchor
    if(hand){
      assert([...path.prev.keys()].some(c=>Math.hypot(c.x-hand[0],(c.y-hand[1])*1.4)<=47),o.counter)
    }else if(!W.approach(s,o,s.start,busy,path))issues.push(o.counter)
  }
  assert.deepEqual(issues,[],id)
  console.log(id,m.actors.length,'posts',m.exits.length,'links')
}

// These are charter placements only. Do not ban contextual art from
// archived towns or silently discard an examined mark.
for(const id of ['processingGate','processingAnnex','maintenanceTunnels']){
  const m=maps.get(id)
  const by=new Map(m.objects.map(o=>[o.id,o]))
  const bad=new Set(['empty-box','ceramic-sinks','ceramic-sinks-v','basin','half-washstand','stop-valve',
    'green-treatment-pump','shirt-pole','three-cartons','collector','signal-stack','hall-bench'])
  for(const o of m.objects)assert(!bad.has(o.proto),o.id)
  if(id==='processingGate')assert.equal(by.get('records-cot').proto,'partition-bed')
  if(id==='maintenanceTunnels'){
    assert.equal(by.get('see-filing').proto,'slat-case')
    const course=m.objects.filter(o=>o.nativePrint).sort((a,b)=>a.x-b.x)
    assert.equal(course.length,9)
    assert.equal(course.at(-1).detail,'steam')
    assert.equal(course[2].detail,'knuckle')
    for(let i=1;i<course.length;i++){
      const o=course[i],prior=course[i-1]
      assert.deepEqual([o.x-prior.x,o.y-prior.y],i%2?[64,0]:[32,-24])
      assert.equal(W.describe(o,reg,m).solid,false)
    }
  }
}
