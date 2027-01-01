import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {brief} from '../../../mapper/location-brief.mjs'
import {eras} from '../../../mapper/loc02/eras.mjs'
import {timeline,changes} from './chronicle.mjs'
import {verifyBreach} from './breach.mjs'
import {context} from '../inputs.mjs'
import {generateLocation} from '../../locations.mjs'
import {economic,habitation} from './audit.mjs'

const request={version:2,recipe:'town/mine',stage:'history',seed:271101}
test('one chronology, no unknown or conflicting overrides',()=>{
  assert.equal(brief(request).era,'decline')
  for(const [order,e] of eras.entries()){
    const t=timeline(brief({...request,era:e.id}))
    assert.equal(t.order,order)
    const state=k=>t.plan({id:k,form:{type:'unit'}}).status
    assert.equal(state('saloon')==='reserved',order<3)
    assert.equal(state('caravan')==='breached',order===1||order===2)
    assert.throws(()=>state('elsewhere'))
  }
  for(const bad of [{era:'another'},{era:null},{era:1},{conditions:{}},{stage:'streets',era:'boom'}])
    assert.throws(()=>brief({...request,...bad}))
})
test('the object key survives refitting rather than becoming new construction',()=>{
  const a={location:{spec:{seed:1}},maps:[{id:'trade',terrain:{},objects:[{id:'wall',x:42},{id:'box'}],exits:[]}]}
  const b=structuredClone(a)
  b.maps[0].objects=[{id:'wall',x:84},{id:'sign'}]
  assert.deepEqual(changes(a,b),{same:[],fitted:['trade/piece/wall'],lost:['trade/piece/box'],added:['trade/piece/sign']})
  b.location.spec.seed++
  assert.throws(()=>changes(a,b))
})
const {KIT,P10_MANIFEST}=process.env
test('witness the original well rim, damaged course, rear closure and crew route after reopen',
  {skip:!KIT||!P10_MANIFEST},()=>{
  const ctx=context(KIT,P10_MANIFEST)
  const src=ctx.batch().site('gecksetl')
  const well=src.objects.find(o=>o.proto==='sv-s460-450')
  const hole=W.hexAt(src,{x:well.x-84,y:well.y})
  assert.equal(W.compilePlay(src,ctx.reg).byHex.get(String(pair(hole))).near.length,0)
  const {text,manifest}=generateLocation({...request,era:'refuge'},ctx)
  const root=X.decode(text,ctx.reg)
  const [d,,house]=manifest.districts
  const m=X.page(root,d.map),r=d.breaches[0]
  assert.equal(root.maps.length,4)
  assert.equal(economic(manifest).journeys.filter(j=>j.available).length,0)
  const home=X.page(root,house.map)
  assert.equal(habitation(home,ctx.reg,house).length,3)
  const sc=W.compilePlay(home,ctx.reg)
  const [site]=house.utility
  const [i,j]=site.anchor
  assert(!sc.byHex.has(String([i-1,j])))
  assert.equal(sc.ids.get(site.id).o.fitting.base.stops.length,6)
  assert.equal(r.sealed.length,2)
  assert.equal(verifyBreach(W.compilePlay(m,ctx.reg),r).lot,'caravan')
  for(const breakMore of [
    b=>{b.objects.find(o=>o.id===r.leaves[0]).door.locked=false},
    b=>{b.objects=b.objects.filter(o=>o.id!==r.leaves[0])},
    b=>{b.survey.pins.push(r.through)},
    b=>{b.objects.find(o=>o.id.startsWith('caravan-unit-cap-')).x+=84},
    b=>{b.survey.pins.push(r.clearedPins[0].split(',').map(Number))}
  ]){
    const bad=structuredClone(m)
    breakMore(bad)
    assert.throws(()=>verifyBreach(W.compilePlay(bad,ctx.reg),r))
  }
  assert.equal(X.encode(root,ctx.reg),text)
})
