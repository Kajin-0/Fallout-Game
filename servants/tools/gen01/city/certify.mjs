import {palette} from "../../../mapper/environment/soil.mjs"
import assert from 'node:assert/strict'
import {forms,library,build,lot} from './shell.mjs'
import {hash} from '../stop.mjs'
import {contact} from '../../../mapper/environment/layouts.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
const ctx=library(process.argv[2]),m={...ctx.base.maps[0],terrain:{},landscapeInput:{}}
const pick=palette(ctx.reg)
for(let u=30;u<=57;u++)for(let v=30;v<=57;v++)m.terrain[[u,v]]=pick('edg5001')
m.spawn=pair(contact(m,34,34))
const before=hash(m)
for(const [i,type] of Object.keys(forms).entries()){
  const l=lot('unit',type,[39+i%3,39+i%2])
  try{
    const {checks:[d],units:[u]}=build(ctx,m,[l])
    console.log(type,u.roof.length,d.joins.map(a=>a.cells),d.via.length,d.into.length)
    assert.throws(()=>build(ctx,m,[l,l]),/conflict/)
    assert.throws(()=>build(ctx,m,[{...l,rotate:1}]),/Altered/)
    assert.throws(()=>build(ctx,{...m,landscapeInput:{lock:l.cells}},[l]),/conflict/)
  }catch(e){console.error(type,e.message.slice(0,130),e.stack.split('\n').find(t=>t.includes('shell.mjs:')));process.exitCode=1}
  assert.equal(hash(m),before)
}
