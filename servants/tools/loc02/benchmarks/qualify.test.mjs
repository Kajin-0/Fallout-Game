import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,brief,run} from './qualify.mjs'
import {specification} from '../../../mapper/location-spec.mjs'
import {joins,publicWay,landingFree} from './witness.mjs'
import {rejectSpec} from './refusals.mjs'

test('Frozen partitions cover the schedule exactly once without reranking',()=>{
  const all=cases(),parts=[...cases(0,3),...cases(1,3),...cases(2,3)]
  assert.deepEqual(parts.sort((a,b)=>a.number-b.number),all)
  assert.equal(all.length,1000)
  assert.equal(new Set(all.map(a=>a.seed)).size,1000)
  for(const a of all){
    const s=specification(brief(a))
    assert.equal(s.seed,a.seed)
    assert.equal(s.recipe,a.site==='blackpit'?'town/mine':'study/'+a.site.replaceAll('_','-'))
  }
  assert.throws(()=>cases(0,0))
  assert.throws(()=>cases(1,1))
})
test('A failed input control cannot count as the requested refusal',()=>{
  const s=brief({site:'blackpit',seed:42})
  assert.throws(()=>rejectSpec({...s,seed:NaN},'negative-population'),/unsigned/)
  const r=run({site:'blackpit',seed:42,fault:'negative-population'})
  assert.equal(r.outcome,'correct-refusal')
  assert.match(r.message,/38 residents/)
  const z=run({site:'missing',seed:42,fault:'unknown-field'})
  assert.equal(z.outcome,'wrong-outcome')
})
test('Use adjacency on the play mesh and reject the loss of a single direction',()=>{
  const a={},b={},c={}
  a.near=[c];c.near=[a,b];b.near=[c]
  const scene={map:{spawn:[1,2]},byHex:new Map([['1,2',a],['3,4',b],['2,3',c]])}
  const gates=[{id:'door',a:[1,2],b:[3,4],mouth:[2,3]}]
  joins(scene,gates)
  assert.throws(()=>landingFree(scene,[1,2],new Set([a])),/Occupied arrival/)
  assert.throws(()=>publicWay(scene,{front:[{exterior:[3,4]}]},new Set([b])),/No public approach/)
  b.near=[]
  assert.throws(()=>joins(scene,gates),/Broken reciprocal/)
})
