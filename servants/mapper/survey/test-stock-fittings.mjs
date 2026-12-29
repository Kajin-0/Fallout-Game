import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../world.mjs'
import {dressStock} from './stock-fittings.mjs'

const read=n=>JSON.parse(readFileSync(join(process.argv[2],n+'.json')))
const kit=read('catalog'),stock=read('charter-'+kit.charterHash)
kit.pieces.push(...read('survey/pieces'))
const reg=W.prototypes(kit)
let total=0,sites=0
for(const m of stock.maps){
  const snapshot=JSON.stringify(m)
  const doc=dressStock(m,reg)
  assert.equal(JSON.stringify(m),snapshot)
  assert.equal(dressStock(doc,reg),doc)
  if(m===doc)continue
  sites++
  assert.equal(dressStock({...m,survey:true},reg).objects,m.objects)
  for(const [i,o] of doc.objects.entries()){
    const prev=m.objects[i]
    if(prev===o)continue
    total++
    const a=W.describe(prev,reg,m),b=W.describe(o,reg,doc)
    assert.deepEqual(a.shapes,b.shapes)
    assert.equal(a.solid,b.solid)
    assert.equal(a.sight,b.sight)
    assert.deepEqual(o,{...prev,proto:o.proto,foot:o.foot})
    assert(!o.door)
    assert(!['shirt-pole','basin','empty-box'].includes(o.proto))
  }
}
assert.equal(total,152)
assert.equal(sites,63)
console.log(total,'fittings in',sites,'stock maps • movement, sight and bindings unchanged')
