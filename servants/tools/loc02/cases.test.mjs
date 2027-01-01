import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {qualification,benchmarks,adversarial} from './cases.mjs'

test('freeze before measuring or generating',()=>{
  const set=qualification(), {rows}=set
  assert.equal(createHash('sha256').update(JSON.stringify(set)+'\n').digest('hex'),
    '5e4a761b11abf1e918b102c06bcc61997bdac6c403a7da8115e54b2deb61b025')
  assert.equal(new Set(rows.map(c=>c.seed)).size,1000)
  for (const id of benchmarks){
    const all=rows.filter(c=>c.site===id&&c.expected==='accept')
    assert.equal(all.filter(c=>c.split==='development').length,80)
    assert.equal(all.filter(c=>c.split==='validation').length,20)
    assert.deepEqual(all.filter(c=>c.film).map(c=>c.index),[0,1,2])
  }
  for(const fault of adversarial)
    assert.equal(rows.filter(c=>c.fault===fault&&c.expected==='refuse').length,10)
})
