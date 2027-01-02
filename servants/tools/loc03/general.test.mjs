import {test} from 'node:test'
import assert from 'node:assert/strict'
import {specification} from '../../mapper/location-spec.mjs'
import {ring} from './margins.mjs'
import {identify} from '../loc02/people/shifts.mjs'
import {design} from '../loc02/architecture/program.mjs'
import {contract} from '../loc02/architecture/contracts.mjs'
import {streams} from '../loc02/inputs.mjs'
import {readFileSync} from 'node:fs'

test('closed custom controls and legacy specification replay',()=>{
  const input={version:2,recipe:'study/custom',seed:1}
  const value=specification(input)
  assert.equal(value.purpose,'workshop')
  assert.equal(value.layout,'settled')
  assert.deepEqual(specification(value),value)
  for(const change of [{purpose:'fortress'},{layout:'random'},{profile:'cave_floor'},
    {actor:'Guest'},{conditions:{technology:'fusion'}},{seed:1.5}]){
    assert.throws(()=>specification({...input,...change}))
  }
  const old={version:2,recipe:'study/ashford',time:'day',seed:3}
  assert.deepEqual(specification(old),old)
  assert.throws(()=>specification({...input,recipe:'town/mine',stage:'streets',layout:'loose'}))
})

test('a new solid cannot cut a residual ring',()=>{
  const a=Array.from({length:6},()=>({}))
  for(const [i,n] of a.entries())n.near=[a[(i+1)%6],a[(i+5)%6]]
  const c={near:a}
  assert(ring(c,new Set()))
  assert(ring(c,new Set(a.slice(0,2))))
  assert(!ring(c,new Set([a[1],a[4]])))
  assert(!ring(c,new Set(a.slice(0,3))))
})

test('independent physical work and delivery graph for auxiliary rooms',()=>{
  for(const [use,form,count] of [['pantry','single',1],['depot','single',1],['records','single',1],
    ['shed','single',1],['weighhouse','rear',2],['cookhouse','side',2],['shopfloor','side',2]]){
    const proof=contract(design(use,form,840))
    assert.equal(proof.work.length,count)
    assert.equal(proof.ports.length,count)
    assert.equal(proof.ports[0].access,'public')
  }
})

test('no player suit or porter without a rest key on a sleeping post',()=>{
  const workers=new Set()
  for(let seed=0;seed<16;seed++)for(const female of [true,false])for(const role of ['yard','bench','watch']){
    const job={id:'staff',lot:'repair',title:'Shift',role,post:role,bed:{id:'cot'}}
    workers.add(identify(job,streams(seed),{female,name:'Test'},'settled').skin)
  }
  assert(workers.has('Vault13Female'))
  assert(!workers.has('VaultFemale')&&!workers.has('RoadLocal'))
})

test('sixty distinct predeclared draws',()=>{
  const register=JSON.parse(readFileSync(new URL('register.json',import.meta.url)))
  assert(Object.values(register).every(v=>v.length===20))
  assert.equal(new Set(Object.values(register).flat()).size,60)
})
