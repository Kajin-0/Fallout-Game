// node test-architecture.mjs /path/to/installed/kit
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import * as A from './architecture.mjs'
import * as B from './construction.mjs'
import {structure} from './shell.mjs'

const reg=W.prototypes(JSON.parse(readFileSync(join(process.argv[2],'catalog.json'))))
const sample=(plan,at=[1,3])=>{
  const m=W.blank(reg,2400,1450)
  m.spatial=1
  m.spawn=[4,18]
  const d=A.generate(reg,plan)
  const r=B.instance(m,reg,d,W.project(m,...at))
  const inspect=()=>A.inspectBuilding(m,reg,d,r)
  const result=inspect()
  return {m,d,r,inspect,result}
}
const trials=Number(process.argv[3]||96)
const rejected={},accepted=new Map()
for(const purpose of Object.keys(A.purposes)){
  const layouts=new Set()
  for(const seed of [24,25,26,27,28,29]){
    const plan={purpose,seed,plot:purpose==='farm'}
    const {m,d}=sample(plan)
    assert.deepEqual(A.generate(reg,plan),d)
    layouts.add(JSON.stringify(d.objects.map(o=>[o.proto,o.x,o.y])))
    const text=W.encode(m,reg),again=W.decode(text,reg)
    assert.equal(W.encode(again,reg),text)
    const preview=W.compile(again,reg),game=W.compilePlay(again,reg)
    for(const o of m.objects){
      assert(!['timber','overflow-sluice','rails','pub-counter'].includes(o.proto))
      assert.deepEqual(game.ids.get(o.id).rect,preview.ids.get(o.id).rect,o.id)
    }
  }
  assert(layouts.size>=3,purpose+' needs distinct layouts')
  console.log(purpose,layouts.size,'distinct defaults')
}
const station=sample({purpose:'pump',seed:24})
const pipe=station.m.objects.find(o=>o.prefab.local==='pipe')
pipe.x++
assert.throws(station.inspect,/pump contacts/)
pipe.x--
pipe.proto='overflow-sluice'
assert.throws(station.inspect,/approved assembly/)
const home=sample({purpose:'farm',seed:24,rooms:2,shape:'ell',plot:true})
const leaf=home.m.objects.find(o=>o.door?.partition)
assert(leaf&&!leaf.door.open)
assert.equal(home.d.objects.filter(o=>o.group==='shell'&&reg.get(o.proto).layer==='roof').length,32)
leaf.proto='timber'
assert.throws(home.inspect,/approved assembly/)
for(const [bad,reason] of [[{purpose:'pump',width:6},/tank/],[{rooms:2,depth:5},/depth/],
  [{profile:'vault',width:7},/paired/],[{purpose:'trade',plot:true},/field/],
  [{seed:-4},/seed/],[{shape:'sector'},/outline/]]){
  assert.throws(()=>A.generate(reg,bad),reason)
}
for(const purpose of Object.keys(A.purposes))for(let n=0;n<trials;n++){
 const plan={purpose,seed:n+1,shape:Object.keys(B.plans)[n%4],rooms:1+(n>>2)%2,plot:purpose==='farm',side:['front','back','left','right'][Math.floor(n/8)%4],density:n%3?'working':'light',condition:n%5?'sound':'mended',width:n>=64||purpose==='pump'?8:6,depth:n>=32&&n<64?8:6}
  let result
  try{result=sample(plan)}
  catch(e){
    if(!/^(Clear |Fit the |Allow |Street door |Inner door |No walk )/.test(e.message))throw e
    const k=purpose+' '+e.message
    ;(rejected[k]??=[]).push(plan.seed)
    continue
  }
  const {m,result:{floor,pins}}=result
  assert.deepEqual(structure(m,reg).warnings,[])
  assert(floor.length>=6*plan.rooms)
  for(const o of m.objects)if(o.door||o.examine)assert(pins[o.id].length)
  accepted.set(purpose,1+(accepted.get(purpose)||0))
}
for(const k of Object.keys(A.purposes))assert(accepted.get(k)>=trials*.75,k)
console.log({trials,accepted,rejected})

// Even a locally marked approved flag must not override a stale source.
for(const patch of [{legacyIssue:'Existing placements only.'},{rgbaSHA256:'stale'}]){
  const bad=new Map(reg)
  bad.set('cistern',{...reg.get('cistern'),approved:true,...patch})
  assert.throws(()=>A.generate(bad,{purpose:'pump'}),/repaired tank/)
  const old=W.encode(station.m,reg)
  assert.equal(W.decode(old,bad).objects.length,station.m.objects.length)
}
