import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,contract} from './qualify.mjs'
import {summarize} from './summary.mjs'

function fake(){
  const digest='e'.repeat(64)
  return cases().map(c=>{
    const record={...c,contract,ms:42,rss:500,peakKiB:1,sha256:digest,proof:digest,inputs:digest}
    if(c.fault)return {...record,outcome:'correct-refusal',phase:'probe',probe:'guard',message:'refused',refusalMs:1}
    return {...record,outcome:'accepted',phase:'replay',bytes:42,drawMs:20,checkMs:2,replayMs:18,
      checks:{maps:1,surface:[{}],levels:[],variation:{choices:digest,streets:digest,rooms:digest,parcels:digest,outlines:digest}}}
  })
}
test('A failed setup cannot satisfy a negative and a failed replay is not an acceptance',()=>{
  const records=fake()
  for(let i=0;i<6;i++)Object.assign(records[i+75],{outcome:'refused',error:'size',phase:'draw'})
  Object.assign(records[193],{outcome:'post-build-defect',error:'replay'})
  Object.assign(records[902],{outcome:'setup-refused',error:'base',phase:'draw'})
  const {sites,faults,failures}=summarize(records.reverse())
  assert.equal(sites[0].all.at95,false)
  assert.equal(sites[0].all.rate,.94)
  assert.equal(sites[0].development.outcomes.refused,5)
  assert.equal(sites[0].validation.rate,.95)
  assert(sites[0].validation.at95)
  assert.equal(sites[1].validation.outcomes['post-build-defect'],1)
  assert.equal(sites[1].all.variation.duplicates.length,98)
  assert.equal(faults[2].outcomes['correct-refusal'],9)
  assert.equal(faults[2].outcomes['setup-refused'],1)
  assert.equal(failures.length,8)
})
test('Incomplete, repeated and relabeled cases and missing witnesses are rejected',()=>{
  const records=fake()
  assert.throws(()=>summarize(records.slice(1)),/Incomplete/)
  const check=(i,fields,pattern)=>{
    const copy=records.slice()
    copy[i]={...copy[i],...fields}
    assert.throws(()=>summarize(copy),pattern)
  }
  check(5,records[6],/changed number/)
  check(12,{seed:records[5].seed},/changed seed/)
  check(14,{split:'validation'},/changed split/)
  check(41,{outcome:'correct-refusal'},/invalid outcome/)
  check(53,{checks:null},/missing map witness/)
  check(56,{proof:null},/no export proof/)
  check(925,{sha256:null},/missing control/)
  check(939,{probe:''},/no tested refusal/)
})
