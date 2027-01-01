import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {bearing,register,refit} from '../../../mapper/loc02/working.mjs'
import {destination} from '../../../mapper/zone.mjs'
import {effective,workSide} from '../../../mapper/survey/furniture.mjs'
import {context} from '../inputs.mjs'
import {standalone} from '../architecture/parcel.mjs'

const {KIT,P10_MANIFEST}=process.env
test('desk carries signed stops, depth, opacity and effective use face across a move and reset',
  {skip:!KIT||!P10_MANIFEST},()=>{
  const ctx=context(KIT,P10_MANIFEST),{reg}=ctx
  const spec={version:2,recipe:'parcel/build',purpose:'jail',seed:281500,time:'day'}
  const {text}=standalone(ctx,spec)
  const root=X.decode(text,reg),m=root.maps[0],id='unit-watch-0'
  const frozen=structuredClone(root)
  const initial=W.compilePlay(m,reg)
  const r=bearing(initial,id)
  assert.equal(r.art,'DESK1')
  assert.deepEqual(r.solid,[[112,144],[111,144],[110,145]])
  assert.deepEqual(r.bearing,[111,144])
  const n=refit(m,reg,{id,op:'move',cell:[112,148]})
  const proof=W.compilePlay(n,reg),moved=bearing(proof,id)
  assert.deepEqual(moved.channels,r.channels)
  assert.deepEqual(moved.solid,r.solid.map(([x,y])=>[x,y+4]))
  assert.deepEqual(moved.bearing,[111,148])
  for(const h of moved.solid)assert(!proof.byHex.has(String(h)))
  assert.equal(register(proof).length,register(initial).length)
  const cell=[112,149]
  const aimed=refit(n,reg,{id,op:'use',cell})
  const sc=W.compilePlay(aimed,reg)
  const goal=destination(sc.ids.get(id))
  assert.deepEqual(effective(goal).faces,[[42,32]])
  for(const h of moved.approach)
    assert.equal(workSide(goal,sc.byHex.get(String(h))),String(h)===String(cell))
  assert.deepEqual(refit(aimed,reg,{id,op:'reset'}),n)
  const extended=refit(n,reg,{id,op:'extend',cell})
  assert.equal(bearing(W.compilePlay(extended,reg),id).solid.length,4)
  const w=X.decode(X.encode({...root,maps:[extended]},reg),reg)
  assert.deepEqual(w.maps[0],extended)
  for(const request of [
    {id,op:'move',cell:m.spawn},{id,op:'move',cell:[110.25,147]},
    {id,op:'use',cell:[111,144]},{id,op:'use',cell:[112,156]},
    {id,op:'extend',cell:[111,144]},{id,op:'extend',cell:[127,155]},
    {id,op:'reset',override:{}},{id,op:'delete'},{id,op:'rotate'}])
    assert.throws(()=>refit(m,reg,request))
  assert.deepEqual(root,frozen)
})
