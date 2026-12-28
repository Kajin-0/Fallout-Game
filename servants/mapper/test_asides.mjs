import assert from 'node:assert/strict'
import {aside,observations} from './frontier/charter/asides.mjs'
import {validFlags} from './content.mjs'
import {clerk} from './charter_driver.mjs'
import {view} from './frontier/charter/counter.mjs'
import {apply} from './ledger.mjs'
const all=new Set()
function take(id){
  const x=clerk(null,{companion:{id,hp:22,zoneId:'mapper-return'}})
  x.at('gecko','return')
  return x
}
for(const [id,lines] of Object.entries(observations)){
  for(const [key,value,line] of lines){
    const sample=take(id),c=sample.s.companion
    assert(!all.has(line))
    all.add(line)
    for(const block of [{waitingZone:'mapper-return'},{zoneId:'mapper-other'},{dead:true},{hostile:true},{downed:true},{hp:0}]){
      sample.s.companion={...c,...block}
      aside(view(sample.session,sample.r),{[key]:value})
      assert.deepEqual(sample.messages,[])
    }
    sample.s.companion=c
    aside(sample,{oath:'lupe',[key]:value})
    assert.deepEqual(sample.messages,[])
    for(let i=0;i<2;i++)aside(sample,{[key]:value})
    assert.equal(sample.messages.length,1)
    assert(sample.messages[0].includes(line))
    assert(validFlags(sample.f))
  }
}
const field=take('g-mort')
assert(apply(field.session,{set:{'g-cut':true}}))
assert(field.messages.some(m=>m.includes('door on my copy')))
console.log('PASS',all.size,'distinct monitor lines. No remote, repeated, absent, hostile, dead, downed or oath interruption.')
